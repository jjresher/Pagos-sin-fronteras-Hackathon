import type { Metrics, Transaction } from "./types";
import { determineLevel, INCOME_RANGE_STEP_COP, USD_COP } from "./rules";

function monthIndex(date: string): number {
  const [year, month] = date.slice(0, 7).split("-").map(Number);
  return year * 12 + month - 1;
}

function monthKey(index: number): string {
  return `${Math.floor(index / 12)}-${String(index % 12 + 1).padStart(2, "0")}`;
}

function inCOP(transaction: Transaction): number {
  return transaction.amount * (transaction.currency === "USD" ? USD_COP : 1);
}

function percentile(sorted: number[], fraction: number): number {
  if (sorted.length === 0) return 0;
  const position = (sorted.length - 1) * fraction;
  const lower = Math.floor(position);
  const weight = position - lower;
  return sorted[lower] + (sorted[Math.min(lower + 1, sorted.length - 1)] - sorted[lower]) * weight;
}

function averageMonthlyMinimumBalance(transactions: Transaction[], firstMonth: number, asOf: string): number {
  const dailyChanges = new Map<string, number>();
  for (const transaction of transactions) {
    const day = transaction.date.slice(0, 10);
    dailyChanges.set(day, (dailyChanges.get(day) ?? 0) + inCOP(transaction) * (transaction.direction === "in" ? 1 : -1));
  }
  let balance = 0;
  const minima = new Map<string, number>();
  const first = new Date(`${monthKey(firstMonth)}-01T00:00:00.000Z`);
  const last = new Date(`${asOf.slice(0, 10)}T00:00:00.000Z`);
  for (let day = first; day <= last; day = new Date(day.getTime() + 86400000)) {
    const key = day.toISOString().slice(0, 10);
    balance += dailyChanges.get(key) ?? 0;
    const month = key.slice(0, 7);
    minima.set(month, Math.min(minima.get(month) ?? Infinity, balance));
  }
  return minima.size ? Math.round([...minima.values()].reduce((sum, value) => sum + value, 0) / minima.size) : 0;
}

export function calculateMetrics(allTransactions: readonly Transaction[], asOf: string): Metrics {
  const transactions = allTransactions.filter((transaction) => transaction.date.slice(0, 10) <= asOf.slice(0, 10));
  if (transactions.length === 0) throw new Error("Cannot calculate metrics without history");

  const currentMonth = monthIndex(asOf);
  const firstMonth = Math.min(...transactions.map((transaction) => monthIndex(transaction.date)));
  const historyMonths = currentMonth - firstMonth + 1;
  const income = transactions.filter((transaction) => transaction.direction === "in" && transaction.category === "income");
  const monthsWithIncome = new Set(income.map((transaction) => transaction.date.slice(0, 7))).size;
  const rangeStart = Math.max(firstMonth, currentMonth - 11);
  const monthlyIncome = Array.from({ length: currentMonth - rangeStart + 1 }, (_, offset) => {
    const month = monthKey(rangeStart + offset);
    return income.filter((transaction) => transaction.date.startsWith(month)).reduce((sum, transaction) => sum + inCOP(transaction), 0);
  }).sort((left, right) => left - right);
  const monthlyIncomeRangeCOP: [number, number] = [
    Math.floor(percentile(monthlyIncome, 0.25) / INCOME_RANGE_STEP_COP) * INCOME_RANGE_STEP_COP,
    Math.ceil(percentile(monthlyIncome, 0.75) / INCOME_RANGE_STEP_COP) * INCOME_RANGE_STEP_COP,
  ];

  const due = transactions.filter((transaction) => transaction.dueDate);
  const onTimePayments = { total: due.length, onTime: due.filter((transaction) => transaction.date.slice(0, 10) <= transaction.dueDate!).length };
  const recentIncome = income.filter((transaction) => monthIndex(transaction.date) >= rangeStart);
  const byClient = new Map<string, number>();
  for (const transaction of recentIncome) byClient.set(transaction.counterparty, (byClient.get(transaction.counterparty) ?? 0) + inCOP(transaction));
  const [topClient = "", topAmount = 0] = [...byClient].sort((left, right) => right[1] - left[1])[0] ?? [];
  const recentTotal = [...byClient.values()].reduce((sum, amount) => sum + amount, 0);
  const topClientSharePct = recentTotal ? Math.round(topAmount / recentTotal * 100) : 0;
  const topClientPayments = income.filter((transaction) => transaction.counterparty === topClient);
  const topClientTenureMonths = topClientPayments.length
    ? Math.max(...topClientPayments.map((transaction) => monthIndex(transaction.date))) - Math.min(...topClientPayments.map((transaction) => monthIndex(transaction.date))) + 1
    : 0;

  return {
    monthlyIncomeRangeCOP,
    monthsWithIncome,
    historyMonths,
    onTimePayments,
    minMonthlyBalanceAvgCOP: averageMonthlyMinimumBalance(transactions, firstMonth, asOf),
    topClientSharePct,
    topClientTenureMonths,
    level: determineLevel(monthsWithIncome, onTimePayments.onTime, onTimePayments.total, topClientSharePct),
  };
}

/** Monthly income a rent requires under the country rule (for example, 2× the rent in CO). */
export function requiredIncomeCOP(rentCOP: number, multiple: number): number {
  return rentCOP * multiple;
}

/** Uses the lower bound of the range on purpose: the conservative reading an insurer expects. */
export function incomeVsRent(metrics: Pick<Metrics, "monthlyIncomeRangeCOP">, rentCOP: number, multiple: number): boolean {
  return metrics.monthlyIncomeRangeCOP[0] >= requiredIncomeCOP(rentCOP, multiple);
}
