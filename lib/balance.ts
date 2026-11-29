import type { BalanceBreakdown, Reserve, Transaction } from "./types";

function toCents(usd: number): number {
  return Math.round(usd * 100);
}

/**
 * Splits the simulated USD balance by the reserve's state. It only describes the demo:
 * nothing moves and the seed balance stays the same.
 * - No reserve, or released: the whole balance is available.
 * - `building`: `savedUSD` is set aside, not locked yet.
 * - `locked`: `savedUSD` is locked as a counter-guarantee in favour of the insurer.
 * Available = total − set aside − locked, never below US$0. Amounts are added in cents.
 */
export function balanceBreakdown(totalUSD: number, reserve: Pick<Reserve, "status" | "savedUSD"> | null): BalanceBreakdown {
  const totalCents = Math.max(0, toCents(totalUSD));
  const reservedCents = reserve && reserve.status !== "released" ? Math.min(totalCents, Math.max(0, toCents(reserve.savedUSD))) : 0;
  const setAsideCents = reserve?.status === "building" ? reservedCents : 0;
  const lockedCents = reserve?.status === "locked" ? reservedCents : 0;
  return {
    totalUSD: totalCents / 100,
    setAsideUSD: setAsideCents / 100,
    lockedUSD: lockedCents / 100,
    availableUSD: (totalCents - setAsideCents - lockedCents) / 100,
  };
}

/** Sum of the simulated COP outflows, in whole pesos. Each recorded payment counts once. */
export function copSpent(payments: ReadonlyArray<Pick<Transaction, "direction" | "amount" | "currency">>): number {
  return payments
    .filter((item) => item.direction === "out" && item.currency === "COP")
    .reduce((total, item) => total + Math.round(item.amount), 0);
}

/**
 * Simulated COP balance after the payments made during the demo: the seed balance minus
 * every simulated COP outflow. Pesos are whole numbers, so everything is added as
 * integers. It never goes below $0. Nothing moves and the seed balance stays the same.
 */
export function copBalanceAfterPayments(seedCOP: number, payments: ReadonlyArray<Pick<Transaction, "direction" | "amount" | "currency">>): number {
  return Math.max(0, Math.round(seedCOP) - copSpent(payments));
}

/** What the COP balance lacks to pay `amountCOP`; 0 when it is enough. */
export function copShortfall(balanceCOP: number, amountCOP: number): number {
  return Math.max(0, Math.round(amountCOP) - Math.round(balanceCOP));
}
