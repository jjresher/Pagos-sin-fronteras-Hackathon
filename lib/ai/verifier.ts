// POST /api/chat: the insurer asks about a verified certificate.
// Order: validate → load the signed claims → barrier before the model → demo cache →
// model with read-only tools → barrier after the model → template from tool output.
import { CERTIFICATE_ERRORS, loadVerifiedClaims } from "../certificate-service";
import { MAX_CHAT_QUESTION_LENGTH } from "../rules";
import { fail, readBody, type ServiceDeps, type ServiceResult } from "../service";
import type { CertificateClaims, ChatResponse } from "../types";
import type { VerifierModel } from "./client";
import { checkAnswer, checkQuestion, holderName, refusalAnswer } from "./guard";
import { verifierSystemPrompt, verifierUserMessage } from "./prompts";
import { cachedAnswer, templateAnswer, templateFromRecords, type BuiltAnswer } from "./templates";
import { runModelToolCall, TOOL_DECLARATIONS, traceFor, type ToolCallRecord } from "./tools";

const MAX_JTI_LENGTH = 100;
const MAX_TOOL_CALLS = 6;

export interface VerifierOptions {
  /** Null without `GEMINI_API_KEY`: answers come from the cache or a template. */
  model: VerifierModel | null;
  demoMode: boolean;
}

function respond(built: BuiltAnswer): ServiceResult<ChatResponse> {
  return { status: 200, body: { answer: built.answer, trace: traceFor(built.records) } };
}

/** No network: the demo cache first, then a template from the deterministic plan. */
function offlineAnswer(question: string, claims: CertificateClaims): BuiltAnswer {
  return cachedAnswer(question, claims) ?? templateAnswer(question, claims);
}

async function modelAnswer(model: VerifierModel, question: string, claims: CertificateClaims): Promise<BuiltAnswer> {
  const records: ToolCallRecord[] = [];
  const text = await model.answer({
    systemInstruction: verifierSystemPrompt(holderName(claims)),
    userMessage: verifierUserMessage(question),
    tools: TOOL_DECLARATIONS,
    runTool: (call) => {
      if (records.length >= MAX_TOOL_CALLS) return { error: "too_many_calls" };
      const outcome = runModelToolCall(claims, call.name, call.args);
      if ("error" in outcome) return { ...outcome };
      records.push(outcome);
      return { ...outcome.result };
    },
  });

  if (records.some((record) => !record.result.authorized)) return { answer: refusalAnswer(holderName(claims)), records: [] };
  if (checkAnswer(text, records, holderName(claims))) return { answer: text.trim(), records };
  // Discarded: a number did not come from a tool, or the text broke a rule. Rebuild it from the tools.
  return records.length > 0 ? { answer: templateFromRecords(claims, records), records } : offlineAnswer(question, claims);
}

export async function askVerifier(
  input: unknown,
  deps: ServiceDeps,
  options: VerifierOptions,
): Promise<ServiceResult<ChatResponse>> {
  const body = readBody(input);
  if (typeof body.jti !== "string" || body.jti.length === 0 || body.jti.length > MAX_JTI_LENGTH) {
    return fail(400, "invalid_request", "Falta el certificado.");
  }
  const question = typeof body.question === "string" ? body.question.trim() : "";
  if (question.length === 0) return fail(400, "invalid_request", "Escribe una pregunta.");
  if (question.length > MAX_CHAT_QUESTION_LENGTH) return fail(400, "invalid_request", "Escribe una pregunta más corta.");

  // Altered, expired, revoked or unknown certificates never reach the model.
  const verified = await loadVerifiedClaims(body.jti, deps);
  if ("reason" in verified) return CERTIFICATE_ERRORS[verified.reason];
  const { claims } = verified;

  const guard = checkQuestion(question, claims);
  if (!guard.allowed) return { status: 200, body: { answer: guard.answer, trace: [] } };

  if (options.demoMode) {
    const cached = cachedAnswer(question, claims);
    if (cached) return respond(cached);
  }
  if (!options.model) return respond(offlineAnswer(question, claims));

  try {
    return respond(await modelAnswer(options.model, question, claims));
  } catch (error) {
    // Never log the question or the claims: only that the provider failed.
    console.error("verifier_model_error", error instanceof Error ? error.name : "unknown");
    return respond(offlineAnswer(question, claims));
  }
}
