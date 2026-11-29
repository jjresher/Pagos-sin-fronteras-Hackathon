import { DemoFooter } from "@/components/demo-ui";
import { isDemoMode } from "@/lib/service";
import DemoResetButton from "./DemoResetButton";
import InsurerWorkspace from "./InsurerWorkspace";

// Read DEMO_MODE per request, like the reset route does, not once at build time.
export const dynamic = "force-dynamic";

export default function AfianzadoraPage() {
  return (
    <main className="min-h-screen bg-[#f1f3ef] px-6 py-10 text-[#162a23]">
      <div className="mx-auto flex max-w-6xl flex-col xl:max-w-7xl gap-10">
        <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[#ccd8d0] pb-6"><div><p className="text-sm font-semibold text-[#286b4d]">Portal de afianzadora</p><h1 className="mt-2 text-3xl font-semibold tracking-tight">Verifica con Fianza Belo</h1></div><span className="rounded-full bg-[#e2eee5] px-3 py-1.5 text-sm">Datos simulados</span></header>
        <InsurerWorkspace />
        <DemoFooter>{isDemoMode() && <DemoResetButton />}</DemoFooter>
      </div>
    </main>
  );
}
