import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowLeft } from "lucide-react";

export function DemoFooter({ dark = false, children }: { dark?: boolean; children?: ReactNode }) {
  return <footer className={`text-center text-xs ${dark ? "text-[#a8b1ad]" : "text-slate-600"}`}>Concepto para Belo · Hackathon 30X · datos simulados{children}</footer>;
}

export function SurfaceCard({ children, dark = false, className = "" }: { children: ReactNode; dark?: boolean; className?: string }) {
  return <section className={`rounded-[22px] p-5 ${dark ? "border border-[#3a3a3a] bg-[#252525]" : "bg-white"} ${className}`}>{children}</section>;
}

type ButtonVariant = "primary" | "secondary";

const DARK_VARIANTS: Record<ButtonVariant, string> = {
  primary: "bg-[#2df5ae] text-[#10221a] focus-visible:outline-[#2df5ae]",
  secondary: "border border-[#424c46] text-[#e5eee8] hover:border-[#2df5ae] hover:text-[#2df5ae] focus-visible:outline-[#2df5ae]",
};

const LIGHT_VARIANTS: Record<ButtonVariant, string> = {
  primary: "bg-[#152c25] text-white focus-visible:outline-[#152c25]",
  secondary: "border border-[#ccd8d0] text-[#162a23] focus-visible:outline-[#152c25]",
};

function buttonClasses(dark: boolean, variant: ButtonVariant): string {
  const colors = (dark ? DARK_VARIANTS : LIGHT_VARIANTS)[variant];
  return `block min-h-11 w-full rounded-xl px-5 py-3 text-center text-base font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-55 ${colors}`;
}

export function ActionButton({ children, testId, disabled = false, dark = false, variant = "primary", onClick }: {
  children: ReactNode;
  testId: string;
  disabled?: boolean;
  dark?: boolean;
  variant?: ButtonVariant;
  onClick?: () => void;
}) {
  return <button type="button" data-testid={testId} disabled={disabled} onClick={onClick} className={buttonClasses(dark, variant)}>{children}</button>;
}

export function ActionLink({ children, testId, href, dark = false, variant = "primary" }: {
  children: ReactNode;
  testId?: string;
  href: string;
  dark?: boolean;
  variant?: ButtonVariant;
}) {
  return <Link href={href} data-testid={testId} className={buttonClasses(dark, variant)}>{children}</Link>;
}

/** Inner screens of the person's mobile app (María or Simón): back link, centered title, content and demo footer. */
export function PersonaScreen({ title, children, backHref }: { title: string; children: ReactNode; backHref: string }) {
  return (
    <main className="min-h-screen bg-[#e8ece9] text-[#f4f7f4] min-[481px]:py-5">
      <div className="mx-auto flex min-h-screen w-full max-w-[480px] flex-col gap-6 bg-[#141414] px-5 pb-10 pt-6 min-[481px]:min-h-[calc(100vh-40px)] min-[481px]:rounded-[28px] min-[481px]:border min-[481px]:border-[#3a3a3a]">
        <header className="relative flex min-h-12 items-center justify-center">
          <Link href={backHref} aria-label="Volver" className="absolute left-0 flex h-11 w-11 items-center justify-start rounded-full text-[#f4f7f4] focus-visible:outline-2 focus-visible:outline-[#2df5ae]"><ArrowLeft size={24} strokeWidth={1.8} /></Link>
          <h1 className="px-12 text-center text-xl font-semibold tracking-tight">{title}</h1>
        </header>
        {children}
        <div className="mt-auto pt-4"><DemoFooter dark /></div>
      </div>
    </main>
  );
}

/** One summary row: label on the left, value from the API on the right. */
export function SummaryRow({ label, value, testId }: { label: string; value: ReactNode; testId?: string }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-[#3a3a3a] py-3 last:border-b-0">
      <dt className="min-w-0 text-sm text-[#b7b7b7]">{label}</dt>
      <dd data-testid={testId} className="min-w-0 text-right text-sm font-medium tabular-nums break-words">{value}</dd>
    </div>
  );
}

/**
 * Progress bar for a percentage computed in lib (`progressPct`). The label carries the same
 * figures as text, so the bar is never the only cue; `markerPct` draws a threshold line.
 */
export function ProgressBar({ pct, label, markerPct, testId }: { pct: number; label: string; markerPct?: number; testId?: string }) {
  return (
    <div data-testid={testId} role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}
      className="relative h-3 w-full overflow-hidden rounded-full bg-[#3a3a3a]">
      <div className="h-full rounded-full bg-[#2df5ae]" style={{ width: `${pct}%` }} />
      {markerPct !== undefined && <div aria-hidden className="absolute inset-y-0 w-0.5 bg-[#f3dfa2]" style={{ left: `${markerPct}%` }} />}
    </div>
  );
}

export function ErrorNotice({ children }: { children: ReactNode }) {
  return <p role="alert" data-testid="operation-error" className="rounded-xl bg-[#3d1a1a] px-4 py-3 text-sm text-[#f8a59c]">{children}</p>;
}

/**
 * Explicit confirmation before any money operation. Nothing is sent until the person
 * presses the confirm button; cancelling only closes the panel.
 */
export function ConfirmPanel({ title, children, confirmLabel, confirmTestId, pending, error, onConfirm, onCancel }: {
  title: string;
  children: ReactNode;
  confirmLabel: string;
  confirmTestId: string;
  pending: boolean;
  error: string | null;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <SurfaceCard dark className="flex flex-col gap-4 border border-[#2df5ae]/40">
      <div role="region" aria-labelledby="confirm-title" data-testid="confirm-panel" className="flex flex-col gap-4">
        <h2 id="confirm-title" className="text-lg font-semibold">{title}</h2>
        {children}
        <p className="text-xs leading-5 text-[#b8c2bc]">Operación simulada: no se mueve plata real.</p>
        {error && <ErrorNotice>{error}</ErrorNotice>}
        <ActionButton testId={confirmTestId} dark disabled={pending} onClick={onConfirm}>
          {pending ? "Procesando…" : error ? "Reintentar" : confirmLabel}
        </ActionButton>
        <ActionButton testId="cancel-operation" dark variant="secondary" disabled={pending} onClick={onCancel}>Cancelar</ActionButton>
      </div>
    </SurfaceCard>
  );
}
