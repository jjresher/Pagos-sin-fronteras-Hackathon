import Link from "next/link";
import { ActionButton, DemoFooter, SurfaceCard } from "@/components/demo-ui";
import { getPersonMetrics } from "@/lib/simulation-service";

const formatCOP = (value: number) => `$${new Intl.NumberFormat("es-CO").format(value)}`;

const LEVEL_LABELS: Record<string, string> = { high: "Alto", medium: "Medio", low: "Bajo" };
const LEVEL_COLORS: Record<string, string> = { high: "#8ef4c5", medium: "#f5d76e", low: "#f57a6e" };

// Rendered per request: simulated payments change the metrics during the demo.
export const dynamic = "force-dynamic";

export default async function MariaPage() {
  const result = await getPersonMetrics("maria");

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
          <SurfaceCard dark><h3 className="text-lg font-semibold">Reserva</h3><p className="mb-4 mt-1 text-sm text-[#b8c2bc]">Prepara una contragarantía a favor de la afianzadora.</p><ActionButton testId="maria-reserve" dark disabled>Crear reserva próximamente</ActionButton></SurfaceCard>
          <SurfaceCard dark><h3 className="text-lg font-semibold">Pagar arriendo</h3><p className="mb-4 mt-1 text-sm text-[#b8c2bc]">Confirma cada pago simulado antes de realizarlo.</p><ActionButton testId="maria-rent" dark disabled>Pagar próximamente</ActionButton></SurfaceCard>
        </section>
        <DemoFooter dark />
      </div>
    </main>
  );
}
