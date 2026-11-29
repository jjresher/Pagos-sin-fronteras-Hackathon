"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ActionButton, ActionLink, ConfirmPanel, ErrorNotice, ProgressBar, SummaryRow, SurfaceCard } from "@/components/demo-ui";
import { formatCOP, formatUSD } from "@/lib/format";
import { progressPct } from "@/lib/rules";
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
  const { plan, balanceUSD, remainingUSD, shortfallUSD, contributableUSD } = overview;
  const reserve = stage === "none" ? null : overview.reserve;
  const busy = pending || refreshing;
  // The server caps the next contribution by the balance not set aside yet; it completes the goal only when it covers what is missing.
  const canContribute = stage === "building" && contributableUSD > 0;
  const completesGoal = canContribute && contributableUSD === remainingUSD;
  const progressText = reserve ? `${formatUSD(reserve.savedUSD)} de ${formatUSD(reserve.targetUSD)}` : "";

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
        : operation === "contribute" ? { action: "contribute", amountUSD: contributableUSD }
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
          {reserve && <SummaryRow label={stage === "locked" ? "Bloqueado" : "Apartado, sin bloquear"} value={formatUSD(reserve.savedUSD)} testId="reserve-saved" />}
          <SummaryRow label="Tu saldo en dólares" value={formatUSD(balanceUSD)} />
        </dl>
        {reserve && (
          <div className="flex flex-col gap-2">
            <p data-testid="reserve-progress" className="text-base font-semibold tabular-nums">{progressText}</p>
            <ProgressBar pct={progressPct(reserve.savedUSD, reserve.targetUSD)} label={`Reserva: ${progressText}`} />
            <p data-testid="reserve-progress-note" className="text-sm text-[#d5ddd8]">
              {stage === "locked" ? "Bloqueada a favor de la afianzadora: no puedes usar esa plata mientras siga bloqueada."
                : stage === "complete" ? "Meta completa. Está apartada en tu saldo, pero todavía no está bloqueada."
                  : <>Apartado en tu saldo, todavía sin bloquear · <span data-testid="reserve-remaining">faltan {formatUSD(remainingUSD)}</span></>}
            </p>
          </div>
        )}
        {stage === "none" && shortfallUSD > 0 && (
          <p data-testid="reserve-shortfall" className="rounded-xl bg-[#3a3320] px-4 py-3 text-sm leading-6 text-[#f3dfa2]">
            Tu saldo en dólares ({formatUSD(balanceUSD)}) todavía no alcanza para la meta de {formatUSD(plan.targetUSD)}: te faltan {formatUSD(shortfallUSD)}.
            Puedes crear la reserva, apartar lo que tienes y completarla cuando recibas más pagos; mientras tanto no se puede bloquear.
          </p>
        )}
        {stage === "building" && !completesGoal && (
          <p data-testid="reserve-shortfall" className="rounded-xl bg-[#3a3320] px-4 py-3 text-sm leading-6 text-[#f3dfa2]">
            {canContribute
              ? <>Hoy puedes apartar {formatUSD(contributableUSD)} de tu saldo en dólares. El resto lo completas cuando recibas más pagos; mientras tanto no se puede bloquear.</>
              : <>Ya apartaste todo tu saldo disponible en dólares. Podrás seguir armando tu reserva cuando recibas más pagos; mientras tanto no se puede bloquear.</>}
          </p>
        )}
        {notice && <ErrorNotice>{notice}</ErrorNotice>}
        {refreshing && <p role="status" className="text-sm text-[#b8c2bc]">Actualizando tu reserva…</p>}
      </SurfaceCard>

      {operation === "create" && (
        <ConfirmPanel title="Confirma tu reserva" confirmLabel="Confirmar y crear reserva" confirmTestId="confirm-reserve" pending={pending} error={error} onConfirm={confirm} onCancel={cancel}>
          <p className="text-sm leading-6 text-[#d5ddd8]">
            Vas a crear una reserva de <strong>{formatUSD(plan.targetUSD)}</strong> ({monthsLabel(plan.months)} de {formatCOP(plan.rentCOP)}) como contragarantía a favor de la afianzadora.
            Todavía no apartas plata: eso pasa cuando confirmes un aporte.
          </p>
        </ConfirmPanel>
      )}
      {operation === "contribute" && (
        <ConfirmPanel title="Confirma el aporte" confirmLabel={`Apartar ${formatUSD(contributableUSD)}`} confirmTestId="confirm-contribute" pending={pending} error={error} onConfirm={confirm} onCancel={cancel}>
          <p className="text-sm leading-6 text-[#d5ddd8]">
            {completesGoal
              ? <>Vas a apartar <strong>{formatUSD(contributableUSD)}</strong> de tu saldo en dólares para completar tu reserva.</>
              : <>Vas a apartar <strong>{formatUSD(contributableUSD)}</strong> de tu saldo en dólares, lo que tienes disponible hoy. Tu reserva seguirá en construcción y no se podrá bloquear hasta completar la meta de {formatUSD(reserve?.targetUSD ?? plan.targetUSD)}.</>}
            {" "}Tu reserva sigue en tu saldo y conserva su rendimiento.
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
      {!operation && canContribute && (
        <ActionButton testId="start-contribute" dark disabled={busy} onClick={() => open("contribute")}>
          {completesGoal ? "Completar reserva" : `Apartar ${formatUSD(contributableUSD)}`}
        </ActionButton>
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
