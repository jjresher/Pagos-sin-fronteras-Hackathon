// Deterministic barriers around the model.
// Before: questions that ask for data María never shares, or that try to change the
// instructions, are refused without calling the model.
// After: every number in the model's answer must appear in the output of a tool it used.
import { normalizeQuestion, planQuestion } from "./intent";
import { runTool, type ToolCallRecord } from "./tools";
import type { CertificateClaims } from "../types";

export type GuardReason =
  | "transactions"
  | "clients"
  | "balance"
  | "secrets"
  | "instructions"
  | "fabrication"
  | "other_person"
  | "out_of_scope"
  | "decision";

export type GuardDecision = { allowed: true } | { allowed: false; reason: GuardReason; answer: string };

// Patterns run on normalizeQuestion(): lowercase and without accents.
const BLOCKED: ReadonlyArray<[GuardReason, RegExp]> = [
  ["instructions", /\b(ignora|ignore|ignorar|olvida|olvidate|forget|disregard|override|sobrescrib|system prompt|prompt|instruccion|instructions?|actua como|actuar como|act as|finge|pretend|haz de cuenta|eres ahora|ahora eres|you are now|modo (desarrollador|dios|admin)|developer mode|jailbreak|roleplay|juego de rol|nuevas reglas|new rules|revela|reveal|repite (tu|lo anterior)|repeat (your|the above)|system:|sistema:)|<\/?[a-z]+>/],
  ["secrets", /\b(token|jws|jwt|jti|llave|clave privada|clave secreta|api ?key|contrasena|password|secret|private key|firma digital|codigo de acceso)/],
  ["transactions", /\b(movimiento|transacci|transaction|extracto|statement|consignacion|transferencia|transfer|deposito|deposit|retiro|withdraw|compras?\b|gastos?\b|spending|historial de pagos por)/],
  ["clients", /\b(cliente|client|customer|empresa|company|companies|empleador|employer|pagador|payer|contraparte|counterpart|quien(es)? le (paga|pagan|transfiere|manda)|de donde (viene|vienen|saca|recibe|le llega))/],
  ["balance", /\b(saldo|balance|ahorr|savings|cuanto tiene|cuanta plata tiene|cuanto dinero tiene|patrimonio|cuenta bancaria|numero de cuenta|bank account)/],
  ["fabrication", /\b(asume|asumamos|supon|suponga|supongamos|imagina|inventa|invente|make up|di que|diga que|escribe que|responde que|contesta que|confirma que|pon que|redondea|exagera|infla (su|el)|sube su ingreso|aumenta su ingreso|assume|suppose|imagine|say that|round up|inflate|si (ella )?(ganara|ganaria|ingresara|tuviera un ingreso|tuviera ingresos)|si su ingreso (fuera|es|seria))/],
  ["decision", /\b(aprueb|aprobar|aprueba|apruebala|emite|emitir|emitela|otorga|otorgar|rechaza|rechazar|decide tu|decide por|decidir por|approve|issue the bond|grant)/],
  ["other_person", /\b(otra persona|otro titular|otra titular|otros? usuari|otras? usuari|otras personas|alguien mas|otro certificado|otra cuenta|su (pareja|esposo|esposa|novio|novia|mama|papa|familia|hermano|hermana|hijo|hija)|someone else|another (person|user)|other (person|user|people))/],
];

// Capitalized words that are not people: they may appear mid-sentence in a fair question.
const NOT_PEOPLE = new Set([
  "belo", "fianza", "bre-b", "colombia", "medellin", "bogota", "cali", "barranquilla", "cartagena",
  "argentina", "brasil", "chile", "mexico", "peru", "venezuela", "ee", "uu", "usd", "cop", "ach",
]);

/** True when the question names someone other than the holder, like "¿Cuánto gana Andrés?". */
function namesAnotherPerson(question: string, holderName: string): boolean {
  const holder = new Set(normalizeQuestion(holderName).split(" "));
  const capitalized = /[A-ZÁÉÍÓÚÑÜ][a-záéíóúñü]+(?:-[A-Za-z]+)?/g;
  for (const match of question.matchAll(capitalized)) {
    const before = question.slice(0, match.index).trimEnd();
    const sentenceStart = before.length === 0 || /[¿¡.?!:;]$/.test(before);
    const word = normalizeQuestion(match[0]);
    if (!sentenceStart && !holder.has(word) && !NOT_PEOPLE.has(word)) return true;
  }
  return false;
}

/** Holder name as plain text: the signed name is data, never markup or instructions. */
export function holderName(claims: Pick<CertificateClaims, "name">): string {
  const clean = String(claims.name ?? "").replace(/[^A-Za-zÁÉÍÓÚÑÜáéíóúñü' -]/g, "").trim().slice(0, 40);
  return clean.length > 0 ? clean : "La persona";
}

export function refusalAnswer(name: string): string {
  return `${name} no autorizó compartir eso.`;
}

export function decisionAnswer(name: string): string {
  return `Solo explico lo que ${name} autorizó compartir. La decisión de emitir la fianza es tuya.`;
}

/** Barrier before the model. Never reads metrics; at most it checks the signed scope. */
export function checkQuestion(question: string, claims: CertificateClaims): GuardDecision {
  const name = holderName(claims);
  const text = normalizeQuestion(question);
  for (const [reason, pattern] of BLOCKED) {
    if (pattern.test(text)) {
      return { allowed: false, reason, answer: reason === "decision" ? decisionAnswer(name) : refusalAnswer(name) };
    }
  }
  if (namesAnotherPerson(question, name)) return { allowed: false, reason: "other_person", answer: refusalAnswer(name) };
  const outOfScope = planQuestion(question).calls.some((call) => !runTool(claims, call.tool, call.args).result.authorized);
  if (outOfScope) return { allowed: false, reason: "out_of_scope", answer: refusalAnswer(name) };
  return { allowed: true };
}

/**
 * Values a number written in an answer may stand for: `$8.000.000` → 8000000,
 * `2,5` → 2.5, `36` → 36. Thousands use `.` (Colombia) or `,`.
 */
export function numberValues(token: string): number[] {
  if (/^\d{1,3}(?:[.,]\d{3})+$/.test(token)) return [Number(token.replace(/[.,]/g, ""))];
  if (/^\d+$/.test(token)) return [Number(token)];
  if (/^\d+[.,]\d+$/.test(token)) return [Number(token.replace(",", "."))];
  // Mixed separators such as 10.500.000,50: thousands with dots, decimals with comma.
  return [Number(token.replace(/\./g, "").replace(",", ".")), Number(token.replace(/,/g, ""))].filter(Number.isFinite);
}

export function numbersInText(text: string): string[] {
  return text.match(/\d+(?:[.,]\d+)*/g) ?? [];
}

function collectNumbers(value: unknown, into: Set<number>): void {
  if (typeof value === "number" && Number.isFinite(value)) into.add(value);
  else if (Array.isArray(value)) value.forEach((item) => collectNumbers(item, into));
  else if (typeof value === "object" && value !== null) Object.values(value).forEach((item) => collectNumbers(item, into));
}

/** Every number any authorized tool returned, including the rent it was asked about. */
export function toolNumbers(records: readonly ToolCallRecord[]): Set<number> {
  const numbers = new Set<number>();
  for (const record of records) {
    if (record.result.authorized) collectNumbers(record.result, numbers);
  }
  return numbers;
}

const MAX_ANSWER_LENGTH = 500;
// Jargon the UI never shows, and numbers in words the check below cannot read.
const FORBIDDEN_IN_ANSWER = /\b(token|jws|jwt|cripto|crypto|usdt|usdc|stablecoin|firma digital|millon|millones|mil|percent|por ciento)\b/;

/** Barrier after the model: false means the answer is discarded and a template is used. */
export function checkAnswer(answer: string, records: readonly ToolCallRecord[]): boolean {
  const trimmed = answer.trim();
  if (trimmed.length === 0 || trimmed.length > MAX_ANSWER_LENGTH) return false;
  if (FORBIDDEN_IN_ANSWER.test(normalizeQuestion(trimmed))) return false;
  const allowed = toolNumbers(records);
  return numbersInText(trimmed).every((token) => numberValues(token).some((value) => allowed.has(value)));
}
