import { Fingerprint, ShieldCheck } from "lucide-react";
import { ErrorNotice, MariaScreen, SummaryRow, SurfaceCard } from "@/components/demo-ui";
import { getPersonMetrics } from "@/lib/simulation-service";
import { formatCOP } from "@/lib/format";

export const dynamic = "force-dynamic";

const LEVEL_LABELS = { high: "Alto", medium: "Medio", low: "Bajo" } as const;

export default async function LevelPage() {
  const metrics = await getPersonMetrics("maria");
  if ("error" in metrics) return <MariaScreen title="Mi nivel"><ErrorNotice>No se pudo cargar tu nivel: {metrics.error.message}</ErrorNotice></MariaScreen>;

  return <MariaScreen title="Mi nivel">
    <SurfaceCard dark>
      <div className="flex items-center gap-4">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#b9f5d0] text-[#10221a]"><Fingerprint size={31} strokeWidth={1.7} /></div>
        <div><p className="text-sm text-[#aeb8b1]">Tu nivel actual</p><p data-testid="display-level" className="text-3xl font-semibold tracking-tight text-[#b9f5d0]">{LEVEL_LABELS[metrics.level]}</p></div>
      </div>
      <p className="mt-5 text-sm leading-6 text-[#d5e1d8]">Se calcula con tu historial simulado de ingresos y pagos a tiempo.</p>
    </SurfaceCard>
    <section aria-labelledby="level-detail">
      <h2 id="level-detail" className="mb-3 text-lg font-semibold">Lo que cuenta en tu historial</h2>
      <SurfaceCard dark>
        <div className="mb-4 flex items-center gap-2 text-sm text-[#b9f5d0]"><ShieldCheck size={18} /> Datos calculados por la demo</div>
        <dl>
          <SummaryRow label="Ingreso mensual verificado" value={`${formatCOP(metrics.monthlyIncomeRangeCOP[0])} – ${formatCOP(metrics.monthlyIncomeRangeCOP[1])}`} />
          <SummaryRow label="Meses de historial" value={metrics.historyMonths} />
          <SummaryRow label="Pagos a tiempo" value={`${metrics.onTimePayments.onTime} de ${metrics.onTimePayments.total}`} />
        </dl>
      </SurfaceCard>
    </section>
  </MariaScreen>;
}
