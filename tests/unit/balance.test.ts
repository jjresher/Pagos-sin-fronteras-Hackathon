import { describe, expect, it } from "vitest";
import { balanceBreakdown, copBalanceAfterPayments, copShortfall } from "../../lib/balance";
import type { Reserve } from "../../lib/types";

describe("simulated COP balance", () => {
  const rent = { direction: "out" as const, amount: 2000000, currency: "COP" as const };

  it("discounts each simulated COP outflow once and ignores other currencies or inflows", () => {
    expect(copBalanceAfterPayments(2000000, [])).toBe(2000000);
    expect(copBalanceAfterPayments(2000000, [rent])).toBe(0);
    expect(copBalanceAfterPayments(2000000, [{ ...rent, currency: "USD" }, { ...rent, direction: "in" }])).toBe(2000000);
    expect(copBalanceAfterPayments(500000, [rent])).toBe(0);
  });

  it("says what is missing to pay: Simón lacks $1.500.000, María nothing", () => {
    expect(copShortfall(500000, 2000000)).toBe(1500000);
    expect(copShortfall(2000000, 2000000)).toBe(0);
    expect(copShortfall(3000000, 2000000)).toBe(0);
  });
});

const reserve = (status: Reserve["status"], savedUSD: number) => ({ status, savedUSD });

describe("balanceBreakdown", () => {
  it("keeps the whole balance available without a reserve", () => {
    expect(balanceBreakdown(500, null)).toEqual({ totalUSD: 500, setAsideUSD: 0, lockedUSD: 0, availableUSD: 500 });
  });

  it("sets aside a partial contribution while the reserve is building", () => {
    expect(balanceBreakdown(500, reserve("building", 120.1))).toEqual({ totalUSD: 500, setAsideUSD: 120.1, lockedUSD: 0, availableUSD: 379.9 });
  });

  it("a complete reserve that is not locked yet is set aside, not locked", () => {
    expect(balanceBreakdown(500, reserve("building", 500))).toEqual({ totalUSD: 500, setAsideUSD: 500, lockedUSD: 0, availableUSD: 0 });
  });

  it("a locked reserve is locked, not set aside: María has US$0 available of US$500", () => {
    expect(balanceBreakdown(500, reserve("locked", 500))).toEqual({ totalUSD: 500, setAsideUSD: 0, lockedUSD: 500, availableUSD: 0 });
  });

  it("a released reserve gives the whole balance back", () => {
    expect(balanceBreakdown(500, reserve("released", 500))).toEqual({ totalUSD: 500, setAsideUSD: 0, lockedUSD: 0, availableUSD: 500 });
  });

  it("adds in cents and never returns a negative available balance", () => {
    expect(balanceBreakdown(0.3, reserve("building", 0.1 + 0.2))).toEqual({ totalUSD: 0.3, setAsideUSD: 0.3, lockedUSD: 0, availableUSD: 0 });
    // A balance below the reserve (not reachable through the API) is capped, not negative.
    expect(balanceBreakdown(300, reserve("locked", 500))).toEqual({ totalUSD: 300, setAsideUSD: 0, lockedUSD: 300, availableUSD: 0 });
    expect(balanceBreakdown(-5, null).availableUSD).toBe(0);
  });
});
