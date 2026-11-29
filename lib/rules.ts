import type { Country, Level, LevelExplanation, Metrics } from "./types";

export const USD_COP = 4000;
export const DEMO_AS_OF = "2026-11-30";
export const INCOME_MULTIPLE: Readonly<Record<Country, number>> = { CO: 2, AR: 3, BR: 3 };
export const INCOME_RANGE_STEP_COP = 500000;
export const CERTIFICATE_VALID_DAYS = 7;
/** Longest question the verifier chat accepts; longer ones are rejected before any check. */
export const MAX_CHAT_QUESTION_LENGTH = 300;
/** Rent of the demo applications in docs/demo-script.md (María and Simón); the insurer portal starts the bond form with it. */
export const DEMO_REQUESTED_RENT_COP = 2_000_000;

/** Level thresholds: `high` needs all three; `medium` needs its months with income and on-time share. */
export const HIGH_LEVEL_MIN_MONTHS = 12;
export const HIGH_LEVEL_MIN_ON_TIME_PCT = 95;
/** For `high`, the top client must bring strictly less than this share of the income. */
export const HIGH_LEVEL_MAX_TOP_CLIENT_SHARE_PCT = 70;
export const MEDIUM_LEVEL_MIN_MONTHS = 6;
export const MEDIUM_LEVEL_MIN_ON_TIME_PCT = 85;

/** Exact `onTime / total >= pct %` in integers; no payments never meets it. */
export function meetsOnTimePct(onTime: number, total: number, pct: number): boolean {
  return total > 0 && onTime * 100 >= pct * total;
}

export function determineLevel(monthsWithIncome: number, onTime: number, total: number, topClientSharePct: number): Level {
  if (
    monthsWithIncome >= HIGH_LEVEL_MIN_MONTHS && meetsOnTimePct(onTime, total, HIGH_LEVEL_MIN_ON_TIME_PCT)
    && topClientSharePct < HIGH_LEVEL_MAX_TOP_CLIENT_SHARE_PCT
  ) return "high";
  if (monthsWithIncome >= MEDIUM_LEVEL_MIN_MONTHS && meetsOnTimePct(onTime, total, MEDIUM_LEVEL_MIN_ON_TIME_PCT)) return "medium";
  return "low";
}

/**
 * Whole percentage of `part` over `whole`, rounded down so a value below a threshold never
 * shows as meeting it (30 of 36 → 83). 0 when `whole` is not positive; capped at 100.
 */
export function progressPct(part: number, whole: number): number {
  if (whole <= 0 || part <= 0) return 0;
  return Math.min(100, Math.floor((part * 100) / whole + 1e-9));
}

/**
 * Why the person has their level and what the next one asks for, with the same thresholds as
 * `determineLevel`. Simón: 83 % on time, below the 85 % of `medium`, so his reserve is 3 rents.
 */
export function explainLevel(metrics: Pick<Metrics, "level" | "monthsWithIncome" | "onTimePayments" | "topClientSharePct">): LevelExplanation {
  const { level, monthsWithIncome, topClientSharePct, onTimePayments: { onTime, total } } = metrics;
  const base = { level, onTimePct: progressPct(onTime, total), reserveMonths: reserveMonths(level) };
  if (level === "high") return { ...base, nextLevel: null };
  const next = level === "medium"
    ? { level: "high" as const, minOnTimePct: HIGH_LEVEL_MIN_ON_TIME_PCT, minMonthsWithIncome: HIGH_LEVEL_MIN_MONTHS, maxTopClientSharePct: HIGH_LEVEL_MAX_TOP_CLIENT_SHARE_PCT }
    : { level: "medium" as const, minOnTimePct: MEDIUM_LEVEL_MIN_ON_TIME_PCT, minMonthsWithIncome: MEDIUM_LEVEL_MIN_MONTHS, maxTopClientSharePct: null };
  const missing: NonNullable<LevelExplanation["nextLevel"]>["missing"] = [];
  if (!meetsOnTimePct(onTime, total, next.minOnTimePct)) missing.push("onTime");
  if (monthsWithIncome < next.minMonthsWithIncome) missing.push("months");
  if (next.maxTopClientSharePct !== null && topClientSharePct >= next.maxTopClientSharePct) missing.push("topClientShare");
  return { ...base, nextLevel: { ...next, reserveMonths: reserveMonths(next.level), missing } };
}

export function reserveMonths(level: Level): 1 | 2 | 3 {
  return level === "high" ? 1 : level === "medium" ? 2 : 3;
}

export function reserveTargetUSD(rentCOP: number, level: Level): number {
  return (rentCOP * reserveMonths(level)) / USD_COP;
}

/** Monthly bond fee as a percentage of the rent: 3/4/5 % by level, one point less with a locked reserve. */
export function monthlyBondFeePct(level: Level, reserveLocked: boolean): number {
  const percentage = level === "high" ? 3 : level === "medium" ? 4 : 5;
  return percentage - (reserveLocked ? 1 : 0);
}

export function monthlyBondFeeCOP(rentCOP: number, level: Level, reserveLocked: boolean): number {
  return Math.round((rentCOP * monthlyBondFeePct(level, reserveLocked)) / 100);
}
