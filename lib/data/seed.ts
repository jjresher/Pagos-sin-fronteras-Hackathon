import type { Person, Transaction } from "../types";

export const people: readonly Person[] = [
  { id: "maria", name: "María", country: "CO", city: "Medellín" },
  { id: "andres", name: "Andrés", country: "CO", city: "Bogotá" },
  { id: "laura", name: "Laura", country: "CO", city: "Cali" },
];

// Minimal deterministic examples. Issue #5 replaces these with full histories.
export const transactions: readonly Transaction[] = [
  { id: "maria-income-1", personId: "maria", date: "2026-11-01", direction: "in", amount: 2000, currency: "USD", channel: "ACH", counterparty: "Cliente A", category: "income" },
  { id: "maria-rent-1", personId: "maria", date: "2026-11-05", direction: "out", amount: 2000000, currency: "COP", channel: "BRE_B", counterparty: "Inmobiliaria", category: "rent", dueDate: "2026-11-05" },
  { id: "andres-income-1", personId: "andres", date: "2026-11-01", direction: "in", amount: 1000, currency: "USD", channel: "PAYMENT_LINK", counterparty: "Cliente A", category: "income" },
  { id: "laura-income-1", personId: "laura", date: "2026-11-01", direction: "in", amount: 1500, currency: "USD", channel: "ACH", counterparty: "Empleador remoto", category: "income" },
];

export const balances: Readonly<Record<string, Readonly<Record<"USD" | "COP", number>>>> = {
  maria: { USD: 500, COP: 2000000 },
  andres: { USD: 100, COP: 300000 },
  laura: { USD: 50, COP: 100000 },
};
