import type { Person, Transaction } from "../types";
import { USD_COP } from "../rules";

export const people: readonly Person[] = [
  { id: "maria", name: "María", country: "CO", city: "Medellín" },
  { id: "andres", name: "Andrés", country: "CO", city: "Bogotá" },
  { id: "laura", name: "Laura", country: "CO", city: "Cali" },
];

const months = Array.from({ length: 18 }, (_, index) => new Date(Date.UTC(2025, 5 + index, 1)).toISOString().slice(0, 7));
const mariaUSD = [2000, 2050, 2200, 2300, 2400, 2500, 2000, 2000, 2050, 2100, 2200, 2300, 2400, 2500, 2550, 2550, 2600, 2600];
const andresUSD = [1000, 1200, 0, 1600, 1800, 1500, 0, 1000, 1100, 1200, 1400, 1500, 1600, 1900, 1950, 2000, 1000, 2000];
const lauraUSD = [1400, 1500, 1550, 1600];
const generated: Transaction[] = [];

function income(personId: string, month: string, client: string, amount: number, channel: Transaction["channel"]): void {
  if (amount <= 0) return;
  generated.push({ id: `${personId}-${month}-${client.toLowerCase().replaceAll(" ", "-")}`, personId, date: `${month}-01`, direction: "in", amount, currency: "USD", channel, counterparty: client, category: "income" });
}

function monthData(personId: string, month: string, index: number, amountUSD: number, rentCOP: number, late: boolean): void {
  if (personId === "maria") {
    income(personId, month, "Cliente A", amountUSD * 0.5, "ACH");
    if (index < 3) income(personId, month, "Cliente C", amountUSD * 0.5, "PAYMENT_LINK");
    else if (index % 3 === 0) {
      income(personId, month, "Cliente B", amountUSD * 0.35, "ACH");
      income(personId, month, "Cliente C", amountUSD * 0.15, "PAYMENT_LINK");
    } else income(personId, month, "Cliente B", amountUSD * 0.5, "ACH");
  } else if (personId === "andres") {
    income(personId, month, "Cliente principal", amountUSD * 0.8, "ACH");
    income(personId, month, "Cliente secundario", amountUSD * 0.2, "PAYMENT_LINK");
  } else income(personId, month, "Empleador remoto", amountUSD, "ACH");

  if (amountUSD > 0) {
    const converted = amountUSD / 2;
    generated.push({ id: `${personId}-${month}-conversion-out`, personId, date: `${month}-02`, direction: "out", amount: converted, currency: "USD", channel: "CONVERSION", counterparty: "Cambio Belo", category: "transfer" });
    generated.push({ id: `${personId}-${month}-conversion-in`, personId, date: `${month}-02`, direction: "in", amount: converted * USD_COP, currency: "COP", channel: "CONVERSION", counterparty: "Cambio Belo", category: "transfer" });
  }

  generated.push({ id: `${personId}-${month}-rent`, personId, date: `${month}-${late ? "07" : "05"}`, direction: "out", amount: rentCOP, currency: "COP", channel: "BRE_B", counterparty: "Inmobiliaria", category: "rent", dueDate: `${month}-05` });
  generated.push({ id: `${personId}-${month}-utilities`, personId, date: `${month}-15`, direction: "out", amount: 250000, currency: "COP", channel: "BRE_B", counterparty: "Servicios", category: "utilities", dueDate: `${month}-15` });

  if (personId === "maria") for (const day of [7, 14, 21, 28]) {
    generated.push({ id: `${personId}-${month}-save-${day}`, personId, date: `${month}-${day}`, direction: "out", amount: 25, currency: "USD", channel: "AUTO_BUY", counterparty: "Reserva propia", category: "savings" });
  }
}

months.forEach((month, index) => {
  monthData("maria", month, index, mariaUSD[index], 2000000, false);
  monthData("andres", month, index, andresUSD[index], 1500000, index === 6 || index === 12);
  if (index >= 14) monthData("laura", month, index, lauraUSD[index - 14], 1800000, false);
});

export const transactions: readonly Transaction[] = generated;
export const balances: Readonly<Record<string, Readonly<Record<"USD" | "COP", number>>>> = {
  maria: { USD: 500, COP: 2000000 },
  andres: { USD: 100, COP: 300000 },
  laura: { USD: 50, COP: 100000 },
};
