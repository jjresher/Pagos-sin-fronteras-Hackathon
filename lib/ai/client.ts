// Model provider behind a small interface, so tests use a fake and another provider can
// replace Gemini without touching the tools, the guard or the route.
import { GoogleGenAI, ThinkingLevel, type Content, type Part } from "@google/genai";
import type { ToolDeclaration } from "./tools";

// Measured on 2026-11-28 with the team key, on the real chat flow (tools + barrier after the model):
// gemini-3.5-flash-lite kept 6/6 answers, median 1.6 s and max 2.3 s, and is the cheapest tier.
// gemini-3.6/3.7/3.8-flash went past the 8 s cut; the 2.5 models refuse function calling on this API.
export const GEMINI_MODEL = "gemini-3.5-flash-lite";

/** The demo must not hang on the network: past this, the route answers from the cache or a template. */
export const MODEL_TIMEOUT_MS = 8000;
/**
 * Deadline sent to Gemini with each request. The API rejects anything below 10 s with a 400
 * ("Minimum allowed deadline is 10s"), so the 8 s cut above is enforced on our side instead.
 */
export const PROVIDER_DEADLINE_MS = 10_000;
/** Rounds of tool calls before giving up; an answer needs one or two. */
const MAX_TOOL_ROUNDS = 3;

export interface ModelToolCall { name: unknown; args: unknown }

export interface VerifierModelRequest {
  systemInstruction: string;
  userMessage: string;
  tools: readonly ToolDeclaration[];
  /** Runs a tool the model asked for. The route validates the call and records it. */
  runTool: (call: ModelToolCall) => Record<string, unknown>;
}

export interface VerifierModel {
  readonly name: string;
  /** Final text of the model after any tool calls. Throws if the provider fails. */
  answer(request: VerifierModelRequest): Promise<string>;
}

export class GeminiVerifierModel implements VerifierModel {
  private readonly client: GoogleGenAI;

  constructor(apiKey: string, readonly name: string = GEMINI_MODEL) {
    // One retry at most: past the 8 s cut the route answers from the cache or a template anyway.
    this.client = new GoogleGenAI({ apiKey, httpOptions: { timeout: PROVIDER_DEADLINE_MS, retryOptions: { attempts: 2 } } });
  }

  async answer(request: VerifierModelRequest): Promise<string> {
    const contents: Content[] = [{ role: "user", parts: [{ text: request.userMessage }] }];
    const functionDeclarations = request.tools.map((tool) => ({
      name: tool.name,
      description: tool.description,
      ...(tool.parameters ? { parametersJsonSchema: tool.parameters } : {}),
    }));

    for (let round = 0; round < MAX_TOOL_ROUNDS; round += 1) {
      const response = await this.client.models.generateContent({
        model: this.name,
        contents,
        config: {
          systemInstruction: request.systemInstruction,
          tools: [{ functionDeclarations }],
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          abortSignal: AbortSignal.timeout(MODEL_TIMEOUT_MS),
        },
      });
      const calls = response.functionCalls ?? [];
      if (calls.length === 0) return response.text ?? "";

      // Send the model turn back as is: it carries the thought signatures Gemini expects.
      const modelTurn = response.candidates?.[0]?.content;
      if (modelTurn) contents.push(modelTurn);
      const parts: Part[] = calls.map((call) => ({
        functionResponse: { id: call.id, name: call.name, response: request.runTool({ name: call.name, args: call.args }) },
      }));
      contents.push({ role: "user", parts });
    }
    throw new Error("too_many_tool_rounds");
  }
}

/** Gemini when `GEMINI_API_KEY` exists; null otherwise, and the route uses the cache or a template. */
export function modelFromEnv(env: Readonly<Record<string, string | undefined>> = process.env): VerifierModel | null {
  const apiKey = env.GEMINI_API_KEY?.trim();
  return apiKey ? new GeminiVerifierModel(apiKey) : null;
}
