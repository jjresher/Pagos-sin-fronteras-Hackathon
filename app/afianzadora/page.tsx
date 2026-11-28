import { ActionButton, DemoFooter, SurfaceCard } from "@/components/demo-ui";

export default function AfianzadoraPage() {
  return (
    <main className="min-h-screen bg-[#f1f3ef] px-6 py-10 text-[#162a23]">
      <div className="mx-auto flex max-w-6xl flex-col gap-10">
        <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[#ccd8d0] pb-6"><div><p className="text-sm font-semibold text-[#286b4d]">Portal de afianzadora</p><h1 className="mt-2 text-3xl font-semibold tracking-tight">Verifica con Fianza Belo</h1></div><span className="rounded-full bg-[#e2eee5] px-3 py-1.5 text-sm">Datos simulados</span></header>
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1.5fr)_minmax(280px,1fr)]">
          <SurfaceCard className="space-y-6"><div><h2 className="text-2xl font-semibold">Solicitud de María</h2><p className="mt-2 max-w-2xl leading-7 text-[#42574c]">Diseñadora freelance en Medellín, sin codeudor. El certificado permitirá revisar solo las métricas que ella autorice.</p></div><div className="space-y-2"><label htmlFor="access-code" className="block text-sm font-semibold">Código de acceso</label><input id="access-code" data-testid="access-code" inputMode="text" autoComplete="off" placeholder="Escribe el código de María" className="min-h-11 w-full rounded-xl border border-[#9fac9f] bg-white px-4 py-3 focus-visible:outline-2 focus-visible:outline-[#236b4b]" /></div><ActionButton testId="open-certificate" disabled>Abrir certificado próximamente</ActionButton></SurfaceCard>
          <aside className="space-y-5"><SurfaceCard><h2 className="text-lg font-semibold">Pregúntale a Belo</h2><p className="mt-2 text-sm leading-6 text-[#42574c]">Cuando abras un certificado válido, podrás preguntar si cubre un canon. No verás movimientos ni pagos por cliente.</p></SurfaceCard><SurfaceCard><h2 className="text-lg font-semibold">Emitir fianza</h2><p className="mt-2 text-sm leading-6 text-[#42574c]">Disponible después de verificar el certificado y la reserva simulada.</p></SurfaceCard></aside>
        </div>
        <DemoFooter />
      </div>
    </main>
  );
}
