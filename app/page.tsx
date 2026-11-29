import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { DemoFooter } from "@/components/demo-ui";

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col bg-[#f1f4f1] px-5 py-10 text-[#19221d] sm:px-8">
      <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center py-10">
        <p className="mb-5 w-fit rounded-full border border-[#c7d4ca] px-3 py-1 text-sm font-medium text-[#345844]">
          Hackathon 30X · concepto interactivo
        </p>
        <h1 className="max-w-2xl text-5xl font-semibold leading-[1.05] tracking-[-0.05em] sm:text-7xl">
          Huella
        </h1>
        <p className="mt-5 max-w-xl text-lg leading-7 text-[#47574b] sm:text-xl sm:leading-8">
          Cobras en dólares, pero al arrendar te piden nómina y codeudor.
        </p>
        <nav aria-label="Elegir recorrido" className="mt-10 grid gap-4 sm:grid-cols-2">
          <Link
            href="/maria"
            data-testid="entry-maria"
            className="flex min-h-48 flex-col justify-between rounded-[28px] bg-[#17221c] p-6 text-[#f7fbf8] transition-colors hover:bg-[#263a2e] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#177047]"
          >
            <span className="text-sm text-[#bed3c5]">Experiencia de la persona</span>
            <span className="flex items-end justify-between gap-4 text-2xl font-semibold leading-tight tracking-tight">
              Entrar como María <ArrowUpRight aria-hidden="true" className="shrink-0 text-[#5fe3a0]" />
            </span>
            <span className="text-sm text-[#bed3c5]">Cliente simulada · acceso con un toque</span>
          </Link>
          <Link
            href="/simon"
            data-testid="entry-simon"
            className="flex min-h-48 flex-col justify-between rounded-[28px] bg-[#2a2f2b] p-6 text-[#f7fbf8] transition-colors hover:bg-[#3a423c] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#177047]"
          >
            <span className="text-sm text-[#bed3c5]">Experiencia de la persona · contraste</span>
            <span className="flex items-end justify-between gap-4 text-2xl font-semibold leading-tight tracking-tight">
              Entrar como Simón <ArrowUpRight aria-hidden="true" className="shrink-0 text-[#5fe3a0]" />
            </span>
            <span className="text-sm text-[#bed3c5]">Cliente simulado · pagos tardíos y reserva incompleta</span>
          </Link>
          <Link
            href="/afianzadora"
            data-testid="entry-insurer"
            className="flex min-h-48 flex-col justify-between rounded-[28px] border border-[#c7d4ca] bg-white p-6 transition-colors hover:bg-[#f8faf8] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#177047]"
          >
            <span className="text-sm text-[#5a7061]">Experiencia de verificación</span>
            <span className="flex items-end justify-between gap-4 text-2xl font-semibold leading-tight tracking-tight">
              Soy la afianzadora <ArrowUpRight aria-hidden="true" className="shrink-0 text-[#237c4d]" />
            </span>
            <span className="text-sm text-[#5a7061]">Abrir certificado y emitir la fianza</span>
          </Link>
        </nav>
      </div>
      <DemoFooter />
    </main>
  );
}
