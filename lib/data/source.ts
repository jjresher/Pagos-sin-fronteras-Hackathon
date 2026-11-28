import { balances, people, transactions } from "./seed";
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
