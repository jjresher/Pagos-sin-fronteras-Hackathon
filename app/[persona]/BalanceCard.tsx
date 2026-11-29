"use client";

import Link from "next/link";
import { useState } from "react";
import { ChevronRight, Eye, EyeOff, LockKeyhole, PiggyBank } from "lucide-react";
import { formatUSD } from "@/lib/format";
import type { BalanceBreakdown } from "@/lib/types";

const HIDDEN = "US$••••";

/**
 * Home balance card for any profile. Every amount comes from the server's breakdown
 * (lib/balance.ts); without it, it shows only the total and never claims an available amount.
 * The eye hides every amount on the card.
 */
export function BalanceCard({ breakdown, totalUSD, reserveHref }: { breakdown: BalanceBreakdown | null; totalUSD: number; reserveHref: string }) {
  const [visible, setVisible] = useState(true);
  const show = (usd: number) => (visible ? formatUSD(usd) : HIDDEN);
  const hasReserve = breakdown !== null && (breakdown.setAsideUSD > 0 || breakdown.lockedUSD > 0);

  return (
    <section aria-label="Saldo simulado" data-testid="balance-card" className="rounded-[22px] border border-[#3a3a3a] bg-[#252525] p-5">
      <div className="mb-3 flex items-center justify-between text-sm text-[#b7b7b7]">
        <span>{breakdown ? "Saldo disponible · simulado" : "Saldo total · simulado"}</span>
        <span>USD</span>
      </div>
      <div className="flex items-center justify-between gap-3">
        <p className="min-w-0 break-words text-[38px] font-semibold leading-none tracking-tight tabular-nums" aria-live="polite">
          <span data-testid={breakdown ? "balance-available" : "balance-total"}>{show(breakdown ? breakdown.availableUSD : totalUSD)}</span>
          {breakdown && <span className="ml-2 align-middle text-base font-medium tracking-normal text-[#b7b7b7]">disponibles</span>}
        </p>
        <button
          type="button"
          data-testid="balance-toggle"
          aria-label={visible ? "Ocultar saldo" : "Mostrar saldo"}
          aria-pressed={!visible}
          onClick={() => setVisible(!visible)}
          className="flex size-11 shrink-0 items-center justify-center rounded-full text-[#d5dfd8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2df5ae]"
        >
          {visible ? <Eye size={23} aria-hidden="true" /> : <EyeOff size={23} aria-hidden="true" />}
        </button>
      </div>

      {breakdown && breakdown.lockedUSD > 0 && (
        <p className="mt-4 flex items-start gap-2 text-sm text-[#f4f7f4]">
          <LockKeyhole size={17} aria-hidden="true" className="mt-0.5 shrink-0 text-[#2df5ae]" />
          <span><span data-testid="balance-locked" className="font-semibold tabular-nums">{show(breakdown.lockedUSD)}</span> bloqueados para tu reserva</span>
        </p>
      )}
      {breakdown && breakdown.setAsideUSD > 0 && (
        <p className="mt-4 flex items-start gap-2 text-sm text-[#f4f7f4]">
          <PiggyBank size={17} aria-hidden="true" className="mt-0.5 shrink-0 text-[#b7b7b7]" />
          <span><span data-testid="balance-set-aside" className="font-semibold tabular-nums">{show(breakdown.setAsideUSD)}</span> apartados para tu reserva · aún sin bloquear</span>
        </p>
      )}
      {hasReserve && (
        <p className="mt-2 text-sm text-[#b7b7b7]">Saldo total: <span data-testid="balance-total" className="tabular-nums">{show(breakdown.totalUSD)}</span></p>
      )}
      {!breakdown && <p role="status" className="mt-3 text-xs text-[#b7b7b7]">No pudimos revisar tu reserva, así que no mostramos un disponible.</p>}

      {hasReserve ? (
        <Link href={reserveHref} data-testid="balance-view-reserve" className="mt-3 inline-flex min-h-11 items-center gap-1 font-semibold text-[#2df5ae] focus-visible:outline-2 focus-visible:outline-[#2df5ae]">
          Ver reserva <ChevronRight size={17} aria-hidden="true" />
        </Link>
      ) : (
        <p className="mt-4 text-xs text-[#b7b7b7]">Tu plata en dólares, en un solo lugar.</p>
      )}
    </section>
  );
}
