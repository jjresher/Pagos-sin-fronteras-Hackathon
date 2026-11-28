import { balances, people, transactions } from "./seed";
import { getSimulationStore, type SimulationStore } from "../store";
import type { Currency, Person, Transaction } from "../types";

export function getPerson(personId: string): Person | undefined {
  return people.find((person) => person.id === personId);
}

export function getTransactions(personId: string): Transaction[] {
  return transactions.filter((transaction) => transaction.personId === personId);
}

export function getBalances(personId: string): Readonly<Record<Currency, number>> | undefined {
  return balances[personId];
}

/** Seed history plus the simulated payments made during the demo. Metrics read this. */
export async function getHistory(personId: string, simulation: SimulationStore = getSimulationStore()): Promise<Transaction[]> {
  return [...getTransactions(personId), ...(await simulation.listPayments(personId))];
}
