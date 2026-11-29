// Insurer-side summary of an open certificate. It reads only the signed, in-scope claims:
// never the person's history, balances or reserve.
import {
  HIGH_LEVEL_MAX_TOP_CLIENT_SHARE_PCT, HIGH_LEVEL_MIN_MONTHS_WITH_INCOME, HIGH_LEVEL_MIN_ON_TIME_RATE,
  MEDIUM_LEVEL_MIN_MONTHS_WITH_INCOME, MEDIUM_LEVEL_MIN_ON_TIME_RATE, onTimeRate,
} from "./rules";
import type { CertificateClaims, Level, Metrics } from "./types";

export interface OnTimeEvidence {
  onTime: number;
  total: number;
  /** Whole percentage, rounded down so it never reaches a threshold the rate misses (30/36 → 83). */
  percent: number;
}

/** The next level's on-time threshold that the signed rate does not reach. */
export interface OnTimeGap {
  nextLevel: Exclude<Level, "low">;
  minPercent: number;
}

export interface CertificateEvidence {
  level: Level | null;
  onTime: OnTimeEvidence | null;
  /** Only when both `level` and `onTimePayments` are authorized, so no reason is inferred from absent claims. */
  onTimeGap: OnTimeGap | null;
  /** Other authorized keys, in the order the holder shared them. */
  contextKeys: Array<keyof Metrics>;
}

const NEXT_LEVEL_ON_TIME: Readonly<Record<Level, { nextLevel: Exclude<Level, "low">; minRate: number } | null>> = {
  low: { nextLevel: "medium", minRate: MEDIUM_LEVEL_MIN_ON_TIME_RATE },
  medium: { nextLevel: "high", minRate: HIGH_LEVEL_MIN_ON_TIME_RATE },
  high: null,
};

/** Whole percentage rounded down, in integers so 57 of 100 never reads as 56. */
function percentDown(onTime: number, total: number): number {
  return total === 0 ? 0 : Math.floor((onTime * 100) / total);
}

export function summarizeEvidence(claims: Pick<CertificateClaims, "scope" | "metrics">): CertificateEvidence {
  const authorized = (key: keyof Metrics) => claims.scope.includes(key) && claims.metrics[key] !== undefined;
  const level = authorized("level") ? claims.metrics.level! : null;
  const payments = authorized("onTimePayments") ? claims.metrics.onTimePayments! : null;
  const rate = payments ? onTimeRate(payments.onTime, payments.total) : null;
  const onTime = payments && rate !== null ? { onTime: payments.onTime, total: payments.total, percent: percentDown(payments.onTime, payments.total) } : null;

  const next = level ? NEXT_LEVEL_ON_TIME[level] : null;
  const onTimeGap = next && rate !== null && rate < next.minRate ? { nextLevel: next.nextLevel, minPercent: Math.round(next.minRate * 100) } : null;

  const contextKeys = [...new Set(claims.scope)].filter((key) => key !== "level" && key !== "onTimePayments" && authorized(key));
  return { level, onTime, onTimeGap, contextKeys };
}

/** Signed metrics `determineLevel` reads, besides the level itself. */
export type LevelFactorMetric = "onTimePayments" | "monthsWithIncome" | "topClientSharePct";

/** One signed metric against the threshold of the level it is compared with. */
export type LevelFactor =
  | { metric: "onTimePayments"; onTime: number; total: number; percent: number; minPercent: number; meets: boolean }
  | { metric: "monthsWithIncome"; months: number; minMonths: number; meets: boolean }
  | { metric: "topClientSharePct"; percent: number; maxPercent: number; meets: boolean };

export interface SignedLevelExplanation {
  level: Level;
  /** The next level up, or `high` itself for a high level: the thresholds the factors are checked against. */
  comparedLevel: Level;
  /** Only factors whose metric is authorized, in the order of `determineLevel`. */
  factors: LevelFactor[];
  /** Metrics the compared level depends on that this certificate does not share: never inferred. */
  unshared: LevelFactorMetric[];
}

interface LevelThresholds { minOnTimeRate: number; minMonthsWithIncome: number; maxTopClientSharePct: number | null }

const THRESHOLDS: Readonly<Record<Exclude<Level, "low">, LevelThresholds>> = {
  medium: { minOnTimeRate: MEDIUM_LEVEL_MIN_ON_TIME_RATE, minMonthsWithIncome: MEDIUM_LEVEL_MIN_MONTHS_WITH_INCOME, maxTopClientSharePct: null },
  high: {
    minOnTimeRate: HIGH_LEVEL_MIN_ON_TIME_RATE,
    minMonthsWithIncome: HIGH_LEVEL_MIN_MONTHS_WITH_INCOME,
    maxTopClientSharePct: HIGH_LEVEL_MAX_TOP_CLIENT_SHARE_PCT,
  },
};

const isCount = (value: unknown): value is number => Number.isInteger(value) && (value as number) >= 0;
const LEVELS: readonly Level[] = ["high", "medium", "low"];

/**
 * Why the signed level is what it is, using only authorized claims and the thresholds of
 * `determineLevel`. Simón: 30 of 36 on time (83 %) against the 85 % of `medium`. Null when the
 * level is not authorized. A metric outside the scope goes to `unshared` and no cause is derived from it.
 */
export function explainSignedLevel(claims: Pick<CertificateClaims, "scope" | "metrics">): SignedLevelExplanation | null {
  const read = <K extends keyof Metrics>(key: K): Metrics[K] | undefined =>
    claims.scope.includes(key) && Object.hasOwn(claims.metrics, key) ? claims.metrics[key] : undefined;
  const level = read("level");
  if (!level || !LEVELS.includes(level)) return null;

  const comparedLevel: Exclude<Level, "low"> = level === "low" ? "medium" : "high";
  const rules = THRESHOLDS[comparedLevel];
  const factors: LevelFactor[] = [];
  const unshared: LevelFactorMetric[] = [];

  const payments = read("onTimePayments");
  if (payments && isCount(payments.onTime) && isCount(payments.total) && payments.onTime <= payments.total) {
    factors.push({
      metric: "onTimePayments",
      onTime: payments.onTime,
      total: payments.total,
      percent: percentDown(payments.onTime, payments.total),
      minPercent: Math.round(rules.minOnTimeRate * 100),
      meets: onTimeRate(payments.onTime, payments.total) >= rules.minOnTimeRate,
    });
  } else unshared.push("onTimePayments");

  const months = read("monthsWithIncome");
  if (isCount(months)) {
    factors.push({ metric: "monthsWithIncome", months, minMonths: rules.minMonthsWithIncome, meets: months >= rules.minMonthsWithIncome });
  } else unshared.push("monthsWithIncome");

  if (rules.maxTopClientSharePct !== null) {
    const share = read("topClientSharePct");
    if (typeof share === "number" && Number.isFinite(share) && share >= 0 && share <= 100) {
      factors.push({ metric: "topClientSharePct", percent: share, maxPercent: rules.maxTopClientSharePct, meets: share < rules.maxTopClientSharePct });
    } else unshared.push("topClientSharePct");
  }

  return { level, comparedLevel, factors, unshared };
}
