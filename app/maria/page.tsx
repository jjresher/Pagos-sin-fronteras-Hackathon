import Link from "next/link";
import { ActionLink, DemoFooter, SurfaceCard } from "@/components/demo-ui";
import { formatCOP, formatDate, formatUSD } from "@/lib/format";
import { getPersonMetrics, getRentOverview, getReserveOverview } from "@/lib/simulation-service";
import type { ApiError, RentOverview, ReserveOverview } from "@/lib/types";

const LEVEL_LABELS: Record<string, string> = { high: "Alto", medium: "Medio", low: "Bajo" };
const LEVEL_COLORS: Record<string, string> = { high: "#8ef4c5", medium: "#f5d76e", low: "#f57a6e" };

// Rendered per request: simulated payments change the metrics during the demo.
export const dynamic = "force-dynamic";

function reserveSummary(overview: ReserveOverview | ApiError): { rent: string | null; text: string; action: string } {
  if ("error" in overview) return { rent: null, text: overview.error.message, action: "Ver reserva" };
  const { reserve, plan } = overview;
  if (!reserve || reserve.status === "released") return { rent: formatCOP(plan.rentCOP), text: `Meta: ${formatUSD(plan.targetUSD)}.`, action: "Armar mi reserva" };
  const rent = formatCOP(reserve.rentCOP);
  if (reserve.status === "locked") return { rent, text: `${formatUSD(reserve.savedUSD)} bloqueados a favor de la afianzadora.`, action: "Ver reserva" };
  return { rent, text: `Llevas ${formatUSD(reserve.savedUSD)} de ${formatUSD(reserve.targetUSD)}.`, action: "Continuar reserva" };
}

function rentSummary(overview: RentOverview | ApiError): { text: string; action: string } {
  if ("error" in overview) return { text: overview.error.message, action: "Ver arriendo" };
  if (!overview.payable) return { text: `Estás al día. La próxima cuota vence el ${formatDate(overview.dueDate)}.`, action: "Ver arriendo" };
  return { text: `${formatCOP(overview.amountCOP)} por Bre-B, vence el ${formatDate(overview.dueDate)}.`, action: "Pagar arriendo" };
}

export default async function MariaPage() {
  const [result, reserveOverview, rentOverview] = await Promise.all([
    getPersonMetrics("maria"),
    getReserveOverview("maria"),
    getRentOverview("maria"),
  ]);

  if ("error" in result) {
    return (
      <main className="min-h-screen bg-[#141816] px-5 pb-10 pt-8 text-[#f6faf7]">
        <div className="mx-auto flex max-w-[390px] flex-col gap-7">
          <p className="text-[#f57a6e]">No se pudieron cargar las métricas: {result.error.message}</p>
          <DemoFooter dark />
        </div>
      </main>
    );
  }

  const metrics = result;
  const levelLabel = LEVEL_LABELS[metrics.level] ?? metrics.level;
  const levelColor = LEVEL_COLORS[metrics.level] ?? "#8ef4c5";
  const reserve = reserveSummary(reserveOverview);
  const rent = rentSummary(rentOverview);

  return (
    <main className="min-h-screen bg-[#141816] px-5 pb-10 pt-8 text-[#f6faf7]">
      <div className="mx-auto flex max-w-[390px] flex-col gap-7">
        <header className="flex items-center justify-between">
          <div><p className="text-sm text-[#b8c2bc]">Hola, María</p><h1 className="text-2xl font-semibold tracking-tight">Fianza Belo</h1></div>
          <span className="rounded-full bg-[#243e32] px-3 py-1.5 text-xs font-medium text-[#8ef4c5]">Demo</span>
        </header>
        <SurfaceCard dark className="flex flex-col gap-5">
          <div>
            <p className="text-sm text-[#b8c2bc]">Mi nivel</p>
            <p data-testid="display-level" className="mt-2 text-4xl font-semibold tracking-tight" style={{ color: levelColor }}>{levelLabel}</p>
          </div>
          <p className="text-sm leading-6 text-[#d5ddd8]">Tu historial simulado muestra ingresos constantes y pagos a tiempo.</p>
          <div className="border-t border-[#3b4740] pt-4">
            <p className="text-xs text-[#b8c2bc]">Ingreso mensual verificado</p>
            <p className="mt-1 text-lg font-medium tabular-nums">{formatCOP(metrics.monthlyIncomeRangeCOP[0])} – {formatCOP(metrics.monthlyIncomeRangeCOP[1])}</p>
          </div>
        </SurfaceCard>
        <section aria-labelledby="actions-title" className="space-y-3">
          <div><h2 id="actions-title" className="text-xl font-semibold">Tus próximos pasos</h2><p className="mt-1 text-sm text-[#b8c2bc]">Elige qué compartir y cuándo usar tu plata.</p></div>
          <SurfaceCard dark>
            <h3 className="text-lg font-semibold">Compartir</h3>
            <p className="mb-4 mt-1 text-sm text-[#b8c2bc]">Autoriza las métricas que verá la afianzadora.</p>
            <Link href="/maria/compartir" data-testid="maria-share" className="block min-h-11 w-full rounded-xl bg-[#2af5ad] px-5 py-3 text-center text-base font-semibold text-[#10221a] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2af5ad]">Compartir mis métricas</Link>
          </SurfaceCard>
          <SurfaceCard dark>
            <h3 className="text-lg font-semibold">Reserva</h3>
            <p className="mt-1 text-sm text-[#b8c2bc]">Contragarantía a favor de la afianzadora: tu reserva sigue en tu saldo y conserva su rendimiento.</p>
            {reserve.rent && <p data-testid="home-reserve-rent" className="mt-2 text-sm text-[#d5ddd8]">Canon del nuevo arriendo: <strong className="tabular-nums">{reserve.rent}</strong></p>}
            <p data-testid="home-reserve-status" className="mb-4 mt-1 text-sm text-[#d5ddd8]">{reserve.text}</p>
            <ActionLink href="/maria/reserva" testId="maria-reserve" dark>{reserve.action}</ActionLink>
          </SurfaceCard>
          <SurfaceCard dark>
            <h3 className="text-lg font-semibold">Pagar arriendo</h3>
            <p className="mt-1 text-sm text-[#b8c2bc]">Confirmas cada pago antes de enviarlo.</p>
            <p data-testid="home-rent-status" className="mb-4 mt-2 text-sm text-[#d5ddd8]">{rent.text}</p>
            <ActionLink href="/maria/arriendo" testId="maria-rent" dark>{rent.action}</ActionLink>
          </SurfaceCard>
        </section>
        <DemoFooter dark />
      </div>
    </main>
  );
}
