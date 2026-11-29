"use client";

import { useState, type FormEvent } from "react";
import { formatChatTrace } from "@/lib/format";
import { MAX_CHAT_QUESTION_LENGTH } from "@/lib/rules";
import type { ChatResponse, ChatTraceItem } from "@/lib/types";
import { postJson } from "@/lib/post-json";

// The questions of docs/demo-script.md; each one is answered from lib/ai/demo-cache.json in DEMO_MODE.
const SUGGESTED_QUESTIONS = [
  { testId: "suggested-rent", text: "¿Le alcanza para un canon de $2.000.000?" },
  { testId: "suggested-level", text: "¿Qué explica su nivel?" },
  { testId: "suggested-clients", text: "¿Cuánto le paga cada cliente?" },
] as const;

interface Exchange { id: number; question: string; answer: string; trace: ChatTraceItem[] }

/** Chat with the verifier AI. It is active only while a valid certificate is open. */
export default function VerifierChat({ certificate }: { certificate: { jti: string; holderName: string } | null }) {
  const [draft, setDraft] = useState("");
  const [exchanges, setExchanges] = useState<Exchange[]>([]);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const active = certificate !== null;

  async function ask(question: string) {
    const text = question.trim();
    if (!certificate || pending || text.length === 0) return;
    setPending(true);
    setError(null);
    try {
      const response = await postJson<ChatResponse>("/api/chat", { jti: certificate.jti, question: text });
      if (!response.ok) {
        setError(response.message);
        return;
      }
      const data = response.data;
      setExchanges((previous) => [...previous, { id: previous.length, question: text, answer: data.answer, trace: data.trace ?? [] }]);
      setDraft("");
    } catch {
      setError("No se pudo conectar con el servidor. Intenta de nuevo.");
    } finally {
      setPending(false);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void ask(draft);
  }

  return (
    <section aria-labelledby="ask-belo-title" className="space-y-4">
      <div>
        <h2 id="ask-belo-title" className="text-lg font-semibold">Pregúntale a Belo</h2>
        <p className="mt-2 text-sm leading-6 text-[#42574c]">
          {active
            ? `Responde solo con lo que ${certificate.holderName} autorizó. No ve movimientos ni pagos por cliente.`
            : "Cuando abras un certificado válido, podrás preguntar si cubre un canon. No verás movimientos ni pagos por cliente."}
        </p>
      </div>

      {exchanges.length > 0 && (
        <ol aria-live="polite" className="space-y-3">
          {exchanges.map((exchange) => (
            <li key={exchange.id} data-testid="chat-exchange" className="space-y-1.5 rounded-xl bg-[#f1f3ef] p-3">
              <p className="text-sm font-semibold text-[#162a23]">{exchange.question}</p>
              <p data-testid="chat-answer" className="text-sm leading-6 text-[#162a23]">{exchange.answer}</p>
              <p data-testid="chat-trace" className="text-xs text-[#5c6b63]">{formatChatTrace(exchange.trace)}</p>
            </li>
          ))}
        </ol>
      )}

      <div className="space-y-2">
        <p className="text-xs font-semibold text-[#42574c]">Preguntas sugeridas</p>
        <div className="flex flex-col gap-2">
          {SUGGESTED_QUESTIONS.map((suggestion) => (
            <button
              key={suggestion.testId}
              type="button"
              data-testid={suggestion.testId}
              disabled={!active || pending}
              onClick={() => void ask(suggestion.text)}
              className="min-h-11 rounded-xl border border-[#ccd8d0] px-4 py-2 text-left text-sm text-[#162a23] transition-colors hover:bg-[#e2eee5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#236b4b] disabled:cursor-not-allowed disabled:opacity-55"
            >
              {suggestion.text}
            </button>
          ))}
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-2">
        <label htmlFor="chat-question" className="block text-sm font-semibold">Tu pregunta</label>
        <input
          id="chat-question"
          data-testid="chat-question"
          autoComplete="off"
          maxLength={MAX_CHAT_QUESTION_LENGTH}
          placeholder={active ? "Por ejemplo, ¿paga a tiempo?" : "Primero abre un certificado"}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          disabled={!active || pending}
          className="min-h-11 w-full rounded-xl border border-[#9fac9f] bg-white px-4 py-3 focus-visible:outline-2 focus-visible:outline-[#236b4b] disabled:opacity-55"
        />
        <button
          type="submit"
          data-testid="ask-belo"
          disabled={!active || pending || draft.trim().length === 0}
          className="min-h-11 w-full rounded-xl bg-[#152c25] px-5 py-3 text-base font-semibold text-white transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#152c25] disabled:cursor-not-allowed disabled:opacity-55"
        >
          {pending ? "Consultando…" : "Preguntar"}
        </button>
      </form>

      {error && <p role="alert" data-testid="chat-error" className="rounded-xl bg-[#fdf0f0] px-4 py-3 text-sm text-[#b71c1c]">{error}</p>}
    </section>
  );
}
