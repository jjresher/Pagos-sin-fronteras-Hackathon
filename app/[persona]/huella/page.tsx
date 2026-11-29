import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowUpRight, ChevronRight, CircleDollarSign, Fingerprint, ShieldCheck, Wallet } from "lucide-react";
import { PersonaScreen, SurfaceCard, ErrorNotice } from "@/components/demo-ui";
import { getPersonMetrics, getRentOverview, getReserveOverview } from "@/lib/simulation-service";
import { formatCOP, formatUSD } from "@/lib/format";
import { personaFrom, personaPath } from "../profiles";

export const dynamic = "force-dynamic";

const LEVEL_LABELS = { high: "Alto", medium: "Medio", low: "Bajo" } as const;

export default async function HuellaPage({ params }: { params: Promise<{ persona: string }> }) {
  const profile = await personaFrom(params);
  const path = (suffix = "") => personaPath(profile, suffix);
  const [metrics, reserve, rent] = await Promise.all([
    getPersonMetrics(profile.personId),
    getReserveOverview(profile.personId),
    getRentOverview(profile.personId),
  ]);

  if ("error" in metrics) {
    return <PersonaScreen title="Mi Huella" backHref={path()}><ErrorNotice>No se pudo cargar tu Huella: {metrics.error.message}</ErrorNotice></PersonaScreen>;
  }

  const reserveDetail = "error" in reserve ? "Consulta tu reserva" : !reserve.reserve || reserve.reserve.status === "released"
    ? `Meta sugerida: ${formatUSD(reserve.plan.targetUSD)}`
    : reserve.reserve.status === "locked" ? "Bloqueada a favor de la afianzadora" : `Llevas ${formatUSD(reserve.reserve.savedUSD)} de ${formatUSD(reserve.reserve.targetUSD)}`;
  const rentDetail = "error" in rent ? "Consulta tu arriendo" : rent.payable ? `Próxima cuota: ${formatCOP(rent.amountCOP)}` : "Estás al día";

  return (
    <PersonaScreen title="Mi Huella" backHref={path()}>
      <SurfaceCard dark className="flex items-center gap-4">
        <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-[#294b3a] text-lg font-semibold text-[#2df5ae]" aria-label={`Avatar de ${profile.name}`}>{profile.initials}</div>
        <div className="min-w-0">
          <h2 className="text-lg font-semibold">{profile.name}</h2>
          <p className="truncate text-sm text-[#2df5ae]">{profile.belotag}</p>
          <p className="mt-1 text-xs text-[#b7b7b7]">Huella · nivel {LEVEL_LABELS[metrics.level]}</p>
        </div>
      </SurfaceCard>

      <Link href={path("/nivel")} className="flex min-h-[96px] items-center gap-4 rounded-[22px] border border-[#3a3a3a] bg-[#252525] p-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2df5ae]">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#303a35] text-[#2df5ae]"><ShieldCheck size={24} /></span>
        <span className="min-w-0 flex-1"><span className="block font-semibold">Tu historia cuenta</span><span className="mt-1 block text-sm leading-5 text-[#b7b7b7]">Tus ingresos y pagos pueden ayudarte a arrendar.</span></span>
        <ChevronRight size={20} className="shrink-0 text-[#2df5ae]" />
      </Link>

      <section aria-labelledby="huella-actions">
        <h2 id="huella-actions" className="mb-3 text-lg font-semibold">Explora tu Huella</h2>
        <div className="overflow-hidden rounded-[22px] border border-[#3a3a3a] bg-[#252525]">
          <HubRow href={path("/nivel")} icon={<Fingerprint size={21} />} title="Mi nivel" detail={`${LEVEL_LABELS[metrics.level]} · basado en tu historial`} />
          <HubRow href={path("/compartir")} icon={<ArrowUpRight size={21} />} title="Compartir" detail="Elige qué verá la afianzadora" />
          <HubRow href={path("/reserva")} icon={<Wallet size={21} />} title="Reserva" detail={reserveDetail} />
          <HubRow href={path("/arriendo")} icon={<CircleDollarSign size={21} />} title="Pagar arriendo" detail={rentDetail} />
        </div>
      </section>
    </PersonaScreen>
  );
}

function HubRow({ href, icon, title, detail }: { href: string; icon: ReactNode; title: string; detail: string }) {
  return <Link href={href} className="flex min-h-[84px] items-center gap-3 border-b border-[#3a3a3a] px-4 py-3 last:border-b-0 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#2df5ae]">
    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#303a35] text-[#2df5ae]">{icon}</span>
    <span className="min-w-0 flex-1"><span className="block font-medium">{title}</span><span className="mt-1 block text-xs leading-4 text-[#b7b7b7]">{detail}</span></span>
    <ChevronRight size={20} className="shrink-0 text-[#2df5ae]" />
  </Link>;
}
