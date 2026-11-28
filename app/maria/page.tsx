import Link from "next/link";
import { Bell, ChevronRight, CircleHelp, CreditCard, Home, Landmark, Plus, QrCode, Repeat2, ScanLine, Sparkles, Wallet } from "lucide-react";
import { DemoFooter } from "@/components/demo-ui";
import { getBalances } from "@/lib/data/source";
import { formatCOP, formatDate, formatUSD } from "@/lib/format";
import { getPersonMetrics, getRentOverview, getReserveOverview } from "@/lib/simulation-service";
import type { ApiError, RentOverview, ReserveOverview } from "@/lib/types";
import { BalanceVisibility } from "./BalanceVisibility";

const LEVEL_LABELS: Record<string, string> = { high: "Alto", medium: "Medio", low: "Bajo" };
export const dynamic = "force-dynamic";

function reserveSummary(overview: ReserveOverview | ApiError) {
  if ("error" in overview) return { rent: null, text: overview.error.message, action: "Ver reserva" };
  const { reserve, plan } = overview;
  if (!reserve || reserve.status === "released") return { rent: formatCOP(plan.rentCOP), text: `Meta: ${formatUSD(plan.targetUSD)}.`, action: "Armar mi reserva" };
  const rent = formatCOP(reserve.rentCOP);
  if (reserve.status === "locked") return { rent, text: `${formatUSD(reserve.savedUSD)} bloqueados a favor de la afianzadora.`, action: "Ver reserva" };
  return { rent, text: `Llevas ${formatUSD(reserve.savedUSD)} de ${formatUSD(reserve.targetUSD)}.`, action: "Continuar reserva" };
}

function rentSummary(overview: RentOverview | ApiError) {
  if ("error" in overview) return { text: overview.error.message, action: "Ver arriendo" };
  if (!overview.payable) return { text: `Estás al día. La próxima cuota vence el ${formatDate(overview.dueDate)}.`, action: "Ver arriendo" };
  return { text: `${formatCOP(overview.amountCOP)} por Bre-B, vence el ${formatDate(overview.dueDate)}.`, action: "Pagar arriendo" };
}

const shellCard = "rounded-[22px] border border-[#343b37] bg-[#202624]";

export default async function MariaPage() {
  const [metrics, reserveOverview, rentOverview] = await Promise.all([
    getPersonMetrics("maria"), getReserveOverview("maria"), getRentOverview("maria"),
  ]);
  const balance = getBalances("maria");
  if ("error" in metrics) return <main className="mx-auto min-h-screen max-w-[480px] bg-[#101312] px-6 py-10 text-white"><p role="alert">No se pudieron cargar tus datos: {metrics.error.message}</p><DemoFooter dark /></main>;
  const reserve = reserveSummary(reserveOverview);
  const rent = rentSummary(rentOverview);
  const level = LEVEL_LABELS[metrics.level] ?? metrics.level;

  return <main className="min-h-screen bg-[#e8ece9] text-[#f4f7f4] min-[481px]:py-5">
    <div className="relative mx-auto min-h-screen w-full max-w-[480px] overflow-hidden bg-[#101312] pb-28 shadow-[0_0_0_1px_#202624] min-[481px]:rounded-[28px]">
      <h1 className="sr-only">Fianza Belo</h1>
      <div className="space-y-7 px-5 pt-9">
        <header className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3"><span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-[#31473d] text-sm font-semibold text-[#d8ffe7]" aria-label="Avatar de María">MD</span><div className="min-w-0"><p className="text-xs text-[#aeb8b1]">Hola, María</p><p className="truncate text-lg font-medium text-[#b9f5d0]">$mariadisena</p></div></div>
          <div className="flex gap-1"><button type="button" disabled aria-label="Ayuda, simulado" className="flex size-11 items-center justify-center rounded-full bg-[#202624] text-[#8a948e]"><CircleHelp size={21} /></button><button type="button" disabled aria-label="Notificaciones, simulado" className="flex size-11 items-center justify-center rounded-full bg-[#202624] text-[#8a948e]"><Bell size={21} /></button></div>
        </header>

        <section aria-label="Saldo simulado" className={`${shellCard} p-5`}><div className="mb-6 flex items-center justify-between text-sm text-[#aeb8b1]"><span>Saldo disponible · simulado</span><span>USD</span></div><BalanceVisibility amount={formatUSD(balance?.USD ?? 0)} /><p className="mt-6 text-xs text-[#aeb8b1]">Tu plata en dólares, en un solo lugar.</p></section>

        <section className="rounded-[24px] border border-[#3b5145] bg-[#222c27] p-5"><div className="flex items-start gap-4"><span className="flex size-13 shrink-0 items-center justify-center rounded-2xl bg-[#365f49] text-[#b9f5d0]"><Sparkles size={28} aria-hidden="true" /></span><div className="min-w-0"><p className="text-sm font-medium text-[#b9f5d0]">Huella · nivel {level}</p><h2 className="mt-2 text-[21px] font-semibold leading-[1.18]">Arrienda sin codeudor: tu historial en Belo ya puede ser tu fiador</h2></div></div><Link href="/maria/huella" data-testid="view-huella" className="mt-6 flex min-h-12 items-center justify-center gap-2 rounded-full bg-[#b9f5d0] px-5 text-base font-semibold text-[#102018] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">Ver mi Huella <ChevronRight size={19} aria-hidden="true" /></Link></section>

        <section aria-label="Descubre lo que puedes hacer" className="-mx-5 overflow-x-auto px-5 [scrollbar-width:none]"><div className="flex w-max gap-3 pr-5"><div className={`flex w-[280px] items-center gap-3 p-4 ${shellCard}`}><span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-[#33483c] text-[#b9f5d0]"><ScanLine size={23} /></span><div><p className="font-medium">Tu historia cuenta</p><p className="text-sm text-[#aeb8b1]">Comparte solo lo que eliges.</p></div></div><div className={`flex w-[280px] items-center gap-3 p-4 ${shellCard}`}><span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-[#33483c] text-[#b9f5d0]"><Wallet size={23} /></span><div><p className="font-medium">Reserva a tu ritmo</p><p className="text-sm text-[#aeb8b1]">En tu saldo y a tu nombre.</p></div></div></div></section>

        <section aria-labelledby="shortcuts-title"><h2 id="shortcuts-title" className="mb-4 text-xl font-semibold">Accesos rápidos</h2><div className="grid grid-cols-4 gap-2 text-center"><Link href="/maria/huella" data-testid="shortcut-huella" className="flex flex-col items-center gap-2 text-sm focus-visible:outline-2 focus-visible:outline-[#b9f5d0]"><span className="flex size-16 items-center justify-center rounded-[18px] border border-[#506e5c] bg-[#294337] text-[#b9f5d0]"><Sparkles size={27} /></span>Huella</Link>{[[QrCode, "Pix"], [Repeat2, "Cambiar"], [Landmark, "LATAM"]].map(([Icon, label]) => <div key={label as string} className="flex flex-col items-center gap-2 text-sm text-[#aeb8b1]"><span className="flex size-16 items-center justify-center rounded-[18px] border border-[#343b37] bg-[#202624]"><Icon size={26} /></span>{label as string}<span className="text-[10px]">Simulado</span></div>)}</div></section>

        <section aria-labelledby="next-steps-title" className="space-y-3"><h2 id="next-steps-title" className="text-xl font-semibold">Mi Huella, paso a paso</h2><p data-testid="display-level" className="sr-only">{level}</p>
          <div className={`${shellCard} p-4`}><h3 className="font-medium">Compartir</h3><p className="mt-1 text-sm text-[#aeb8b1]">Autoriza tus métricas antes de generar un código.</p><Link href="/maria/compartir" data-testid="maria-share" className="mt-3 inline-flex min-h-11 items-center font-semibold text-[#b9f5d0]">Compartir mis métricas <ChevronRight size={17} /></Link></div>
          <div className={`${shellCard} p-4`}><h3 className="font-medium">Reserva</h3><p className="mt-1 text-sm text-[#aeb8b1]">Contragarantía a favor de la afianzadora: tu reserva sigue en tu saldo y conserva su rendimiento.</p>{reserve.rent && <p data-testid="home-reserve-rent" className="mt-2 text-sm">Canon del nuevo arriendo: <strong>{reserve.rent}</strong></p>}<p data-testid="home-reserve-status" className="mt-1 text-sm text-[#aeb8b1]">{reserve.text}</p><Link href="/maria/reserva" data-testid="maria-reserve" className="mt-3 inline-flex min-h-11 items-center font-semibold text-[#b9f5d0]">{reserve.action} <ChevronRight size={17} /></Link></div>
          <div className={`${shellCard} p-4`}><h3 className="font-medium">Pagar arriendo</h3><p className="mt-1 text-sm text-[#aeb8b1]">Confirmas cada pago antes de enviarlo.</p><p data-testid="home-rent-status" className="mt-1 text-sm text-[#aeb8b1]">{rent.text}</p><Link href="/maria/arriendo" data-testid="maria-rent" className="mt-3 inline-flex min-h-11 items-center font-semibold text-[#b9f5d0]">{rent.action} <ChevronRight size={17} /></Link></div>
        </section>
        <div className="pb-6"><DemoFooter dark /></div>
      </div>
      <nav aria-label="Navegación inferior" className="fixed bottom-0 left-1/2 z-20 grid h-[82px] w-full max-w-[480px] -translate-x-1/2 grid-cols-5 items-center border-t border-[#343b37] bg-[#202624] px-2 pb-[env(safe-area-inset-bottom)] text-[11px]"><Link href="/maria" aria-current="page" className="flex flex-col items-center gap-1 text-[#b9f5d0]"><Home size={22} />Inicio</Link><span aria-disabled="true" className="flex flex-col items-center gap-1 text-[#7f8983]"><Wallet size={22} />Mi plata</span><span aria-disabled="true" aria-label="QR, simulado" className="mx-auto -mt-5 flex size-15 items-center justify-center rounded-full border-4 border-[#202624] bg-[#345341] text-[#b9f5d0]"><QrCode size={25} /></span><span aria-disabled="true" className="flex flex-col items-center gap-1 text-[#7f8983]"><CreditCard size={22} />Tarjetas</span><span aria-disabled="true" className="flex flex-col items-center gap-1 text-[#7f8983]"><Plus size={22} />Más</span></nav>
    </div>
  </main>;
}
