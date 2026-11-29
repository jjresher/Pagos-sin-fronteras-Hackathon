"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ActionButton, ActionLink, ConfirmPanel, ErrorNotice, SummaryRow, SurfaceCard } from "@/components/demo-ui";
import { formatCOP, formatUSD } from "@/lib/format";
import type { Reserve, ReserveOverview, ReserveRequest } from "@/lib/types";
import { postJson } from "@/lib/post-json";

type Operation = Exclude<ReserveRequest["action"], "release">;
type Stage = "none" | "building" | "complete" | "locked";

const STATUS_LABELS: Record<Stage, string> = {
  none: "Sin reserva",
  building: "En construcción",
  complete: "Completa, sin bloquear",
  locked: "Bloqueada a favor de la afianzadora",
};

function stageOf({ reserve, remainingUSD }: ReserveOverview): Stage {
  if (!reserve || reserve.status === "released") return "none";
  if (reserve.status === "locked") return "locked";
  return remainingUSD > 0 ? "building" : "complete";
}

function monthsLabel(months: number): string {
  return months === 1 ? "1 canon" : `${months} cánones`;
}

export default function ReserveFlow({ overview, personId }: { overview: ReserveOverview; personId: string }) {
  const router = useRouter();
  const [refreshing, startRefresh] = useTransition();
  const [operation, setOperation] = useState<Operation | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const stage = stageOf(overview);
  const { plan, balanceUSD, remainingUSD, shortfallUSD } = overview;
  const reserve = stage === "none" ? null : overview.reserve;
  const busy = pending || refreshing;

  function open(next: Operation) {
    setNotice(null);
    setError(null);
    setOperation(next);
  }

  function cancel() {
    setOperation(null);
    setError(null);
  }

  async function confirm() {
    if (!operation || pending) return;
    setPending(true);
    setError(null);
    const body: ReserveRequest =
      operation === "create" ? { action: "create", rentCOP: plan.rentCOP }
        : operation === "contribute" ? { action: "contribute", amountUSD: remainingUSD }
          : { action: "lock" };
    const result = await postJson<Reserve>(`/api/reserves/${personId}`, body);
    setPending(false);
    if (result.ok) {
      setOperation(null);
      startRefresh(() => router.refresh());
      return;
    }
    if (result.status === 409) {
      // The reserve changed elsewhere: close the panel and show the current state.
      setOperation(null);
      setNotice(result.message);
      startRefresh(() => router.refresh());
      return;
    }
    setError(result.message);
  }

  return (
    <>
      <SurfaceCard dark className="flex flex-col gap-4">
        <div>
          <p className="text-sm text-[#b8c2bc]">Estado</p>
          <p data-testid="reserve-status" className="mt-1 text-2xl font-semibold tracking-tight text-[#2df5ae]">{STATUS_LABELS[stage]}</p>
        </div>
        <p className="text-sm leading-6 text-[#d5ddd8]">
          Es una contragarantía a favor de la afianzadora: tu reserva sigue en tu saldo y conserva su rendimiento.
        </p>
        <p data-testid="reserve-rent" className="text-sm text-[#d5ddd8]">Canon del nuevo arriendo: <strong className="tabular-nums">{formatCOP(reserve?.rentCOP ?? plan.rentCOP)}</strong></p>
        <dl>
          <SummaryRow label="Tamaño según tu nivel" value={monthsLabel(reserve?.months ?? plan.months)} />
          <SummaryRow label="Meta" value={formatUSD(reserve?.targetUSD ?? plan.targetUSD)} testId="reserve-target" />
          {reserve && <SummaryRow label="Apartado" value={formatUSD(reserve.savedUSD)} testId="reserve-saved" />}
          <SummaryRow label="Tu saldo en dólares" value={formatUSD(balanceUSD)} />
        </dl>
        {(stage === "none" || stage === "building") && shortfallUSD > 0 && (
          <p data-testid="reserve-shortfall" className="rounded-xl bg-[#3a3320] px-4 py-3 text-sm leading-6 text-[#f3dfa2]">
            Tu saldo en dólares ({formatUSD(balanceUSD)}) todavía no alcanza para la meta de {formatUSD(reserve?.targetUSD ?? plan.targetUSD)}: te faltan {formatUSD(shortfallUSD)}.
            Puedes crear la reserva y completarla cuando recibas más pagos; mientras tanto no se puede bloquear.
          </p>
        )}
        {notice && <ErrorNotice>{notice}</ErrorNotice>}
        {refreshing && <p role="status" className="text-sm text-[#b8c2bc]">Actualizando tu reserva…</p>}
      </SurfaceCard>

      {operation === "create" && (
        <ConfirmPanel title="Confirma tu reserva" confirmLabel="Confirmar y crear reserva" confirmTestId="confirm-reserve" pending={pending} error={error} onConfirm={confirm} onCancel={cancel}>
          <p className="text-sm leading-6 text-[#d5ddd8]">
            Vas a crear una reserva de <strong>{formatUSD(plan.targetUSD)}</strong> ({monthsLabel(plan.months)} de {formatCOP(plan.rentCOP)}) como contragarantía a favor de la afianzadora.
            Todavía no apartas plata: eso pasa cuando la completes.
          </p>
        </ConfirmPanel>
      )}
      {operation === "contribute" && (
        <ConfirmPanel title="Confirma el aporte" confirmLabel={`Apartar ${formatUSD(remainingUSD)}`} confirmTestId="confirm-contribute" pending={pending} error={error} onConfirm={confirm} onCancel={cancel}>
          <p className="text-sm leading-6 text-[#d5ddd8]">
            Vas a apartar <strong>{formatUSD(remainingUSD)}</strong> de tu saldo en dólares para completar tu reserva. Tu reserva sigue en tu saldo y conserva su rendimiento.
          </p>
        </ConfirmPanel>
      )}
      {operation === "lock" && (
        <ConfirmPanel title="Confirma el bloqueo" confirmLabel="Bloquear reserva" confirmTestId="confirm-lock" pending={pending} error={error} onConfirm={confirm} onCancel={cancel}>
          <p className="text-sm leading-6 text-[#d5ddd8]">
            Vas a bloquear <strong>{formatUSD(reserve?.savedUSD ?? 0)}</strong> como contragarantía a favor de la afianzadora. Mientras esté bloqueada no podrás usar esa plata.
            Tu reserva sigue en tu saldo y conserva su rendimiento.
          </p>
        </ConfirmPanel>
      )}

      {!operation && stage === "none" && (
        <ActionButton testId="start-reserve" dark disabled={busy} onClick={() => open("create")}>Crear reserva</ActionButton>
      )}
      {!operation && stage === "building" && (
        <ActionButton testId="start-contribute" dark disabled={busy} onClick={() => open("contribute")}>Completar reserva</ActionButton>
      )}
      {!operation && stage === "complete" && (
        <ActionButton testId="start-lock" dark disabled={busy} onClick={() => open("lock")}>Bloquear a favor de la afianzadora</ActionButton>
      )}
      {stage === "locked" && (
        <SurfaceCard dark className="flex flex-col gap-4">
          <p className="text-sm leading-6 text-[#d5ddd8]">La afianzadora ya puede ver tu reserva bloqueada al emitir la fianza.</p>
          <ActionLink href={`/${personId}/huella`} dark variant="secondary">Volver a Mi Huella</ActionLink>
        </SurfaceCard>
      )}
    </>
  );
}
