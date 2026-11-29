"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ActionButton, ActionLink, ConfirmPanel, ErrorNotice, SummaryRow, SurfaceCard } from "@/components/demo-ui";
import { formatCOP, formatDate } from "@/lib/format";
import type { Metrics, RentOverview, RentPayResponse } from "@/lib/types";
import { postJson } from "@/lib/post-json";

function onTimeLabel({ onTime, total }: Metrics["onTimePayments"]): string {
  return `${onTime} de ${total}`;
}

export default function RentFlow({ overview, personId }: { overview: RentOverview; personId: string }) {
  const router = useRouter();
  const [refreshing, startRefresh] = useTransition();
  const [confirming, setConfirming] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [paid, setPaid] = useState<RentPayResponse | null>(null);

  async function confirm() {
    if (pending) return;
    setPending(true);
    setError(null);
    const result = await postJson<RentPayResponse>("/api/rent/pay", { personId });
    setPending(false);
    if (result.ok) {
      setConfirming(false);
      setPaid(result.data);
      startRefresh(() => router.refresh());
      return;
    }
    if (result.status === 409) {
      // Already paid elsewhere: close the panel and show the current state.
      setConfirming(false);
      setNotice(result.message);
      startRefresh(() => router.refresh());
      return;
    }
    setError(result.message);
  }

  if (paid) {
    const { transaction, metrics } = paid;
    return (
      <SurfaceCard dark className="flex flex-col gap-4">
        <div>
          <p className="text-sm text-[#b8c2bc]">Estado</p>
          <p data-testid="rent-status" className="mt-1 text-2xl font-semibold tracking-tight text-[#2df5ae]">Pago enviado por Bre-B</p>
        </div>
        <dl>
          <SummaryRow label="Valor" value={formatCOP(transaction.amount)} />
          <SummaryRow label="Para" value={transaction.counterparty} />
          <SummaryRow label="Fecha del pago" value={formatDate(transaction.date)} />
          {transaction.dueDate && <SummaryRow label="Cuota que vence" value={formatDate(transaction.dueDate)} />}
          <SummaryRow label="Pagos a tiempo" value={onTimeLabel(metrics.onTimePayments)} testId="rent-on-time" />
        </dl>
        <p className="text-sm leading-6 text-[#d5ddd8]">Tu historial suma un mes más. El próximo certificado que compartas ya lo incluye.</p>
        <ActionLink href={`/${personId}/huella`} dark variant="secondary">Volver a Mi Huella</ActionLink>
      </SurfaceCard>
    );
  }

  return (
    <>
      <SurfaceCard dark className="flex flex-col gap-4">
        <div>
          <p className="text-sm text-[#b8c2bc]">{overview.payable ? "Próxima cuota" : "Estado"}</p>
          <p data-testid="rent-status" className="mt-1 text-2xl font-semibold tracking-tight text-[#2df5ae]">
            {overview.payable ? formatCOP(overview.amountCOP) : "Estás al día"}
          </p>
        </div>
        <dl>
          <SummaryRow label="Para" value={overview.counterparty} />
          <SummaryRow label="Medio" value="Bre-B" />
          <SummaryRow label={overview.payable ? "Vence" : "Próxima cuota vence"} value={formatDate(overview.dueDate)} />
          <SummaryRow label="Pagos a tiempo" value={onTimeLabel(overview.onTimePayments)} testId="rent-on-time" />
        </dl>
        {notice && <ErrorNotice>{notice}</ErrorNotice>}
        {refreshing && <p role="status" className="text-sm text-[#b8c2bc]">Actualizando tu arriendo…</p>}
      </SurfaceCard>

      {confirming && (
        <ConfirmPanel
          title="Confirma el pago"
          confirmLabel={`Pagar ${formatCOP(overview.amountCOP)}`}
          confirmTestId="confirm-rent"
          pending={pending}
          error={error}
          onConfirm={confirm}
          onCancel={() => { setConfirming(false); setError(null); }}
        >
          <p className="text-sm leading-6 text-[#d5ddd8]">
            Vas a pagar <strong>{formatCOP(overview.amountCOP)}</strong> a {overview.counterparty} por <span className="whitespace-nowrap">Bre-B</span>, para la cuota que vence el {formatDate(overview.dueDate)}.
          </p>
        </ConfirmPanel>
      )}

      {!confirming && overview.payable && (
        <ActionButton testId="start-rent" dark disabled={pending || refreshing} onClick={() => { setNotice(null); setConfirming(true); }}>Pagar arriendo</ActionButton>
      )}
      {!overview.payable && <ActionLink href={`/${personId}/huella`} dark variant="secondary">Volver a Mi Huella</ActionLink>}
    </>
  );
}
