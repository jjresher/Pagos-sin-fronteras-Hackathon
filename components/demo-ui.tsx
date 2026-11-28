import type { ReactNode } from "react";

export function DemoFooter({ dark = false }: { dark?: boolean }) {
  return <footer className={`text-center text-xs ${dark ? "text-[#a8b1ad]" : "text-slate-600"}`}>Concepto para Belo · Hackathon 30X · datos simulados</footer>;
}

export function SurfaceCard({ children, dark = false, className = "" }: { children: ReactNode; dark?: boolean; className?: string }) {
  return <section className={`rounded-2xl p-5 ${dark ? "bg-[#222725]" : "bg-white"} ${className}`}>{children}</section>;
}

export function ActionButton({ children, testId, disabled = false, dark = false }: { children: ReactNode; testId: string; disabled?: boolean; dark?: boolean }) {
  return <button type="button" data-testid={testId} disabled={disabled} className={`min-h-11 w-full rounded-xl px-5 py-3 text-base font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 ${dark ? "bg-[#2af5ad] text-[#10221a] focus-visible:outline-[#2af5ad]" : "bg-[#152c25] text-white focus-visible:outline-[#152c25]"} disabled:cursor-not-allowed disabled:opacity-55`}>{children}</button>;
}
