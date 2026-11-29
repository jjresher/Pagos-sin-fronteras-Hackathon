// Insurer-side summary of an open certificate. It reads only the signed, in-scope claims:
// never the person's history, balances or reserve.
import { HIGH_LEVEL_MIN_ON_TIME_PCT, meetsOnTimePct, MEDIUM_LEVEL_MIN_ON_TIME_PCT, progressPct } from "./rules";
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

// Same thresholds and comparison as `determineLevel` in lib/rules.ts.
const NEXT_LEVEL_ON_TIME: Readonly<Record<Level, OnTimeGap | null>> = {
  low: { nextLevel: "medium", minPercent: MEDIUM_LEVEL_MIN_ON_TIME_PCT },
  medium: { nextLevel: "high", minPercent: HIGH_LEVEL_MIN_ON_TIME_PCT },
  high: null,
};

export function summarizeEvidence(claims: Pick<CertificateClaims, "scope" | "metrics">): CertificateEvidence {
  const authorized = (key: keyof Metrics) => claims.scope.includes(key) && claims.metrics[key] !== undefined;
  const level = authorized("level") ? claims.metrics.level! : null;
  const payments = authorized("onTimePayments") ? claims.metrics.onTimePayments! : null;
  const onTime = payments ? { onTime: payments.onTime, total: payments.total, percent: progressPct(payments.onTime, payments.total) } : null;

  const next = level ? NEXT_LEVEL_ON_TIME[level] : null;
  const onTimeGap = next && payments && !meetsOnTimePct(payments.onTime, payments.total, next.minPercent) ? next : null;

  const contextKeys = [...new Set(claims.scope)].filter((key) => key !== "level" && key !== "onTimePayments" && authorized(key));
  return { level, onTime, onTimeGap, contextKeys };
}
