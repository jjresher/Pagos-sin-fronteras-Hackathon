import Link from "next/link";
import type { ReactNode } from "react";

export function DemoFooter({ dark = false, children }: { dark?: boolean; children?: ReactNode }) {
  return <footer className={`text-center text-xs ${dark ? "text-[#a8b1ad]" : "text-slate-600"}`}>Concepto para Belo · Hackathon 30X · datos simulados{children}</footer>;
}

export function SurfaceCard({ children, dark = false, className = "" }: { children: ReactNode; dark?: boolean; className?: string }) {
  return <section className={`rounded-2xl p-5 ${dark ? "bg-[#222725]" : "bg-white"} ${className}`}>{children}</section>;
}

type ButtonVariant = "primary" | "secondary";

const DARK_VARIANTS: Record<ButtonVariant, string> = {
  primary: "bg-[#2af5ad] text-[#10221a] focus-visible:outline-[#2af5ad]",
  secondary: "border border-[#3b4740] text-[#d5ddd8] hover:border-[#8ef4c5] hover:text-[#8ef4c5] focus-visible:outline-[#2af5ad]",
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

/** Inner screens of María's app: back link, title, content and the demo footer. */
export function MariaScreen({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="min-h-screen bg-[#141816] px-5 pb-10 pt-8 text-[#f6faf7]">
      <div className="mx-auto flex max-w-[390px] flex-col gap-7">
        <header className="flex items-center gap-3">
          <Link href="/maria" className="flex min-h-11 items-center text-sm text-[#8ef4c5] underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-[#2af5ad]">← Volver</Link>
          <h1 className="text-xl font-semibold">{title}</h1>
        </header>
        {children}
        <DemoFooter dark />
      </div>
    </main>
  );
}

/** One summary row: label on the left, value from the API on the right. */
export function SummaryRow({ label, value, testId }: { label: string; value: ReactNode; testId?: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-b border-[#3b4740] py-2.5 last:border-b-0">
      <dt className="text-sm text-[#b8c2bc]">{label}</dt>
      <dd data-testid={testId} className="text-right font-medium tabular-nums">{value}</dd>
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
    <SurfaceCard dark className="flex flex-col gap-4 border border-[#2af5ad]/40">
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
