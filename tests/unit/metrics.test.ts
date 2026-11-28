import { describe, expect, it } from "vitest";
import { getTransactions } from "../../lib/data/source";
import { calculateMetrics, incomeVsRent } from "../../lib/metrics";
import { DEMO_AS_OF, determineLevel, INCOME_MULTIPLE, monthlyBondFeeCOP, monthlyBondFeePct, reserveTargetUSD } from "../../lib/rules";
import type { Transaction } from "../../lib/types";

describe("synthetic profiles", () => {
  it.each([
    ["maria", 18, 18, 36, 36, 50, [8000000, 10500000], "high"],
    ["andres", 18, 16, 36, 34, 80, [4000000, 8000000], "medium"],
    ["laura", 4, 4, 8, 8, 100, [5500000, 6500000], "low"],
  ] as const)("calculates %s golden values", (personId, history, income, total, onTime, share, range, level) => {
    const metrics = calculateMetrics(getTransactions(personId), DEMO_AS_OF);
    expect(metrics.historyMonths).toBe(history);
    expect(metrics.monthsWithIncome).toBe(income);
    expect(metrics.onTimePayments).toEqual({ total, onTime });
    expect(metrics.topClientSharePct).toBe(share);
    expect(metrics.monthlyIncomeRangeCOP).toEqual(range);
    expect(metrics.level).toBe(level);
    expect(metrics.minMonthlyBalanceAvgCOP).toBeGreaterThanOrEqual(0);
  });

  it("uses conservative income boundary and documented amounts", () => {
    const metrics = calculateMetrics(getTransactions("maria"), DEMO_AS_OF);
    expect(incomeVsRent(metrics, 2000000, INCOME_MULTIPLE.CO)).toBe(true);
    expect(incomeVsRent(metrics, 5000000, INCOME_MULTIPLE.CO)).toBe(false);
    expect(reserveTargetUSD(2000000, "high")).toBe(500);
    expect(monthlyBondFeeCOP(2000000, "high", true)).toBe(40000);
    expect(monthlyBondFeePct("high", true)).toBe(2);
    expect(monthlyBondFeePct("low", false)).toBe(5);
  });

  it("handles calendar edges, missing income, late dates and zero payments", () => {
    const sample: Transaction[] = [
      { id: "one", personId: "x", date: "2025-12-31", direction: "in", amount: 1000, currency: "USD", channel: "ACH", counterparty: "A", category: "income" },
      { id: "two", personId: "x", date: "2026-01-06", direction: "out", amount: 100, currency: "COP", channel: "BRE_B", counterparty: "Rent", category: "rent", dueDate: "2026-01-05" },
    ];
    const metrics = calculateMetrics(sample, "2026-02-28");
    expect(metrics.historyMonths).toBe(3);
    expect(metrics.monthsWithIncome).toBe(1);
    expect(metrics.onTimePayments).toEqual({ total: 1, onTime: 0 });
    expect(determineLevel(12, 0, 0, 50)).toBe("low");
    expect(() => calculateMetrics([], "2026-02-28")).toThrow();
  });
});
