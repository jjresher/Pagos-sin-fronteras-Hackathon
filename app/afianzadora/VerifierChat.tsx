"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowUp } from "lucide-react";
import { formatChatTrace } from "@/lib/format";
import { MAX_CHAT_QUESTION_LENGTH } from "@/lib/rules";
import type { ChatResponse, ChatTraceItem } from "@/lib/types";
import { postJson } from "@/lib/post-json";
import { SUGGESTED_QUESTIONS } from "@/lib/ai/suggested-questions";

interface Exchange { id: number; question: string; answer: string; trace: ChatTraceItem[] }

const BUBBLE = "max-w-[85%] break-words rounded-2xl px-4 py-2.5 text-sm leading-6";
const BELO_BUBBLE = `${BUBBLE} rounded-bl-md bg-[#f1f3ef] text-[#162a23]`;
const OWN_BUBBLE = `${BUBBLE} ml-auto rounded-br-md bg-[#152c25] text-white`;

/**
 * Chat with the verifier AI, laid out like a messenger: the conversation reads top to bottom,
 * each answer under its question, and the suggestions and the box to write sit at the bottom.
 * It is active only while a valid certificate is open.
 */
export default function VerifierChat({ certificate }: { certificate: { jti: string; holderName: string } | null }) {
  const [draft, setDraft] = useState("");
  const [exchanges, setExchanges] = useState<Exchange[]>([]);
  const [pendingQuestion, setPendingQuestion] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const active = certificate !== null;
  const pending = pendingQuestion !== null;
  const asked = new Set(exchanges.map((exchange) => exchange.question));
  const suggestions = SUGGESTED_QUESTIONS.filter((suggestion) => !asked.has(suggestion.text));

  // Keep the latest message in view. Only the conversation scrolls, never the page.
  useEffect(() => {
    const log = logRef.current;
    if (!log) return;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    log.scrollTo({ top: log.scrollHeight, behavior: reduceMotion ? "auto" : "smooth" });
  }, [exchanges.length, pendingQuestion, error]);

  async function ask(question: string, fromInput: boolean) {
    const text = question.trim();
    if (!certificate || pending || text.length === 0) return;
    setPendingQuestion(text);
    setError(null);
    if (fromInput) setDraft("");
    try {
      const response = await postJson<ChatResponse>("/api/chat", { jti: certificate.jti, question: text });
      if (!response.ok) {
        setError(response.message);
        if (fromInput) setDraft(text);
        return;
      }
      const data = response.data;
      setExchanges((previous) => [...previous, { id: previous.length, question: text, answer: data.answer, trace: data.trace ?? [] }]);
    } catch {
      setError("No se pudo conectar con el servidor. Intenta de nuevo.");
      if (fromInput) setDraft(text);
    } finally {
      setPendingQuestion(null);
      if (fromInput) inputRef.current?.focus();
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void ask(draft, true);
  }

  return (
    <section aria-labelledby="ask-belo-title" className="flex flex-col gap-4">
      <div>
        <h2 id="ask-belo-title" className="text-lg font-semibold">Pregúntale a Belo</h2>
        <p className="mt-1 text-sm text-[#42574c]">
          {active ? `Solo con lo que ${certificate.holderName} autorizó.` : "Se activa cuando abres un certificado válido."}
        </p>
      </div>

      <div
        ref={logRef}
        role="log"
        aria-label="Conversación con Belo"
        className="flex max-h-[26rem] min-h-[12rem] lg:max-h-[38rem] lg:min-h-[22rem] flex-col gap-3 overflow-y-auto overscroll-contain rounded-2xl border border-[#e1e8e3] bg-white p-3"
      >
        <p className={BELO_BUBBLE}>
          <span className="sr-only">Belo: </span>
          {active
            ? `Hola. Respondo solo con lo que ${certificate.holderName} autorizó; nunca veo sus movimientos ni sus pagos por cliente. Elige una pregunta o escribe la tuya.`
            : "Abre un certificado válido para empezar. No verás movimientos ni pagos por cliente."}
        </p>

        {exchanges.length > 0 && (
          <ol className="flex flex-col gap-3">
            {exchanges.map((exchange) => (
              <li key={exchange.id} data-testid="chat-exchange" className="flex flex-col gap-3">
                <p className={OWN_BUBBLE}><span className="sr-only">Tú: </span>{exchange.question}</p>
                <div className="flex flex-col items-start gap-1">
                  <div className={BELO_BUBBLE}>
                    <span className="sr-only">Belo: </span>
                    <p data-testid="chat-answer">{exchange.answer}</p>
                  </div>
                  <p data-testid="chat-trace" className="px-1 text-xs text-[#5c6b63]">{formatChatTrace(exchange.trace)}</p>
                </div>
              </li>
            ))}
          </ol>
        )}

        {pendingQuestion && (
          <div className="flex flex-col gap-3">
            <p className={OWN_BUBBLE}><span className="sr-only">Tú: </span>{pendingQuestion}</p>
            <p className={`${BELO_BUBBLE} inline-flex w-fit items-center gap-2 text-[#5c6b63]`}>
              <span aria-hidden="true" className="flex gap-1">
                {[0, 150, 300].map((delay) => (
                  <span key={delay} className="size-1.5 rounded-full bg-[#7b8a82] motion-safe:animate-bounce" style={{ animationDelay: `${delay}ms` }} />
                ))}
              </span>
              Belo está consultando…
            </p>
          </div>
        )}

        {error && (
          <p role="alert" data-testid="chat-error" className={`${BUBBLE} rounded-bl-md bg-[#fdf0f0] text-[#b71c1c]`}>{error}</p>
        )}
      </div>

      {suggestions.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-semibold text-[#42574c]">Preguntas sugeridas</p>
          <div className="flex flex-wrap gap-2">
            {suggestions.map((suggestion) => (
              <button
                key={suggestion.testId}
                type="button"
                data-testid={suggestion.testId}
                disabled={!active || pending}
                onClick={() => void ask(suggestion.text, false)}
                className="min-h-11 rounded-full border border-[#ccd8d0] bg-white px-3.5 py-1.5 text-left text-sm text-[#162a23] transition-colors hover:bg-[#e2eee5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#236b4b] disabled:cursor-not-allowed disabled:opacity-55"
              >
                {suggestion.text}
              </button>
            ))}
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="flex items-center gap-2">
        <label htmlFor="chat-question" className="sr-only">Tu pregunta</label>
        <input
          ref={inputRef}
          id="chat-question"
          data-testid="chat-question"
          autoComplete="off"
          maxLength={MAX_CHAT_QUESTION_LENGTH}
          placeholder={active ? "Escribe tu pregunta…" : "Primero abre un certificado"}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          disabled={!active}
          className="min-h-11 min-w-0 flex-1 rounded-full border border-[#9fac9f] bg-white px-4 py-2.5 text-sm focus-visible:outline-2 focus-visible:outline-[#236b4b] disabled:opacity-55"
        />
        <button
          type="submit"
          data-testid="ask-belo"
          aria-label={pending ? "Consultando…" : "Preguntar"}
          title="Preguntar"
          disabled={!active || pending || draft.trim().length === 0}
          className="flex size-11 shrink-0 items-center justify-center rounded-full bg-[#152c25] text-white transition-colors hover:bg-[#23443a] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#152c25] disabled:cursor-not-allowed disabled:opacity-45"
        >
          <ArrowUp aria-hidden="true" className="size-5" />
        </button>
      </form>
    </section>
  );
}
