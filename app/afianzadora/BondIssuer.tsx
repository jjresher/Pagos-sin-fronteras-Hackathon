"use client";

import { useState } from "react";
import { formatCOP, parseCOP } from "@/lib/format";
import type { Bond } from "@/lib/types";
import { postJson } from "@/lib/post-json";
import { DEMO_REQUESTED_RENT_COP } from "@/lib/rules";

// "pending": the API answered 409 reserve_not_locked. Not a rejection: the bond waits for the reserve.
type Stage = "form" | "confirm" | "issued" | "pending";

/**
 * Issues the simulated bond for the open certificate. The rent is typed by the insurer;
 * the API checks the certificate and the locked reserve, and returns the fee.
 */
export default function BondIssuer({ certificate }: { certificate: { jti: string; holderName: string } | null }) {
  const [rentText, setRentText] = useState(formatCOP(DEMO_REQUESTED_RENT_COP));
  const [stage, setStage] = useState<Stage>("form");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [bond, setBond] = useState<Bond | null>(null);
  const active = certificate !== null;
  const rentCOP = parseCOP(rentText);

  async function issue() {
    if (!certificate || rentCOP === null || pending) return;
    setPending(true);
    setError(null);
    const result = await postJson<Bond>("/api/bonds", { jti: certificate.jti, rentCOP });
    setPending(false);
    if (!result.ok) {
      if (result.code === "reserve_not_locked") {
        setStage("pending");
        return;
      }
      setError(result.message);
      setStage("form");
      return;
    }
    setBond(result.data);
    setStage("issued");
  }

  const holder = certificate?.holderName ?? "la persona";

  return (
    <section aria-labelledby="issue-bond-title" className="space-y-4">
      <div className="flex items-start justify-between gap-3">
        <h2 id="issue-bond-title" className="text-lg font-semibold">Emitir fianza</h2>
        <span className="shrink-0 rounded-full bg-[#e2eee5] px-2.5 py-1 text-xs">Simulación</span>
      </div>

      {stage === "pending" && (
        <div data-testid="bond-pending" role="status" className="space-y-3 rounded-2xl border border-[#c9a640] bg-[#fbf6e6] p-4">
          <p className="inline-flex rounded-full border border-[#c9a640] bg-white px-2.5 py-1 text-xs font-semibold text-[#6b5210]">Pendiente de reserva</p>
          <p className="font-semibold text-[#6b5210]">Pendiente: falta completar y bloquear la reserva</p>
          <p className="text-sm leading-6 text-[#4d4320]">
            La fianza de {holder} no se emitió todavía. Belo no encontró una reserva completa y bloqueada como contragarantía a favor de la afianzadora.
            El nivel del certificado no impide la fianza; solo falta la reserva.
          </p>
          <div>
            <p className="text-sm font-semibold text-[#4d4320]">Siguiente paso</p>
            <ol data-testid="bond-next-steps" className="mt-1 list-decimal space-y-1 pl-5 text-sm leading-6 text-[#4d4320]">
              <li>{holder} completa y bloquea su reserva desde su app.</li>
              <li>Vuelves a intentarlo con el mismo certificado, mientras siga vigente.</li>
            </ol>
          </div>
          <button
            type="button"
            data-testid="bond-retry"
            onClick={() => setStage("form")}
            className="min-h-11 w-full rounded-xl border border-[#162a23] px-5 py-3 text-base font-medium hover:bg-[#f2ecd6] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#236b4b]"
          >
            Volver a intentar
          </button>
        </div>
      )}

      {stage === "pending" ? null : stage === "issued" && bond ? (
        <div data-testid="bond-issued" role="status" className="space-y-3 rounded-2xl border border-[#236b4b] bg-[#eaf4ee] p-4">
          <p className="font-semibold text-[#236b4b]">✓ Fianza emitida para {holder}</p>
          <dl className="space-y-1.5 text-sm">
            <div className="flex justify-between gap-3"><dt className="text-[#42574c]">Canon</dt><dd data-testid="bond-rent" className="font-semibold">{formatCOP(bond.rentCOP)}</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-[#42574c]">Costo mensual</dt><dd data-testid="bond-fee" className="font-semibold">{bond.monthlyFeePct} % · {formatCOP(bond.monthlyFeeCOP)}</dd></div>
          </dl>
          <p className="text-xs leading-5 text-[#42574c]">
            Sin codeudor. La reserva de {holder} queda bloqueada como contragarantía a favor de la afianzadora. Fianza simulada: no es una póliza real.
          </p>
        </div>
      ) : (
        <>
          <p className="text-sm leading-6 text-[#42574c]">
            {active
              ? `Belo revisa el certificado y que ${holder} tenga su reserva completa y bloqueada. El costo lo calcula Belo.`
              : "Disponible después de abrir un certificado válido."}
          </p>

          <div className="space-y-2">
            <label htmlFor="bond-rent-input" className="block text-sm font-semibold">Canon mensual del arriendo</label>
            <input
              id="bond-rent-input"
              data-testid="bond-rent-input"
              inputMode="numeric"
              autoComplete="off"
              value={rentText}
              onChange={(event) => { setRentText(event.target.value); setStage("form"); setError(null); }}
              disabled={!active || pending}
              className="min-h-11 w-full rounded-xl border border-[#9fac9f] bg-white px-4 py-3 focus-visible:outline-2 focus-visible:outline-[#236b4b] disabled:opacity-55"
            />
          </div>

          {stage === "confirm" && rentCOP !== null ? (
            <div data-testid="bond-confirm-panel" className="space-y-3 rounded-2xl border border-[#ccd8d0] bg-[#f1f3ef] p-4">
              <p className="text-sm leading-6">
                Vas a emitir una fianza simulada para {holder} por un canon de {formatCOP(rentCOP)}. ¿Confirmas?
              </p>
              <div className="flex flex-col gap-2 sm:flex-row">
                <button
                  type="button"
                  data-testid="confirm-bond"
                  disabled={pending}
                  onClick={() => void issue()}
                  className="min-h-11 flex-1 rounded-xl bg-[#152c25] px-5 py-3 text-base font-semibold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#152c25] disabled:cursor-not-allowed disabled:opacity-55"
                >
                  {pending ? "Emitiendo…" : "Confirmar"}
                </button>
                <button
                  type="button"
                  data-testid="cancel-bond"
                  disabled={pending}
                  onClick={() => setStage("form")}
                  className="min-h-11 flex-1 rounded-xl border border-[#162a23] px-5 py-3 text-base font-medium hover:bg-[#e2eee5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#236b4b] disabled:opacity-55"
                >
                  Cancelar
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              data-testid="issue-bond"
              disabled={!active || rentCOP === null}
              onClick={() => { setError(null); setStage("confirm"); }}
              className="min-h-11 w-full rounded-xl bg-[#152c25] px-5 py-3 text-base font-semibold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#152c25] disabled:cursor-not-allowed disabled:opacity-55"
            >
              Emitir fianza
            </button>
          )}

          {error && <p role="alert" data-testid="bond-error" className="rounded-xl bg-[#fdf0f0] px-4 py-3 text-sm text-[#b71c1c]">{error}</p>}
        </>
      )}
    </section>
  );
}
