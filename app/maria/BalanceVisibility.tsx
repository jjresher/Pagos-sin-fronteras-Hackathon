"use client";
import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";

export function BalanceVisibility({ amount }: { amount: string }) {
  const [visible, setVisible] = useState(true);
  return <div className="flex items-center justify-between gap-3">
    <p className="text-[38px] font-semibold leading-none tracking-tight tabular-nums" aria-live="polite">{visible ? amount : "US$••••"}</p>
    <button type="button" aria-label={visible ? "Ocultar saldo" : "Mostrar saldo"} onClick={() => setVisible(!visible)} className="flex size-11 shrink-0 items-center justify-center rounded-full text-[#d5dfd8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2df5ae]">
      {visible ? <Eye size={23} aria-hidden="true" /> : <EyeOff size={23} aria-hidden="true" />}
    </button>
  </div>;
}
