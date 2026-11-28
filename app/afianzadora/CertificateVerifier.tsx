"use client";

import { useState } from "react";
import type { ApiError, CertificateClaims, CertificateOpenResponse, Metrics } from "@/lib/types";

type VerifyState = "idle" | "loading" | "valid" | "error";

const formatCOP = (value: number) => `$${new Intl.NumberFormat("es-CO").format(value)}`;

const ERROR_MESSAGES: Record<string, string> = {
  tampered: "Certificado inválido. Los datos pueden haber sido alterados.",
  expired: "Este certificado venció. Pide a María que genere uno nuevo.",
  revoked: "María revocó el acceso a este certificado.",
  used: "Este código ya fue usado. Solo puede abrirse una vez.",
};

function formatScopeItem(key: keyof Metrics, metrics: Partial<Metrics>): string | null {
  switch (key) {
    case "level": {
      const labels: Record<string, string> = { high: "Alto", medium: "Medio", low: "Bajo" };
      const val = metrics.level;
      return val ? `Nivel: ${labels[val] ?? val}` : null;
    }
    case "monthlyIncomeRangeCOP": {
      const val = metrics.monthlyIncomeRangeCOP;
      return val ? `Ingresos: ${formatCOP(val[0])} – ${formatCOP(val[1])} / mes` : null;
    }
    case "historyMonths": {
      const val = metrics.historyMonths;
      return val !== undefined ? `Historial: ${val} meses` : null;
    }
    case "monthsWithIncome": {
      const val = metrics.monthsWithIncome;
      return val !== undefined ? `Meses con ingresos: ${val}` : null;
    }
    case "topClientTenureMonths": {
      const val = metrics.topClientTenureMonths;
      return val !== undefined ? `Antigüedad con el cliente principal: ${val} meses` : null;
    }
    case "onTimePayments": {
      const val = metrics.onTimePayments;
      return val ? `Pagos a tiempo: ${val.onTime} de ${val.total}` : null;
    }
    case "minMonthlyBalanceAvgCOP": {
      const val = metrics.minMonthlyBalanceAvgCOP;
      return val !== undefined ? `Saldo mínimo promedio: ${formatCOP(val)}` : null;
    }
    case "topClientSharePct": {
      const val = metrics.topClientSharePct;
      return val !== undefined ? `Concentración por cliente: ${val}%` : null;
    }
    default:
      return null;
  }
}

function formatExpiry(exp: number): string {
  return new Date(exp * 1000).toLocaleDateString("es-CO", { day: "numeric", month: "long", year: "numeric" });
}

/** `onVerified` receives the claims of a valid certificate, or null when there is none open. */
export default function CertificateVerifier({ onVerified }: { onVerified?: (claims: CertificateClaims | null) => void } = {}) {
  const [accessCode, setAccessCode] = useState("");
  const [state, setState] = useState<VerifyState>("idle");
  const [result, setResult] = useState<CertificateOpenResponse | null>(null);
  const [errorMessage, setErrorMessage] = useState<string>("");

  async function handleOpen() {
    setState("loading");
    setResult(null);
    setErrorMessage("");
    onVerified?.(null);
    try {
      const res = await fetch("/api/certificates/open", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ accessCode: accessCode.trim() }),
      });
      const data: CertificateOpenResponse | ApiError = await res.json();
      if ("error" in data) {
        // Unknown code, empty input or server misconfiguration: the API explains it in Spanish.
        setErrorMessage(data.error.message);
        setState("error");
        return;
      }
      setResult(data);
      if (data.valid) {
        setState("valid");
        onVerified?.(data.claims);
      } else {
        const reason = data.reason ?? "tampered";
        setErrorMessage(ERROR_MESSAGES[reason] ?? "El certificado no es válido.");
        setState("error");
      }
    } catch {
      setErrorMessage("No se pudo conectar con el servidor. Intenta de nuevo.");
      setState("error");
    }
  }

  function handleReset() {
    onVerified?.(null);
    setState("idle");
    setAccessCode("");
    setResult(null);
    setErrorMessage("");
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold">Solicitud de María</h2>
        <p className="mt-2 max-w-2xl leading-7 text-[#42574c]">
          Diseñadora freelance en Medellín, sin codeudor. El certificado permitirá revisar solo las métricas que ella autorice.
        </p>
      </div>

      <div className="space-y-2">
        <label htmlFor="access-code" className="block text-sm font-semibold">
          Código de acceso
        </label>
        <input
          id="access-code"
          data-testid="access-code"
          inputMode="text"
          autoComplete="off"
          placeholder="Escribe el código de María"
          value={accessCode}
          onChange={(e) => setAccessCode(e.target.value)}
          disabled={state === "loading"}
          className="min-h-11 w-full rounded-xl border border-[#9fac9f] bg-white px-4 py-3 focus-visible:outline-2 focus-visible:outline-[#236b4b] disabled:opacity-55"
        />
      </div>

      <button
        type="button"
        data-testid="open-certificate"
        disabled={state === "loading" || accessCode.trim().length === 0}
        onClick={handleOpen}
        className="min-h-11 w-full rounded-xl bg-[#152c25] px-5 py-3 text-base font-semibold text-white transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#152c25] disabled:cursor-not-allowed disabled:opacity-55"
      >
        {state === "loading" ? "Verificando..." : "Abrir certificado"}
      </button>

      {/* valid state */}
      {state === "valid" && result?.claims && (
        <div
          data-testid="certificate-valid"
          role="status"
          className="rounded-2xl border border-[#236b4b] bg-[#eaf4ee] p-5 space-y-4"
        >
          <div className="flex items-center gap-2">
            <span className="text-[#236b4b] text-lg font-bold">✓</span>
            <p className="font-semibold text-[#236b4b]">Verificado por Belo · firma válida</p>
          </div>
          <div>
            <p className="text-sm font-semibold text-[#162a23]">{result.claims.name}</p>
          </div>
          <ul className="space-y-1">
            {result.claims.scope.map((key) => {
              const line = formatScopeItem(key, result.claims!.metrics);
              return line ? (
                <li key={key} className="text-sm text-[#42574c]">
                  {line}
                </li>
              ) : null;
            })}
          </ul>
          <p className="text-xs text-[#6b8c7a]">Vence el {formatExpiry(result.claims.exp)}</p>
        </div>
      )}

      {/* error state */}
      {state === "error" && (
        <div data-testid="certificate-error" role="alert" className="rounded-2xl border border-[#e57373] bg-[#fdf0f0] p-5 space-y-4">
          <p className="text-sm font-semibold text-[#b71c1c]">{errorMessage}</p>
          <button
            type="button"
            data-testid="try-another-code"
            onClick={handleReset}
            className="min-h-11 w-full rounded-xl border border-[#162a23] px-5 py-3 text-base font-medium text-[#162a23] transition-colors hover:bg-[#e2eee5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#236b4b]"
          >
            Intentar con otro código
          </button>
        </div>
      )}
    </div>
  );
}
