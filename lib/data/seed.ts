import type { Person, Transaction } from "../types";
import { USD_COP } from "../rules";

export const people: readonly Person[] = [
  { id: "maria", name: "María", country: "CO", city: "Medellín" },
  { id: "simon", name: "Simón", country: "CO", city: "Bogotá" },
];

const months = Array.from({ length: 18 }, (_, index) => new Date(Date.UTC(2025, 5 + index, 1)).toISOString().slice(0, 7));
const mariaUSD = [2000, 2050, 2200, 2300, 2400, 2500, 2000, 2000, 2050, 2100, 2200, 2300, 2400, 2500, 2550, 2550, 2600, 2600];
const simonUSD = [1300, 1250, 1400, 1200, 1500, 1350, 1300, 1450, 1250, 1600, 1400, 1300, 1550, 1450, 1500, 1350, 1600, 1500];
// Simón pays 6 of his 36 bills after the due date: 4 rents and 2 utilities.
const simonLateRent = new Set([2, 5, 9, 13]);
const simonLateUtilities = new Set([7, 15]);
const generated: Transaction[] = [];

function income(personId: string, month: string, client: string, amount: number, channel: Transaction["channel"]): void {
  if (amount <= 0) return;
  generated.push({ id: `${personId}-${month}-${client.toLowerCase().replaceAll(" ", "-")}`, personId, date: `${month}-01`, direction: "in", amount, currency: "USD", channel, counterparty: client, category: "income" });
}

function monthData(personId: string, month: string, index: number, amountUSD: number, rentCOP: number, late: { rent: boolean; utilities: boolean }): void {
  if (personId === "maria") {
    income(personId, month, "Cliente A", amountUSD * 0.5, "ACH");
    if (index < 3) income(personId, month, "Cliente C", amountUSD * 0.5, "PAYMENT_LINK");
    else if (index % 3 === 0) {
      income(personId, month, "Cliente B", amountUSD * 0.35, "ACH");
      income(personId, month, "Cliente C", amountUSD * 0.15, "PAYMENT_LINK");
    } else income(personId, month, "Cliente B", amountUSD * 0.5, "ACH");
  } else {
    income(personId, month, "Cliente principal", amountUSD * 0.6, "ACH");
    income(personId, month, "Cliente secundario", amountUSD * 0.4, "PAYMENT_LINK");
  }

  if (amountUSD > 0) {
    const converted = amountUSD / 2;
    generated.push({ id: `${personId}-${month}-conversion-out`, personId, date: `${month}-02`, direction: "out", amount: converted, currency: "USD", channel: "CONVERSION", counterparty: "Cambio Belo", category: "transfer" });
    generated.push({ id: `${personId}-${month}-conversion-in`, personId, date: `${month}-02`, direction: "in", amount: converted * USD_COP, currency: "COP", channel: "CONVERSION", counterparty: "Cambio Belo", category: "transfer" });
  }

  generated.push({ id: `${personId}-${month}-rent`, personId, date: `${month}-${late.rent ? "09" : "05"}`, direction: "out", amount: rentCOP, currency: "COP", channel: "BRE_B", counterparty: "Inmobiliaria", category: "rent", dueDate: `${month}-05` });
  generated.push({ id: `${personId}-${month}-utilities`, personId, date: `${month}-${late.utilities ? "19" : "15"}`, direction: "out", amount: 250000, currency: "COP", channel: "BRE_B", counterparty: "Servicios", category: "utilities", dueDate: `${month}-15` });

  if (personId === "maria") for (const day of [7, 14, 21, 28]) {
    generated.push({ id: `${personId}-${month}-save-${day}`, personId, date: `${month}-${day}`, direction: "out", amount: 25, currency: "USD", channel: "AUTO_BUY", counterparty: "Reserva propia", category: "savings" });
  }
}

months.forEach((month, index) => {
  monthData("maria", month, index, mariaUSD[index], 2000000, { rent: false, utilities: false });
  monthData("simon", month, index, simonUSD[index], 2000000, { rent: simonLateRent.has(index), utilities: simonLateUtilities.has(index) });
});

export const transactions: readonly Transaction[] = generated;
export const balances: Readonly<Record<string, Readonly<Record<"USD" | "COP", number>>>> = {
  maria: { USD: 500, COP: 2000000 },
  // Below Simón's reserve target (3 rents = US$1.500), so he can start it but not complete it.
  simon: { USD: 300, COP: 500000 },
};
