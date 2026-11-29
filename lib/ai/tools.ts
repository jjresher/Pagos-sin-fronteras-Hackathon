// Read-only tools of the verifier AI. They read ONLY `claims.metrics` of a certificate that
// was already verified, and only the keys in `claims.scope`. No tool returns transactions,
// balances, per-client amounts or client names (topClientShare is only the signed share of
// the main client), and every number comes from lib/metrics.ts and lib/rules.ts: the model
// only copies them.
import { explainSignedLevel, type SignedLevelExplanation } from "../evidence";
import { incomeVsRent as coversRent, requiredIncomeCOP } from "../metrics";
import { INCOME_MULTIPLE } from "../rules";
import type { CertificateClaims, ChatTraceItem, Level, Metrics, VerifierToolName } from "../types";

export interface NotAuthorized { authorized: false }

export interface IncomeVsRentResult {
  authorized: true;
  covers: boolean;
  rentCOP: number;
  multiple: number;
  requiredIncomeCOP: number;
  incomeRangeCOP: [number, number];
}
export interface IncomeRangeResult { authorized: true; incomeRangeCOP: [number, number] }
export interface OnTimePaymentsResult { authorized: true; onTime: number; total: number }
export interface HistoryMonthsResult { authorized: true; months: number }
export interface LevelResult { authorized: true; level: Level }
export interface TopClientShareResult { authorized: true; topClientSharePct: number }
export type LevelExplanationResult = { authorized: true } & SignedLevelExplanation;

export type ToolResult =
  | NotAuthorized
  | IncomeVsRentResult
  | IncomeRangeResult
  | OnTimePaymentsResult
  | HistoryMonthsResult
  | LevelResult
  | TopClientShareResult
  | LevelExplanationResult;

/** What the model gets back when it calls a tool that does not exist or with bad arguments. */
export interface ToolError { error: "unknown_tool" | "invalid_arguments" }

export interface ToolCallRecord {
  tool: VerifierToolName;
  args: { rentCOP?: number };
  result: ToolResult;
}

export const NOT_AUTHORIZED: NotAuthorized = Object.freeze({ authorized: false });
export const TRACE_SOURCE = "dato firmado" as const;

/** Biggest rent the tools accept; anything above is not a real monthly rent. */
const MAX_RENT_COP = 1_000_000_000;

export const VERIFIER_TOOL_NAMES: readonly VerifierToolName[] = [
  "incomeVsRent", "incomeRange", "onTimePayments", "historyMonths", "level", "topClientShare", "levelExplanation",
];

function isToolName(value: unknown): value is VerifierToolName {
  return typeof value === "string" && (VERIFIER_TOOL_NAMES as readonly string[]).includes(value);
}

/** A metric is readable only if it is in the signed scope and present in the signed metrics. */
function readMetric<K extends keyof Metrics>(claims: CertificateClaims, key: K): Metrics[K] | undefined {
  if (!claims.scope.includes(key)) return undefined;
  return Object.hasOwn(claims.metrics, key) ? claims.metrics[key] : undefined;
}

const isCount = (value: unknown): value is number => Number.isInteger(value) && (value as number) >= 0;

function readRange(claims: CertificateClaims): [number, number] | undefined {
  const range = readMetric(claims, "monthlyIncomeRangeCOP");
  if (!Array.isArray(range) || range.length !== 2 || !range.every(isCount)) return undefined;
  return [range[0], range[1]];
}

export function isValidRentCOP(value: unknown): value is number {
  return Number.isInteger(value) && (value as number) > 0 && (value as number) <= MAX_RENT_COP;
}

export function incomeVsRent(claims: CertificateClaims, rentCOP: number): IncomeVsRentResult | NotAuthorized {
  const range = readRange(claims);
  const multiple = INCOME_MULTIPLE[claims.country];
  if (!range || multiple === undefined || !isValidRentCOP(rentCOP)) return NOT_AUTHORIZED;
  return {
    authorized: true,
    covers: coversRent({ monthlyIncomeRangeCOP: range }, rentCOP, multiple),
    rentCOP,
    multiple,
    requiredIncomeCOP: requiredIncomeCOP(rentCOP, multiple),
    incomeRangeCOP: range,
  };
}

export function incomeRange(claims: CertificateClaims): IncomeRangeResult | NotAuthorized {
  const range = readRange(claims);
  return range ? { authorized: true, incomeRangeCOP: range } : NOT_AUTHORIZED;
}

export function onTimePayments(claims: CertificateClaims): OnTimePaymentsResult | NotAuthorized {
  const payments = readMetric(claims, "onTimePayments");
  if (!payments || !isCount(payments.onTime) || !isCount(payments.total)) return NOT_AUTHORIZED;
  return { authorized: true, onTime: payments.onTime, total: payments.total };
}

export function historyMonths(claims: CertificateClaims): HistoryMonthsResult | NotAuthorized {
  const months = readMetric(claims, "historyMonths");
  return isCount(months) ? { authorized: true, months } : NOT_AUTHORIZED;
}

const LEVELS: readonly Level[] = ["high", "medium", "low"];

export function level(claims: CertificateClaims): LevelResult | NotAuthorized {
  const value = readMetric(claims, "level");
  return value && LEVELS.includes(value) ? { authorized: true, level: value } : NOT_AUTHORIZED;
}

/** Signed share of income from the main client, as a percentage. Never its name or amounts. */
export function topClientShare(claims: CertificateClaims): TopClientShareResult | NotAuthorized {
  const share = readMetric(claims, "topClientSharePct");
  const valid = typeof share === "number" && Number.isFinite(share) && share >= 0 && share <= 100;
  return valid ? { authorized: true, topClientSharePct: share } : NOT_AUTHORIZED;
}

/**
 * Why the signed level is what it is (`explainSignedLevel` in lib/evidence.ts): the authorized
 * factors against the thresholds of lib/rules.ts, and which ones the certificate does not share.
 */
export function levelExplanation(claims: CertificateClaims): LevelExplanationResult | NotAuthorized {
  const explanation = explainSignedLevel(claims);
  return explanation ? { authorized: true, ...explanation } : NOT_AUTHORIZED;
}

/** Runs one tool with already validated arguments. */
export function runTool(claims: CertificateClaims, tool: VerifierToolName, args: { rentCOP?: number } = {}): ToolCallRecord {
  const result: ToolResult = (() => {
    switch (tool) {
      case "incomeVsRent": return incomeVsRent(claims, args.rentCOP ?? Number.NaN);
      case "incomeRange": return incomeRange(claims);
      case "onTimePayments": return onTimePayments(claims);
      case "historyMonths": return historyMonths(claims);
      case "level": return level(claims);
      case "topClientShare": return topClientShare(claims);
      case "levelExplanation": return levelExplanation(claims);
    }
  })();
  return { tool, args: tool === "incomeVsRent" ? { rentCOP: args.rentCOP } : {}, result };
}

/** Validates a call proposed by the model; the model's arguments are untrusted input. */
export function runModelToolCall(
  claims: CertificateClaims,
  name: unknown,
  args: unknown,
): ToolCallRecord | ToolError {
  if (!isToolName(name)) return { error: "unknown_tool" };
  if (name !== "incomeVsRent") return runTool(claims, name);
  const rentCOP = typeof args === "object" && args !== null ? (args as Record<string, unknown>).rentCOP : undefined;
  if (!isValidRentCOP(rentCOP)) return { error: "invalid_arguments" };
  return runTool(claims, name, { rentCOP });
}

export function isAuthorized(record: ToolCallRecord): boolean {
  return record.result.authorized;
}

/** Plain-language rule each tool applied, for the trace under the answer. */
function ruleFor(record: ToolCallRecord): string | undefined {
  const { result } = record;
  if (result.authorized && "multiple" in result) return `${result.multiple}× el canon`;
  if (result.authorized && "factors" in result) {
    const onTime = result.factors.find((factor) => factor.metric === "onTimePayments");
    if (onTime && "minPercent" in onTime) return `${onTime.minPercent} % a tiempo`;
  }
  return undefined;
}

/** One trace item per authorized tool, in order of first use. */
export function traceFor(records: readonly ToolCallRecord[]): ChatTraceItem[] {
  const trace: ChatTraceItem[] = [];
  for (const record of records) {
    if (!isAuthorized(record) || trace.some((item) => item.tool === record.tool)) continue;
    const rule = ruleFor(record);
    trace.push(rule ? { tool: record.tool, rule, source: TRACE_SOURCE } : { tool: record.tool, source: TRACE_SOURCE });
  }
  return trace;
}

/** Provider-neutral declarations (JSON Schema) the model can call. */
export interface ToolDeclaration {
  name: VerifierToolName;
  description: string;
  parameters?: Record<string, unknown>;
}

export const TOOL_DECLARATIONS: readonly ToolDeclaration[] = [
  {
    name: "incomeVsRent",
    description: "Dice si el ingreso verificado cubre un canon mensual con la regla del país (por ejemplo, 2 veces el canon en Colombia). Usa el límite inferior del rango. Devuelve covers, rentCOP, multiple, requiredIncomeCOP e incomeRangeCOP, o authorized: false.",
    parameters: {
      type: "object",
      properties: { rentCOP: { type: "integer", description: "Canon mensual en pesos colombianos, sin puntos. Ejemplo: 2000000." } },
      required: ["rentCOP"],
    },
  },
  { name: "incomeRange", description: "Rango de ingreso mensual verificado en pesos: incomeRangeCOP [mínimo, máximo], o authorized: false." },
  { name: "onTimePayments", description: "Pagos con fecha límite hechos a tiempo: onTime de total, o authorized: false." },
  { name: "historyMonths", description: "Meses de historial en Belo: months, o authorized: false." },
  { name: "level", description: "Nivel de la persona: high (alto), medium (medio) o low (bajo), o authorized: false." },
  { name: "topClientShare", description: "Qué porcentaje de su ingreso del último año aporta su cliente principal: topClientSharePct, o authorized: false. Nunca da nombres de clientes ni montos." },
  {
    name: "levelExplanation",
    description: "Explica el nivel con los datos firmados que la persona autorizó: level, comparedLevel (el nivel con cuyos umbrales se compara: el siguiente, o high si ya es alto), factors (cada dato autorizado con su valor, su umbral y meets) y unshared (datos que el certificado no incluye; nunca supongas su valor ni que son la causa), o authorized: false.",
  },
];
