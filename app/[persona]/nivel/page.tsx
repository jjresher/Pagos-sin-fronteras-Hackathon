import { Fingerprint, ShieldCheck } from "lucide-react";
import { ErrorNotice, PersonaScreen, ProgressBar, SummaryRow, SurfaceCard } from "@/components/demo-ui";
import { getPersonMetrics } from "@/lib/simulation-service";
import { formatCOP } from "@/lib/format";
import { explainLevel, HIGH_LEVEL_MIN_ON_TIME_PCT } from "@/lib/rules";
import type { LevelExplanation, Metrics } from "@/lib/types";
import { personaFrom } from "../profiles";

export const dynamic = "force-dynamic";

const LEVEL_LABELS = { high: "Alto", medium: "Medio", low: "Bajo" } as const;

function rentsLabel(months: number): string {
  return months === 1 ? "1 canon" : `${months} cánones`;
}

/** Puts the unmet requirements of the next level into words; every figure comes from `explainLevel`. */
function missingText(explanation: LevelExplanation, metrics: Metrics): string {
  const next = explanation.nextLevel;
  if (!next) return "";
  const parts = next.missing.map((item) => {
    if (item === "onTime") return `al menos el ${next.minOnTimePct} % de pagos a tiempo (tienes ${explanation.onTimePct} %)`;
    if (item === "months") return `${next.minMonthsWithIncome} meses con ingreso (tienes ${metrics.monthsWithIncome})`;
    return `que tu cliente principal aporte menos del ${next.maxTopClientSharePct} % de tu ingreso`;
  });
  return `Para el nivel ${LEVEL_LABELS[next.level].toLowerCase()} ${parts.length > 1 ? "se necesitan" : "se necesita"} ${parts.join(" y ")}.`;
}

export default async function LevelPage({ params }: { params: Promise<{ persona: string }> }) {
  const profile = await personaFrom(params);
  const backHref = `/${profile.personId}/huella`;
  const metrics = await getPersonMetrics(profile.personId);
  if ("error" in metrics) return <PersonaScreen title="Mi nivel" backHref={backHref}><ErrorNotice>No se pudo cargar tu nivel: {metrics.error.message}</ErrorNotice></PersonaScreen>;
  const hasLatePayments = metrics.onTimePayments.onTime < metrics.onTimePayments.total;
  const explanation = explainLevel(metrics);
  const { nextLevel } = explanation;
  const levelLabel = LEVEL_LABELS[metrics.level];
  const onTimeText = `${metrics.onTimePayments.onTime} de ${metrics.onTimePayments.total} pagos a tiempo (${explanation.onTimePct} %)`;

  return <PersonaScreen title="Mi nivel" backHref={backHref}>
    <SurfaceCard dark>
      <div className="flex items-center gap-4">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#2df5ae] text-[#10221a]"><Fingerprint size={31} strokeWidth={1.7} /></div>
        <div><p className="text-sm text-[#b7b7b7]">Tu nivel actual</p><p data-testid="display-level" className="text-3xl font-semibold tracking-tight text-[#2df5ae]">{levelLabel}</p></div>
      </div>
      <p className="mt-5 text-sm leading-6 text-[#d5e1d8]">Se calcula con tu historial simulado de ingresos y pagos a tiempo.</p>
    </SurfaceCard>
    <section aria-labelledby="level-why">
      <h2 id="level-why" className="mb-3 text-lg font-semibold">Por qué tienes este nivel</h2>
      <SurfaceCard dark className="flex flex-col gap-4">
        <p data-testid="level-on-time-pct" className="text-base font-semibold tabular-nums">{onTimeText}</p>
        <ProgressBar testId="level-on-time-bar" pct={explanation.onTimePct} label={onTimeText} markerPct={nextLevel?.minOnTimePct ?? HIGH_LEVEL_MIN_ON_TIME_PCT} />
        <p data-testid="level-explanation" className="text-sm leading-6 text-[#d5e1d8]">
          {nextLevel
            ? <>{missingText(explanation, metrics)} Por eso hoy tu nivel es {levelLabel.toLowerCase()}.</>
            : <>Cumples el {HIGH_LEVEL_MIN_ON_TIME_PCT} % de pagos a tiempo y los demás requisitos del nivel alto.</>}
        </p>
        <p data-testid="level-reserve" className="text-sm leading-6 text-[#d5e1d8]">
          Con nivel {levelLabel.toLowerCase()}, tu reserva es de {rentsLabel(explanation.reserveMonths)}
          {nextLevel ? <>; con nivel {LEVEL_LABELS[nextLevel.level].toLowerCase()} sería de {rentsLabel(nextLevel.reserveMonths)}. No es un rechazo: la afianzadora puede emitir tu fianza cuando completes y bloquees tu reserva.</> : "."}
        </p>
      </SurfaceCard>
    </section>
    <section aria-labelledby="level-detail">
      <h2 id="level-detail" className="mb-3 text-lg font-semibold">Lo que cuenta en tu historial</h2>
      <SurfaceCard dark>
        <div className="mb-4 flex items-center gap-2 text-sm text-[#2df5ae]"><ShieldCheck size={18} /> Datos calculados por la demo</div>
        <dl>
          <SummaryRow label="Ingreso mensual verificado" value={`${formatCOP(metrics.monthlyIncomeRangeCOP[0])} – ${formatCOP(metrics.monthlyIncomeRangeCOP[1])}`} />
          <SummaryRow label="Meses de historial" value={metrics.historyMonths} />
          <SummaryRow label="Pagos a tiempo" value={`${metrics.onTimePayments.onTime} de ${metrics.onTimePayments.total}`} testId="level-on-time" />
        </dl>
        {hasLatePayments && <p data-testid="level-late-note" className="mt-4 text-sm leading-6 text-[#d5e1d8]">Algunos pagos con fecha límite llegaron tarde. Cada arriendo y servicio que pagues a tiempo mejora tu nivel.</p>}
      </SurfaceCard>
    </section>
  </PersonaScreen>;
}
