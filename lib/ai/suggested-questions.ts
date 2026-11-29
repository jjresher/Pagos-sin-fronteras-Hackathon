// Questions the insurer chat suggests (app/afianzadora/VerifierChat.tsx). They are the chat
// steps of docs/demo-script.md, so each one must be answered from lib/ai/demo-cache.json in
// DEMO_MODE, without calling Gemini; tests/unit/ai.guardrails.test.ts checks that.
export const SUGGESTED_QUESTIONS = [
  { testId: "suggested-rent", text: "¿Le alcanza para un canon de $2.000.000?" },
  { testId: "suggested-level", text: "¿Qué explica su nivel?" },
  { testId: "suggested-clients", text: "¿Cuánto le paga cada cliente?" },
] as const;
