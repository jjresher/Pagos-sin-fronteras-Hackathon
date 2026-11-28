import { ActionButton, DemoFooter, SurfaceCard } from "@/components/demo-ui";
import { mockApi } from "@/lib/mocks/api";

const formatCOP = (value: number) => `$${new Intl.NumberFormat("es-CO").format(value)}`;

export default function MariaPage() {
  const metrics = mockApi.getMetrics("maria");
  return (
    <main className="min-h-screen bg-[#141816] px-5 pb-10 pt-8 text-[#f6faf7]">
      <div className="mx-auto flex max-w-[390px] flex-col gap-7">
        <header className="flex items-center justify-between">
          <div><p className="text-sm text-[#b8c2bc]">Hola, María</p><h1 className="text-2xl font-semibold tracking-tight">Fianza Belo</h1></div>
          <span className="rounded-full bg-[#243e32] px-3 py-1.5 text-xs font-medium text-[#8ef4c5]">Demo</span>
        </header>
        <SurfaceCard dark className="flex flex-col gap-5">
          <div><p className="text-sm text-[#b8c2bc]">Mi nivel</p><p className="mt-2 text-4xl font-semibold tracking-tight text-[#8ef4c5]">Alto</p></div>
          <p className="text-sm leading-6 text-[#d5ddd8]">Tu historial simulado muestra ingresos constantes y pagos a tiempo.</p>
          <div className="border-t border-[#3b4740] pt-4"><p className="text-xs text-[#b8c2bc]">Ingreso mensual verificado</p><p className="mt-1 text-lg font-medium tabular-nums">{formatCOP(metrics.monthlyIncomeRangeCOP[0])} – {formatCOP(metrics.monthlyIncomeRangeCOP[1])}</p></div>
        </SurfaceCard>
        <section aria-labelledby="actions-title" className="space-y-3">
          <div><h2 id="actions-title" className="text-xl font-semibold">Tus próximos pasos</h2><p className="mt-1 text-sm text-[#b8c2bc]">Elige qué compartir y cuándo usar tu plata.</p></div>
          <SurfaceCard dark><h3 className="text-lg font-semibold">Compartir</h3><p className="mb-4 mt-1 text-sm text-[#b8c2bc]">Autoriza las métricas que verá la afianzadora.</p><ActionButton testId="maria-share" dark disabled>Compartir próximamente</ActionButton></SurfaceCard>
          <SurfaceCard dark><h3 className="text-lg font-semibold">Reserva</h3><p className="mb-4 mt-1 text-sm text-[#b8c2bc]">Prepara una contragarantía a favor de la afianzadora.</p><ActionButton testId="maria-reserve" dark disabled>Crear reserva próximamente</ActionButton></SurfaceCard>
          <SurfaceCard dark><h3 className="text-lg font-semibold">Pagar arriendo</h3><p className="mb-4 mt-1 text-sm text-[#b8c2bc]">Confirma cada pago simulado antes de realizarlo.</p><ActionButton testId="maria-rent" dark disabled>Pagar próximamente</ActionButton></SurfaceCard>
        </section>
        <DemoFooter dark />
      </div>
    </main>
  );
}
