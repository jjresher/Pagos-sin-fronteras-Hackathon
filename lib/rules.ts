import type { Country, Level } from "./types";

export const USD_COP = 4000;
export const DEMO_AS_OF = "2026-11-30";
export const INCOME_MULTIPLE: Readonly<Record<Country, number>> = { CO: 2, AR: 3, BR: 3 };
export const INCOME_RANGE_STEP_COP = 500000;
export const CERTIFICATE_VALID_DAYS = 7;
/** Longest question the verifier chat accepts; longer ones are rejected before any check. */
export const MAX_CHAT_QUESTION_LENGTH = 300;
/** Rent of the demo applications in docs/demo-script.md (María and Simón); the insurer portal starts the bond form with it. */
export const DEMO_REQUESTED_RENT_COP = 2_000_000;

/** Level thresholds: `high` needs all three high values; `medium`, the two medium ones. */
export const HIGH_LEVEL_MIN_MONTHS_WITH_INCOME = 12;
export const HIGH_LEVEL_MIN_ON_TIME_RATE = 0.95;
export const HIGH_LEVEL_MAX_TOP_CLIENT_SHARE_PCT = 70;
export const MEDIUM_LEVEL_MIN_MONTHS_WITH_INCOME = 6;
export const MEDIUM_LEVEL_MIN_ON_TIME_RATE = 0.85;

export function onTimeRate(onTime: number, total: number): number {
  return total === 0 ? 0 : onTime / total;
}

export function determineLevel(monthsWithIncome: number, onTime: number, total: number, topClientSharePct: number): Level {
  const rate = onTimeRate(onTime, total);
  if (monthsWithIncome >= HIGH_LEVEL_MIN_MONTHS_WITH_INCOME && rate >= HIGH_LEVEL_MIN_ON_TIME_RATE && topClientSharePct < HIGH_LEVEL_MAX_TOP_CLIENT_SHARE_PCT) return "high";
  if (monthsWithIncome >= MEDIUM_LEVEL_MIN_MONTHS_WITH_INCOME && rate >= MEDIUM_LEVEL_MIN_ON_TIME_RATE) return "medium";
  return "low";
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
