import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowUpRight, ChevronRight, CircleDollarSign, Fingerprint, ShieldCheck, Wallet } from "lucide-react";
import { MariaScreen, SurfaceCard, ErrorNotice } from "@/components/demo-ui";
import { getPersonMetrics, getRentOverview, getReserveOverview } from "@/lib/simulation-service";
import { formatCOP, formatUSD } from "@/lib/format";

export const dynamic = "force-dynamic";

const LEVEL_LABELS = { high: "Alto", medium: "Medio", low: "Bajo" } as const;

export default async function HuellaPage() {
  const [metrics, reserve, rent] = await Promise.all([
    getPersonMetrics("maria"),
    getReserveOverview("maria"),
    getRentOverview("maria"),
  ]);

  if ("error" in metrics) {
    return <MariaScreen title="Mi Huella" backHref="/maria"><ErrorNotice>No se pudo cargar tu Huella: {metrics.error.message}</ErrorNotice></MariaScreen>;
  }

  const reserveDetail = "error" in reserve ? "Consulta tu reserva" : !reserve.reserve || reserve.reserve.status === "released"
    ? `Meta sugerida: ${formatUSD(reserve.plan.targetUSD)}`
    : reserve.reserve.status === "locked" ? "Bloqueada a favor de la afianzadora" : `Llevas ${formatUSD(reserve.reserve.savedUSD)} de ${formatUSD(reserve.reserve.targetUSD)}`;
  const rentDetail = "error" in rent ? "Consulta tu arriendo" : rent.payable ? `Próxima cuota: ${formatCOP(rent.amountCOP)}` : "Estás al día";

  return (
    <MariaScreen title="Mi Huella" backHref="/maria">
      <SurfaceCard dark className="relative overflow-hidden">
        <div className="flex items-start justify-between gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#b9f5d0] text-[#10221a]"><Fingerprint size={28} strokeWidth={1.7} /></div>
          <span className="rounded-full border border-[#486554] bg-[#293e32] px-3 py-1 text-xs font-medium text-[#b9f5d0]">Nivel {LEVEL_LABELS[metrics.level]}</span>
        </div>
        <h2 className="mt-5 text-2xl font-semibold tracking-tight">Tu historia cuenta</h2>
        <p className="mt-2 max-w-[33ch] text-sm leading-6 text-[#aeb8b1]">Tus ingresos y pagos simulados pueden ayudarte a arrendar sin codeudor.</p>
        <div className="mt-5 flex items-center gap-2 border-t border-[#343b37] pt-4 text-sm text-[#d5e1d8]"><ShieldCheck size={17} className="text-[#b9f5d0]" /> Tú decides qué datos compartir</div>
      </SurfaceCard>

      <section aria-labelledby="huella-actions">
        <h2 id="huella-actions" className="mb-3 text-lg font-semibold">Explora tu Huella</h2>
        <div className="overflow-hidden rounded-[22px] border border-[#343b37] bg-[#202624]">
          <HubRow href="/maria/nivel" icon={<Fingerprint size={21} />} title="Mi nivel" detail={`${LEVEL_LABELS[metrics.level]} · basado en tu historial`} />
          <HubRow href="/maria/compartir" icon={<ArrowUpRight size={21} />} title="Compartir" detail="Elige qué verá la afianzadora" />
          <HubRow href="/maria/reserva" icon={<Wallet size={21} />} title="Reserva" detail={reserveDetail} />
          <HubRow href="/maria/arriendo" icon={<CircleDollarSign size={21} />} title="Pagar arriendo" detail={rentDetail} />
        </div>
      </section>
    </MariaScreen>
  );
}

function HubRow({ href, icon, title, detail }: { href: string; icon: ReactNode; title: string; detail: string }) {
  return <Link href={href} className="flex min-h-[84px] items-center gap-3 border-b border-[#343b37] px-4 py-3 last:border-b-0 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#b9f5d0]">
    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#303a35] text-[#b9f5d0]">{icon}</span>
    <span className="min-w-0 flex-1"><span className="block font-medium">{title}</span><span className="mt-1 block text-xs leading-4 text-[#aeb8b1]">{detail}</span></span>
    <ChevronRight size={20} className="shrink-0 text-[#b9f5d0]" />
  </Link>;
}
