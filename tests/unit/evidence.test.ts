import { describe, expect, it } from "vitest";
import { calculateMetrics } from "../../lib/metrics";
import { getTransactions } from "../../lib/data/source";
import { pickMetrics } from "../../lib/certificate";
import { explainSignedLevel, summarizeEvidence } from "../../lib/evidence";
import { DEMO_AS_OF, determineLevel, meetsOnTimePct, MEDIUM_LEVEL_MIN_ON_TIME_PCT } from "../../lib/rules";
import type { Metrics } from "../../lib/types";

const DEFAULT_SCOPE: Array<keyof Metrics> = ["level", "monthlyIncomeRangeCOP", "historyMonths", "onTimePayments"];

function claimsFor(personId: string, scope: Array<keyof Metrics>) {
  return { scope, metrics: pickMetrics(calculateMetrics(getTransactions(personId), DEMO_AS_OF), scope) };
}

describe("certificate evidence summary", () => {
  it("shows María's full on-time record without a gap", () => {
    const evidence = summarizeEvidence(claimsFor("maria", DEFAULT_SCOPE));
    expect(evidence.level).toBe("high");
    expect(evidence.onTime).toEqual({ onTime: 36, total: 36, percent: 100 });
    expect(evidence.onTimeGap).toBeNull();
    expect(evidence.contextKeys).toEqual(["monthlyIncomeRangeCOP", "historyMonths"]);
  });

  it("explains Simón's 30 of 36 (83 %) against the 85 % for level medium", () => {
    const evidence = summarizeEvidence(claimsFor("simon", DEFAULT_SCOPE));
    expect(evidence.level).toBe("low");
    expect(evidence.onTime).toEqual({ onTime: 30, total: 36, percent: 83 });
    expect(meetsOnTimePct(30, 36, MEDIUM_LEVEL_MIN_ON_TIME_PCT)).toBe(false);
    expect(evidence.onTimeGap).toEqual({ nextLevel: "medium", minPercent: 85 });
  });

  it("derives nothing from on-time payments that were not authorized", () => {
    const evidence = summarizeEvidence(claimsFor("simon", ["level", "historyMonths"]));
    expect(evidence.level).toBe("low");
    expect(evidence.onTime).toBeNull();
    expect(evidence.onTimeGap).toBeNull();
    expect(evidence.contextKeys).toEqual(["historyMonths"]);
  });

  it("shows the proportion but no level reason when the level was not authorized", () => {
    const evidence = summarizeEvidence(claimsFor("simon", ["onTimePayments"]));
    expect(evidence.level).toBeNull();
    expect(evidence.onTime?.percent).toBe(83);
    expect(evidence.onTimeGap).toBeNull();
    expect(evidence.contextKeys).toEqual([]);
  });

  it("ignores metrics that are present but outside the scope, and rounds down near a threshold", () => {
    const evidence = summarizeEvidence({ scope: ["level"], metrics: { level: "low", onTimePayments: { onTime: 30, total: 36 } } });
    expect(evidence.onTime).toBeNull();
    // 84.6 % must not read as 85 %, the threshold it misses.
    const nearly = summarizeEvidence({ scope: ["level", "onTimePayments"], metrics: { level: "low", onTimePayments: { onTime: 11, total: 13 } } });
    expect(nearly.onTime?.percent).toBe(84);
    expect(nearly.onTimeGap).toEqual({ nextLevel: "medium", minPercent: 85 });
  });

  it("names the high-level threshold for a medium level, and none once the rate reaches it", () => {
    expect(summarizeEvidence({ scope: ["level", "onTimePayments"], metrics: { level: "medium", onTimePayments: { onTime: 32, total: 36 } } }).onTimeGap)
      .toEqual({ nextLevel: "high", minPercent: 95 });
    expect(summarizeEvidence({ scope: ["level", "onTimePayments"], metrics: { level: "medium", onTimePayments: { onTime: 36, total: 36 } } }).onTimeGap).toBeNull();
  });

  it("keeps determineLevel on the named thresholds", () => {
    expect(determineLevel(12, 35, 36, 69)).toBe("high");
    expect(determineLevel(12, 35, 36, 70)).toBe("medium");
    expect(determineLevel(6, 31, 36, 90)).toBe("medium");
    expect(determineLevel(6, 30, 36, 90)).toBe("low");
    expect(determineLevel(5, 36, 36, 10)).toBe("low");
  });
});

describe("signed level explanation", () => {
  it("explains Simón's level with the authorized on-time payments against the medium threshold", () => {
    expect(explainSignedLevel(claimsFor("simon", DEFAULT_SCOPE))).toEqual({
      level: "low",
      comparedLevel: "medium",
      factors: [{ metric: "onTimePayments", onTime: 30, total: 36, percent: 83, minPercent: 85, meets: false }],
      unshared: ["monthsWithIncome"],
    });
  });

  it("compares a high level with its own thresholds, including the main client when shared", () => {
    const explanation = explainSignedLevel(claimsFor("maria", [...DEFAULT_SCOPE, "topClientSharePct", "monthsWithIncome"]));
    expect(explanation?.comparedLevel).toBe("high");
    expect(explanation?.factors).toEqual([
      { metric: "onTimePayments", onTime: 36, total: 36, percent: 100, minPercent: 95, meets: true },
      { metric: "monthsWithIncome", months: 18, minMonths: 12, meets: true },
      { metric: "topClientSharePct", percent: 50, maxPercent: 70, meets: true },
    ]);
    expect(explanation?.unshared).toEqual([]);
  });

  it("is null without an authorized level, and never reads metrics outside the scope", () => {
    expect(explainSignedLevel(claimsFor("simon", ["onTimePayments"]))).toBeNull();
    expect(explainSignedLevel({ scope: ["level"], metrics: { level: "low", onTimePayments: { onTime: 30, total: 36 } } })).toEqual({
      level: "low", comparedLevel: "medium", factors: [], unshared: ["onTimePayments", "monthsWithIncome"],
    });
  });

  it("rounds down in integers and agrees with determineLevel at the threshold", () => {
    const at = (onTime: number, total: number) =>
      explainSignedLevel({ scope: ["level", "onTimePayments"], metrics: { level: "low", onTimePayments: { onTime, total } } })?.factors[0];
    expect(at(57, 100)).toMatchObject({ percent: 57, meets: false });
    expect(at(11, 13)).toMatchObject({ percent: 84, meets: false });
    expect(at(85, 100)).toMatchObject({ percent: 85, meets: true });
    expect(summarizeEvidence({ scope: ["onTimePayments"], metrics: { onTimePayments: { onTime: 57, total: 100 } } }).onTime?.percent).toBe(57);
  });
});
