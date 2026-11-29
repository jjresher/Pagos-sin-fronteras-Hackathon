"use client";

import { useState } from "react";
import type { CertificateClaims, CertificateOpenResponse, Metrics } from "@/lib/types";
import { postJson } from "@/lib/post-json";

type VerifyState = "idle" | "loading" | "valid" | "error";

const formatCOP = (value: number) => `$${new Intl.NumberFormat("es-CO").format(value)}`;

const ERROR_MESSAGES: Record<string, string> = {
  tampered: "Certificado inválido. Los datos pueden haber sido alterados.",
  expired: "Este certificado venció. Pide a la persona titular que genere uno nuevo.",
  revoked: "La persona titular revocó el acceso a este certificado.",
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
    if (state === "loading" || !accessCode.trim()) return;
    setState("loading");
    setResult(null);
    setErrorMessage("");
    onVerified?.(null);
    try {
      const response = await postJson<CertificateOpenResponse>("/api/certificates/open", { accessCode: accessCode.trim() });
      if (!response.ok) {
        // Unknown code, empty input or server misconfiguration: the API explains it in Spanish.
        setErrorMessage(response.message);
        setState("error");
        return;
      }
      const data = response.data;
      setResult(data);
      if (data.valid && data.claims) {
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
        <h2 data-testid="application-title" className="text-2xl font-semibold">
          {state === "valid" && result?.claims ? `Solicitud de ${result.claims.name}` : "Solicitud de arriendo sin codeudor"}
        </h2>
        <p className="mt-2 max-w-2xl leading-7 text-[#42574c]">
          Pide a la persona su código de acceso. El certificado muestra solo las métricas que autorizó, verificadas por Belo; nunca sus movimientos.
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
          placeholder="Escribe el código de 6 caracteres"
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
