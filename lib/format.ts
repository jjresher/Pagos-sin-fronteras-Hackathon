// Display formats shared by the interfaces: `$2.000.000`, `US$500` and dates in Colombian Spanish.
import type { ChatTraceItem, VerifierToolName } from "./types";

export function formatCOP(value: number): string {
  return `$${new Intl.NumberFormat("es-CO", { maximumFractionDigits: 0 }).format(value)}`;
}

export function formatUSD(value: number): string {
  return `US$${new Intl.NumberFormat("es-CO", { maximumFractionDigits: 2 }).format(value)}`;
}

/**
 * Reads a whole peso amount typed as `2.000.000`, `$2,000,000` or `2000000`. `null` for anything else
 * (cents, negatives, zero, misplaced separators), so a typo never turns into a different amount.
 */
export function parseCOP(text: string): number | null {
  const compact = text.trim().replace(/^\$\s*/, "");
  if (!/^\d{1,3}(?:([.,])\d{3}(?:\1\d{3})*)?$|^\d+$/.test(compact)) return null;
  const value = Number(compact.replace(/[.,]/g, ""));
  return Number.isSafeInteger(value) && value > 0 ? value : null;
}

/** `2026-12-05` → `5 de diciembre de 2026`, read as a calendar date so no time zone shifts the day. */
export function formatDate(isoDate: string): string {
  const [year, month, day] = isoDate.slice(0, 10).split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day)).toLocaleDateString("es-CO", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

const TRACE_LABELS: Readonly<Record<VerifierToolName, string>> = {
  incomeVsRent: "ingreso vs canon",
  incomeRange: "rango de ingreso",
  onTimePayments: "pagos a tiempo",
  historyMonths: "meses de historial",
  level: "nivel",
  topClientShare: "concentración por cliente",
  levelExplanation: "explicación del nivel",
};

/**
 * Small line under an AI answer: `Usó: ingreso vs canon · regla 2× · dato firmado`.
 * The label already says "canon", so the rule drops its "el canon" ending.
 */
export function formatChatTrace(trace: readonly ChatTraceItem[]): string {
  if (trace.length === 0) return "Usó: ningún dato del certificado";
  const labels = [...new Set(trace.map((item) => TRACE_LABELS[item.tool]))];
  const rules = [...new Set(trace.flatMap((item) => (item.rule ? [`regla ${item.rule.replace(/\s+el canon$/, "")}`] : [])))];
  const sources = [...new Set(trace.map((item) => item.source))];
  return `Usó: ${[...labels, ...rules, ...sources].join(" · ")}`;
}
