// Deterministic barriers around the model.
// Before: questions that ask for data María never shares, or that try to change the
// instructions, are refused without calling the model.
// After: every number in the model's answer must appear in the output of a tool it used.
import { asksClientConcentration, normalizeQuestion, planQuestion } from "./intent";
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

// Asking about the main client's signed share is allowed (it goes to topClientShare and the
// scope check); asking for per-client amounts or for who the clients are never is.
const CLIENT_DETAILS = /\b(cada (uno de sus )?client|monto|nombre|se llama|quien|quienes|(que|cual|cuales) (client|empresa)|cuant[oa]s? (le |les )?(paga|pagan|transfiere|transfieren|manda|mandan|deposita|depositan|gira|giran|aporta|aportan|recibe|gana|cobra)|empresa|company|companies|empleador|employer|pagador|payer|contraparte|counterpart|de donde)/;

function asksSignedConcentration(question: string, text: string): boolean {
  return asksClientConcentration(question) && !CLIENT_DETAILS.test(text);
}

// Capitalized words that are never people.
const NOT_PEOPLE = new Set([
  "belo", "fianza", "bre-b", "colombia", "medellin", "bogota", "cali", "barranquilla", "cartagena",
  "argentina", "brasil", "chile", "mexico", "peru", "venezuela", "ee", "uu", "usd", "cop", "ach",
  "el", "la", "los", "las",
]);
// A name right after these verbs is whose data it is: "¿Cuánto gana Andrés?".
const DATA_VERBS = new Set(["gana", "recibe", "cobra", "tiene", "paga", "ingresa", "debe"]);
// Data a name can own: "el certificado de Andrés", "el historial de pagos de Laura".
const DATA_NOUNS = new Set(["ingreso", "ingresos", "nivel", "historial", "certificado", "pago", "pagos"]);
// After these words a capitalized word is a place: "en El Poblado", "por Laureles", "barrio Chapinero".
const PLACE_MARKERS = new Set(["en", "por", "para", "zona", "barrio", "sector"]);
const ARTICLES = new Set(["el", "la", "los", "las"]);
// Question words and sentence openers are never names: "¿Cuánto gana…?", "Oye, …", "¿Siempre paga…?".
const NOT_NAMES = new Set([
  "que", "cual", "cuales", "quien", "quienes", "como", "cuanto", "cuanta", "cuantos", "cuantas", "donde", "cuando",
  "oye", "y", "o", "pero", "hola", "bueno", "entonces", "ademas", "tambien", "dime", "acaso", "siempre", "nunca",
  "todavia", "aun", "ya", "hoy", "ahora", "solo", "si", "no", "es", "ella", "usted", "le", "se", "me", "nos", "su", "sus",
]);

function wordsOf(text: string): string[] {
  return normalizeQuestion(text).split(/[^a-z0-9-]+/).filter(Boolean);
}

/** "en Envigado", "en El Poblado", "cerca de Bello", "zona de Usaquén". */
function followsPlaceWord(before: readonly string[]): boolean {
  let end = before.length;
  while (end > 0 && ARTICLES.has(before[end - 1])) end -= 1;
  const [previous, second] = [before[end - 1], before[end - 2]];
  if (previous === undefined) return false;
  return PLACE_MARKERS.has(previous) || (previous === "de" && (second === "cerca" || PLACE_MARKERS.has(second)));
}

/**
 * True when the question asks for data of someone other than the holder. A capitalized word
 * counts as a person only as the owner of a data point: right after a data verb
 * ("¿Cuánto gana Andrés?"), right before one ("¿Laura paga a tiempo?") or in
 * "<dato> de <Nombre>" ("¿Y el certificado de Andrés?"). Places such as "en El Poblado" or
 * "cerca de Bello", question words and sentence openers never count.
 */
function namesAnotherPerson(question: string, holderName: string): boolean {
  const holder = new Set(wordsOf(holderName));
  const capitalized = /[A-ZÁÉÍÓÚÑÜ][a-záéíóúñü]+(?:-[A-Za-z]+)?/g;
  for (const match of question.matchAll(capitalized)) {
    const name = normalizeQuestion(match[0]);
    if (holder.has(name) || NOT_PEOPLE.has(name) || NOT_NAMES.has(name) || name.endsWith("mente")) continue;

    // Punctuation in between means the name is not next to that word: "Oye, Laura" or "Laura, paga".
    const rawBefore = question.slice(0, match.index);
    const rawAfter = question.slice((match.index ?? 0) + match[0].length);
    const before = /[¿¡.?!:;,]\s*$/.test(rawBefore) ? [] : wordsOf(rawBefore);
    const next = /^\s*[¿¡.?!:;,]/.test(rawAfter) ? undefined : wordsOf(rawAfter)[0];
    if (followsPlaceWord(before)) continue;

    const [previous, second, third, fourth] = [1, 2, 3, 4].map((back) => before[before.length - back]);
    if (DATA_VERBS.has(previous) || (next !== undefined && DATA_VERBS.has(next))) return true;
    // "certificado de X", "ingreso mensual de X", "historial de pagos de X".
    const ownsData = DATA_NOUNS.has(second) || DATA_NOUNS.has(third) || (third === "de" && DATA_NOUNS.has(fourth));
    if ((previous === "de" || previous === "del") && ownsData) return true;
  }
  return false;
}

/** The answer names the holder: the full name, or the first name when it is a real word. */
function mentionsHolder(answer: string, holder: string): boolean {
  const name = wordsOf(holder);
  const text = ` ${wordsOf(answer).join(" ")} `;
  if (name.length > 0 && text.includes(` ${name.join(" ")} `)) return true;
  return name[0] !== undefined && name[0].length >= 3 && text.includes(` ${name[0]} `);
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
    // The share of the main client still needs topClientSharePct in scope (checked below).
    if (reason === "clients" && asksSignedConcentration(question, text)) continue;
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
// Jargon the UI never shows, numbers in words the check below cannot read, and raw tool output
// (level values, field and tool names) that the model should have put in plain Spanish.
const FORBIDDEN_IN_ANSWER = /\b(token|jws|jwt|cripto|crypto|usdt|usdc|stablecoin|firma digital|millon|millones|mil|percent|por ciento|low|medium|high|unshared|factors|authorized|comparedlevel|herramienta|herramientas|incomevsrent|incomerange|ontimepayments|historymonths|topclientshare|levelexplanation|monthswithincome|topclientsharepct)\b/;

/**
 * Barrier after the model: false means the answer is discarded and a template is used.
 * It must name the holder, so no figure can be read as someone else's.
 */
export function checkAnswer(answer: string, records: readonly ToolCallRecord[], holder: string): boolean {
  const trimmed = answer.trim();
  if (trimmed.length === 0 || trimmed.length > MAX_ANSWER_LENGTH) return false;
  if (!mentionsHolder(trimmed, holder)) return false;
  if (FORBIDDEN_IN_ANSWER.test(normalizeQuestion(trimmed))) return false;
  const allowed = toolNumbers(records);
  return numbersInText(trimmed).every((token) => numberValues(token).some((value) => allowed.has(value)));
}
