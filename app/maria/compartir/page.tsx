"use client";

import { useState } from "react";
import Link from "next/link";
import { DemoFooter, SurfaceCard } from "@/components/demo-ui";
import type { CertificateCreateResponse, Metrics, RevokeResponse } from "@/lib/types";
import { postJson } from "@/lib/post-json";

type ScopeKey = keyof Metrics;

interface ScopeOption {
  key: ScopeKey;
  label: string;
  defaultChecked: boolean;
}

const SCOPE_OPTIONS: ScopeOption[] = [
  { key: "level", label: "Mi nivel (Alto / Medio / Bajo)", defaultChecked: true },
  { key: "monthlyIncomeRangeCOP", label: "Rango de ingresos mensuales", defaultChecked: true },
  { key: "historyMonths", label: "Meses de historial", defaultChecked: true },
  { key: "onTimePayments", label: "Pagos a tiempo", defaultChecked: true },
  { key: "minMonthlyBalanceAvgCOP", label: "Saldo mínimo promedio", defaultChecked: false },
  { key: "topClientSharePct", label: "Concentración por cliente", defaultChecked: false },
];

type Step = "selecting" | "consenting" | "generating" | "active" | "revoked";

type ActiveData = Pick<CertificateCreateResponse, "accessCode" | "jti" | "expiresAt">;

function formatExpiry(isoDate: string): string {
  const date = new Date(isoDate);
  return date.toLocaleDateString("es-CO", { day: "numeric", month: "long", year: "numeric" });
}

export default function CompartirPage() {
  const [step, setStep] = useState<Step>("selecting");
  const [selectedScope, setSelectedScope] = useState<Set<ScopeKey>>(
    new Set(SCOPE_OPTIONS.filter((o) => o.defaultChecked).map((o) => o.key))
  );
  const [consented, setConsented] = useState(false);
  const [activeData, setActiveData] = useState<ActiveData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  function toggleScope(key: ScopeKey) {
    setConsented(false);
    setSelectedScope((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  async function handleGenerate() {
    if (!consented || selectedScope.size === 0 || loading) return;
    setStep("generating");
    setError(null);
    setLoading(true);
    try {
      const result = await postJson<CertificateCreateResponse>("/api/certificates", { personId: "maria", scope: Array.from(selectedScope) });
      if (!result.ok) {
        setError(result.message);
        setStep("consenting");
        setLoading(false);
        return;
      }
      const data = result.data;
      setActiveData({ accessCode: data.accessCode, jti: data.jti, expiresAt: data.expiresAt });
      setStep("active");
    } catch {
      setError("No se pudo conectar con el servidor. Intenta de nuevo.");
      setStep("consenting");
    } finally {
      setLoading(false);
    }
  }

  async function handleRevoke() {
    if (!activeData || loading) return;
    const confirmed = window.confirm("¿Seguro que quieres revocar el acceso? El código dejará de funcionar.");
    if (!confirmed) return;
    setLoading(true);
    setError(null);
    try {
      const result = await postJson<RevokeResponse>(`/api/certificates/${activeData.jti}/revoke`, {});
      if (!result.ok) {
        setError(result.message);
        setLoading(false);
        return;
      }
      setStep("revoked");
    } catch {
      setError("No se pudo conectar con el servidor. Intenta de nuevo.");
    } finally {
      setLoading(false);
    }
  }

  async function handleCopy() {
    if (!activeData) return;
    try {
      await navigator.clipboard.writeText(activeData.accessCode);
      setError(null);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError("No se pudo copiar el código. Puedes seleccionarlo y copiarlo manualmente.");
    }
  }

  function handleStartOver() {
    setStep("selecting");
    setConsented(false);
    setActiveData(null);
    setError(null);
    setSelectedScope(new Set(SCOPE_OPTIONS.filter((o) => o.defaultChecked).map((o) => o.key)));
  }

  return (
    <main className="min-h-screen bg-[#141816] px-5 pb-10 pt-8 text-[#f6faf7]">
      <div className="mx-auto flex max-w-[390px] flex-col gap-7">
        <header className="flex items-center gap-3">
          <Link href="/maria" className="text-sm text-[#8ef4c5] underline-offset-2 hover:underline">← Volver</Link>
          <h1 className="text-xl font-semibold">Compartir métricas</h1>
        </header>

        {/* STEP: selecting */}
        {step === "selecting" && (
          <SurfaceCard dark className="flex flex-col gap-5">
            <div>
              <h2 className="text-lg font-semibold">¿Qué quieres compartir?</h2>
              <p className="mt-1 text-sm text-[#b8c2bc]">La afianzadora solo verá lo que tú autorices. Nada más.</p>
            </div>
            <fieldset className="space-y-3">
              <legend className="sr-only">Métricas a compartir</legend>
              {SCOPE_OPTIONS.map((option) => (
                <label key={option.key} className="flex cursor-pointer items-start gap-3 text-sm">
                  <input
                    type="checkbox"
                    className="mt-0.5 h-5 w-5 rounded accent-[#2af5ad]"
                    checked={selectedScope.has(option.key)}
                    onChange={() => toggleScope(option.key)}
                  />
                  <span>{option.label}</span>
                </label>
              ))}
            </fieldset>
            <button
              type="button"
              data-testid="btn-continue-scope"
              disabled={selectedScope.size === 0}
              onClick={() => setStep("consenting")}
              className="min-h-11 w-full rounded-xl bg-[#2af5ad] px-5 py-3 text-base font-semibold text-[#10221a] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2af5ad] disabled:cursor-not-allowed disabled:opacity-55"
            >
              Continuar
            </button>
          </SurfaceCard>
        )}

        {/* STEP: consenting */}
        {step === "consenting" && (
          <SurfaceCard dark className="flex flex-col gap-5">
            <div>
              <h2 className="text-lg font-semibold">Autorización de datos</h2>
            </div>
            <p className="text-sm leading-6 text-[#d5ddd8]">
              Estás a punto de generar un código de acceso para que la afianzadora vea las métricas que seleccionaste. El código vence en 7 días y solo puede usarse una vez. Puedes revocarlo cuando quieras.
            </p>
            <p className="text-sm leading-6 text-[#b8c2bc]">
              Estos datos son simulados y solo sirven para esta demostración.
            </p>
            {error && <p className="rounded-xl bg-[#3d1a1a] px-4 py-3 text-sm text-[#f57a6e]">{error}</p>}
            <label className="flex cursor-pointer items-start gap-3 text-sm">
              <input
                type="checkbox"
                data-testid="share-consent"
                className="mt-0.5 h-5 w-5 rounded accent-[#2af5ad]"
                checked={consented}
                onChange={(e) => setConsented(e.target.checked)}
              />
              <span>Entiendo y autorizo compartir estas métricas</span>
            </label>
            <button
              type="button"
              data-testid="generate-code"
              disabled={!consented || loading}
              onClick={handleGenerate}
              className="min-h-11 w-full rounded-xl bg-[#2af5ad] px-5 py-3 text-base font-semibold text-[#10221a] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2af5ad] disabled:cursor-not-allowed disabled:opacity-55"
            >
              {loading ? "Generando..." : "Generar código"}
            </button>
            <button
              type="button"
              onClick={() => { setError(null); setStep("selecting"); }}
              className="min-h-11 w-full rounded-xl border border-[#3b4740] px-5 py-3 text-base font-medium text-[#b8c2bc] transition-colors hover:border-[#8ef4c5] hover:text-[#8ef4c5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2af5ad]"
            >
              ← Atrás
            </button>
          </SurfaceCard>
        )}

        {/* STEP: generating */}
        {step === "generating" && (
          <SurfaceCard dark className="flex flex-col items-center gap-4 py-10">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-[#3b4740] border-t-[#2af5ad]" />
            <p className="text-sm text-[#b8c2bc]">Generando código...</p>
          </SurfaceCard>
        )}

        {/* STEP: active */}
        {step === "active" && activeData && (
          <SurfaceCard dark className="flex flex-col gap-5">
            <div>
              <h2 className="text-lg font-semibold">Código generado</h2>
              <p className="mt-1 text-sm text-[#b8c2bc]">Vence el {formatExpiry(activeData.expiresAt)}</p>
            </div>
            <div className="rounded-xl bg-[#141816] px-6 py-5 text-center">
              <p
                data-testid="display-access-code"
                className="font-mono text-4xl font-bold tracking-widest text-[#2af5ad]"
              >
                {activeData.accessCode}
              </p>
            </div>
            <p className="text-xs text-[#b8c2bc]">Este código solo puede usarse una vez. Compártelo solo con la afianzadora.</p>
            {error && <p className="rounded-xl bg-[#3d1a1a] px-4 py-3 text-sm text-[#f57a6e]">{error}</p>}
            <button
              type="button"
              data-testid="copy-code"
              onClick={handleCopy}
              className="min-h-11 w-full rounded-xl border border-[#2af5ad] px-5 py-3 text-base font-semibold text-[#2af5ad] transition-colors hover:bg-[#2af5ad] hover:text-[#10221a] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2af5ad]"
            >
              {copied ? "¡Copiado!" : "Copiar código"}
            </button>
            <button
              type="button"
              data-testid="revoke-code"
              disabled={loading}
              onClick={handleRevoke}
              className="min-h-11 w-full rounded-xl bg-[#5c1e1e] px-5 py-3 text-base font-semibold text-[#f57a6e] transition-colors hover:bg-[#7a2525] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f57a6e] disabled:cursor-not-allowed disabled:opacity-55"
            >
              {loading ? "Revocando..." : "Revocar acceso"}
            </button>
          </SurfaceCard>
        )}

        {/* STEP: revoked */}
        {step === "revoked" && (
          <SurfaceCard dark className="flex flex-col gap-5">
            <div data-testid="revoked-status">
              <h2 className="text-lg font-semibold text-[#f57a6e]">Acceso revocado</h2>
              <p className="mt-2 text-sm leading-6 text-[#b8c2bc]">El código ya no es válido. Puedes generar uno nuevo cuando lo necesites.</p>
            </div>
            <button
              type="button"
              data-testid="generate-another"
              onClick={handleStartOver}
              className="min-h-11 w-full rounded-xl bg-[#2af5ad] px-5 py-3 text-base font-semibold text-[#10221a] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2af5ad]"
            >
              Generar otro código
            </button>
          </SurfaceCard>
        )}

        <DemoFooter dark />
      </div>
    </main>
  );
}
