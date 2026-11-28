// Display formats shared by the interfaces: `$2.000.000`, `US$500` and dates in Colombian Spanish.

export function formatCOP(value: number): string {
  return `$${new Intl.NumberFormat("es-CO", { maximumFractionDigits: 0 }).format(value)}`;
}

export function formatUSD(value: number): string {
  return `US$${new Intl.NumberFormat("es-CO", { maximumFractionDigits: 2 }).format(value)}`;
}

/** `2026-12-05` → `5 de diciembre de 2026`, read as a calendar date so no time zone shifts the day. */
export function formatDate(isoDate: string): string {
  const [year, month, day] = isoDate.slice(0, 10).split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day)).toLocaleDateString("es-CO", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}
