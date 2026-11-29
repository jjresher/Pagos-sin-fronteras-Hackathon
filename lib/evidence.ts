// Insurer-side summary of an open certificate. It reads only the signed, in-scope claims:
// never the person's history, balances or reserve.
import { HIGH_LEVEL_MIN_ON_TIME_RATE, MEDIUM_LEVEL_MIN_ON_TIME_RATE, onTimeRate } from "./rules";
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

export function summarizeEvidence(claims: Pick<CertificateClaims, "scope" | "metrics">): CertificateEvidence {
  const authorized = (key: keyof Metrics) => claims.scope.includes(key) && claims.metrics[key] !== undefined;
  const level = authorized("level") ? claims.metrics.level! : null;
  const payments = authorized("onTimePayments") ? claims.metrics.onTimePayments! : null;
  const rate = payments ? onTimeRate(payments.onTime, payments.total) : null;
  const onTime = payments && rate !== null ? { onTime: payments.onTime, total: payments.total, percent: Math.floor(rate * 100) } : null;

  const next = level ? NEXT_LEVEL_ON_TIME[level] : null;
  const onTimeGap = next && rate !== null && rate < next.minRate ? { nextLevel: next.nextLevel, minPercent: Math.round(next.minRate * 100) } : null;

  const contextKeys = [...new Set(claims.scope)].filter((key) => key !== "level" && key !== "onTimePayments" && authorized(key));
  return { level, onTime, onTimeGap, contextKeys };
}
