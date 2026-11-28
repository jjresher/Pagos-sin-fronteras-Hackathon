// Answers built without the model, only from tool output: the demo cache phrasing and the
// templates used when there is no provider, it fails, or its answer is discarded.
import demoCache from "./demo-cache.json";
import { holderName, refusalAnswer } from "./guard";
import { normalizeQuestion, parseRentCOP, planQuestion } from "./intent";
import { runTool, type IncomeVsRentResult, type ToolCallRecord } from "./tools";
import { formatCOP } from "../format";
import type { CertificateClaims, Level } from "../types";

export interface BuiltAnswer { answer: string; records: ToolCallRecord[] }

interface CacheEntry {
  id: string;
  questions: string[];
  keywords: string[][];
  tools: string[];
  answers: Partial<Record<string, string>>;
}

const CACHE_ENTRIES: readonly CacheEntry[] = demoCache.entries;

const LEVEL_LABELS: Readonly<Record<Level, string>> = { high: "alto", medium: "medio", low: "bajo" };

/** Replaces `{key}` placeholders; null if one has no value, so nothing half-filled is shown. */
export function fillTemplate(template: string, values: Readonly<Record<string, string>>): string | null {
  let missing = false;
  const filled = template.replace(/\{(\w+)\}/g, (_match, key: string) => {
    if (!Object.hasOwn(values, key)) missing = true;
    return values[key] ?? "";
  });
  return missing ? null : filled;
}

function rentValues(result: IncomeVsRentResult): Record<string, string> {
  return {
    incomeMin: formatCOP(result.incomeRangeCOP[0]),
    incomeMax: formatCOP(result.incomeRangeCOP[1]),
    multiple: String(result.multiple),
    rent: formatCOP(result.rentCOP),
    required: formatCOP(result.requiredIncomeCOP),
  };
}

/** One sentence per tool. Every sentence with data names the holder, so it is never read as someone else's. */
function sentenceFor(record: ToolCallRecord, name: string): string {
  const { result } = record;
  if (!result.authorized) return "";
  if ("covers" in result) {
    const values = rentValues(result);
    return result.covers
      ? `Sí. El ingreso mensual verificado de ${name} está entre ${values.incomeMin} y ${values.incomeMax}, al menos ${values.multiple} veces un canon de ${values.rent}.`
      : `No. El ingreso verificado de ${name} (${values.incomeMin} a ${values.incomeMax}) no alcanza ${values.required}, lo que pide la regla de ${values.multiple} veces el canon.`;
  }
  if ("incomeRangeCOP" in result) {
    return `El ingreso mensual verificado de ${name} está entre ${formatCOP(result.incomeRangeCOP[0])} y ${formatCOP(result.incomeRangeCOP[1])}.`;
  }
  if ("onTime" in result) return `${name} hizo a tiempo ${result.onTime} de ${result.total} pagos con fecha límite.`;
  if ("months" in result) return `${name} tiene ${result.months} meses de historial en Belo.`;
  if ("topClientSharePct" in result) return `El cliente principal de ${name} aporta el ${result.topClientSharePct} % de su ingreso verificado.`;
  return `${name} tiene nivel ${LEVEL_LABELS[result.level]}.`;
}

/** What this certificate lets the AI explain, without any number. */
export function helpAnswer(claims: CertificateClaims): string {
  const name = holderName(claims);
  const topics: string[] = [];
  if (runTool(claims, "incomeRange").result.authorized) topics.push("si su ingreso cubre un canon", "su rango de ingreso");
  if (runTool(claims, "onTimePayments").result.authorized) topics.push("si paga a tiempo");
  if (runTool(claims, "historyMonths").result.authorized) topics.push("sus meses de historial");
  if (runTool(claims, "topClientShare").result.authorized) topics.push("qué tanto depende de su cliente principal");
  if (runTool(claims, "level").result.authorized) topics.push("su nivel");
  if (topics.length === 0) return refusalAnswer(name);
  const list = topics.length === 1 ? topics[0] : `${topics.slice(0, -1).join(", ")} y ${topics[topics.length - 1]}`;
  return `Puedo decirte lo que ${name} autorizó: ${list}.`;
}

/** Template answer from tool output. Any unauthorized tool turns the whole answer into a refusal. */
export function templateFromRecords(claims: CertificateClaims, records: readonly ToolCallRecord[]): string {
  if (records.length === 0) return helpAnswer(claims);
  const name = holderName(claims);
  if (records.some((record) => !record.result.authorized)) return refusalAnswer(name);
  return records
    .filter((record, index) => records.findIndex((other) => other.tool === record.tool) === index)
    .map((record) => sentenceFor(record, name))
    .join(" ");
}

/** Template answer for a question, choosing the tools with the deterministic plan. */
export function templateAnswer(question: string, claims: CertificateClaims): BuiltAnswer {
  const plan = planQuestion(question);
  if (plan.needsRent && plan.calls.length === 0) {
    return { answer: `¿De cuánto es el canon? Escríbelo en pesos y te digo si el ingreso verificado de ${holderName(claims)} lo cubre.`, records: [] };
  }
  const records = plan.calls.map((call) => runTool(claims, call.tool, call.args));
  return { answer: templateFromRecords(claims, records), records };
}

function findCacheEntry(question: string): CacheEntry | undefined {
  const text = normalizeQuestion(question).replace(/[¿?¡!]/g, "").trim();
  return CACHE_ENTRIES.find((entry) =>
    entry.questions.some((cached) => normalizeQuestion(cached).replace(/[¿?¡!]/g, "").trim() === text)
    || entry.keywords.every((group) => group.some((keyword) => text.includes(keyword))));
}

/** Demo cache: curated phrasing for the script questions, filled with tool output. */
export function cachedAnswer(question: string, claims: CertificateClaims): BuiltAnswer | null {
  const entry = findCacheEntry(question);
  if (!entry) return null;
  const holder = holderName(claims);

  if (!entry.tools.includes("incomeVsRent")) {
    const answer = fillTemplate(entry.answers.refused ?? "", { holder });
    return answer ? { answer, records: [] } : null;
  }

  const rentCOP = parseRentCOP(question);
  if (rentCOP === null) {
    const answer = fillTemplate(entry.answers.needsRent ?? "", { holder });
    return answer ? { answer, records: [] } : null;
  }
  const record = runTool(claims, "incomeVsRent", { rentCOP });
  if (!record.result.authorized || !("covers" in record.result)) return { answer: refusalAnswer(holder), records: [record] };
  const template = record.result.covers ? entry.answers.covers : entry.answers.short;
  const answer = fillTemplate(template ?? "", { ...rentValues(record.result), holder });
  return answer ? { answer, records: [record] } : null;
}

/** The questions the cache was written for, to check it in tests. */
export function cachedQuestions(): string[] {
  return CACHE_ENTRIES.flatMap((entry) => entry.questions);
}
