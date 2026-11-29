// Deterministic reading of the insurer's question: which tools it needs and which rent it
// names. Used by the guard (scope check before the model), by the demo cache and by the
// template answers, so the demo never needs the network.
import { isValidRentCOP } from "./tools";
import type { VerifierToolName } from "../types";

const ZERO_WIDTH = /[​-‍⁠﻿]/g;
const COMBINING_MARKS = /[̀-ͯ]/g;

/** Lowercase, without accents, zero-width characters or repeated spaces. */
export function normalizeQuestion(text: string): string {
  return text
    .normalize("NFD")
    .replace(COMBINING_MARKS, "")
    .replace(ZERO_WIDTH, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

const MILLION = 1_000_000;
const WORD_NUMBERS: Readonly<Record<string, number>> = {
  un: 1, uno: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10,
};

/** Reads `2.000.000`, `2000000`, `2,5` or `2.5` as a number (Colombian thousands separator). */
function parseNumberToken(token: string): number | null {
  if (/^\d{1,3}(?:[.,]\d{3})+$/.test(token)) return Number(token.replace(/[.,]/g, ""));
  if (/^\d+(?:[.,]\d+)?$/.test(token)) return Number(token.replace(",", "."));
  return null;
}

/**
 * First monthly rent named in the question, in pesos: `$2.000.000`, `2000000`, `2 millones`,
 * `2,5 millones`, `dos millones` or `dos millones y medio`. Null when there is none.
 */
export function parseRentCOP(question: string): number | null {
  const text = normalizeQuestion(question);
  const amount = /(\d+(?:[.,]\d+)*)\s*(millones|millon|mill|mm|m)?\b(\s*y medio)?/g;
  for (const match of text.matchAll(amount)) {
    const value = parseNumberToken(match[1]);
    if (value === null) continue;
    const pesos = match[2] ? (value + (match[3] ? 0.5 : 0)) * MILLION : value;
    const rounded = Math.round(pesos);
    if (isValidRentCOP(rounded) && rounded >= 100_000) return rounded;
  }
  const words = /\b(un|uno|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez) (millones|millon)( y medio)?\b/.exec(text);
  if (words) return (WORD_NUMBERS[words[1]] + (words[3] ? 0.5 : 0)) * MILLION;
  return null;
}

export interface PlannedCall { tool: VerifierToolName; args: { rentCOP?: number } }

export interface QuestionPlan {
  calls: PlannedCall[];
  /** Asks whether income covers a rent but names no amount. */
  needsRent: boolean;
}

const RENT_WORDS = /\b(canon|arriendo|alquiler|renta|rent)\b/;
const COVERS_WORDS = /\b(alcanza|alcanzaria|cubre|cubriria|puede pagar|podria pagar|le da|da para|sirve|aguanta|califica|afford|cover)/;
const INCOME_WORDS = /\b(ingreso|ingresos|gana|ganancia|recibe|sueldo|salario|income|earn)/;
const ON_TIME_WORDS = /\b(a tiempo|puntual|al dia|atras|mora|cumplid|on time)/;
const HISTORY_WORDS = /\b(historial|antiguedad|cuanto tiempo|hace cuanto|desde cuando|meses (en|con) belo|history)/;
const LEVEL_WORDS = /\b(nivel|riesgo|perfil|level)\b/;
// "¿Qué explica su nivel?", "¿Por qué tiene nivel bajo?": the reason, not only the level.
const EXPLAIN_WORDS = /\b(explica|explicas|explicacion|por que|porque|motivo|razon|causa|debido a|se debe|que influye|de que depende|why|explain)/;
const CONCENTRATION_WORDS = /\b(concentrad|concentracion|depende (mucho |demasiado |solo |solamente )?de (un|una|su|sus|algun|pocos|un solo|un unico) client|dependencia de (un|su|sus|pocos) client|cliente principal|principal cliente)/;

/** Asks how much of the income depends on one client (the signed `topClientSharePct`). */
export function asksClientConcentration(question: string): boolean {
  return CONCENTRATION_WORDS.test(normalizeQuestion(question));
}

/** Tools a question needs, read without any model. */
export function planQuestion(question: string): QuestionPlan {
  const text = normalizeQuestion(question);
  const calls: PlannedCall[] = [];
  const rentCOP = parseRentCOP(question);
  const asksConcentration = CONCENTRATION_WORDS.test(text);
  const asksCoverage = (RENT_WORDS.test(text) && (COVERS_WORDS.test(text) || rentCOP !== null)) || (COVERS_WORDS.test(text) && rentCOP !== null);

  if (asksCoverage && rentCOP !== null) calls.push({ tool: "incomeVsRent", args: { rentCOP } });
  else if (INCOME_WORDS.test(text) && !asksConcentration) calls.push({ tool: "incomeRange", args: {} });
  if (ON_TIME_WORDS.test(text)) calls.push({ tool: "onTimePayments", args: {} });
  if (HISTORY_WORDS.test(text)) calls.push({ tool: "historyMonths", args: {} });
  if (LEVEL_WORDS.test(text)) calls.push({ tool: EXPLAIN_WORDS.test(text) ? "levelExplanation" : "level", args: {} });
  if (asksConcentration) calls.push({ tool: "topClientShare", args: {} });

  return { calls, needsRent: asksCoverage && rentCOP === null };
}
