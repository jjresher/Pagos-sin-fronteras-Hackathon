import { randomUUID } from "node:crypto";
import { CERTIFICATE_ERRORS, loadVerifiedClaims } from "./certificate-service";
import { getBalances, getHistory, getPerson } from "./data/source";
import { balanceBreakdown, copBalanceAfterPayments, copShortfall } from "./balance";
import { calculateMetrics } from "./metrics";
import { DEMO_AS_OF, monthlyBondFeeCOP, monthlyBondFeePct, reserveMonths, reserveTargetUSD } from "./rules";
import { getSimulationStore, type SimulationStore } from "./store";
import { fail, isDemoMode, readBody, type ServiceDeps, type ServiceResult } from "./service";
import type {
  ApiError, BalanceBreakdown, Bond, DemoResetResponse, Metrics, RentOverview, RentPayResponse, Reserve, ReserveOverview, ReserveRequest, Transaction,
} from "./types";

const PERSON_NOT_FOUND = fail(404, "person_not_found", "No existe esta persona simulada.");
const RESERVE_ACTIONS: ReadonlyArray<ReserveRequest["action"]> = ["create", "contribute", "lock", "release"];

function isPositiveInteger(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value > 0;
}

// Compare money in cents so 0.1 + 0.2 style errors never block a lock.
function toCents(usd: number): number {
  return Math.round(usd * 100);
}

async function currentMetrics(personId: string, simulation: SimulationStore): Promise<Metrics> {
  return calculateMetrics(await getHistory(personId, simulation), DEMO_AS_OF);
}

export async function getPersonMetrics(personId: string, simulation: SimulationStore = getSimulationStore()): Promise<Metrics | ApiError> {
  if (!getPerson(personId)) return PERSON_NOT_FOUND.body;
  return currentMetrics(personId, simulation);
}

export async function getReserve(personId: string, deps: ServiceDeps): Promise<ServiceResult<Reserve>> {
  if (!getPerson(personId)) return PERSON_NOT_FOUND;
  const reserve = await deps.simulation.getReserve(personId);
  if (!reserve) return fail(404, "reserve_not_found", "Todavía no tienes una reserva.");
  return { status: 200, body: reserve };
}

/**
 * Reserve transitions: create → building → (contribute…) → lock when the target is met → release.
 * The reserve stays in the person's own balance; contributions cannot exceed the target or the USD balance.
 */
export async function updateReserve(personId: string, input: unknown, deps: ServiceDeps): Promise<ServiceResult<Reserve>> {
  if (!getPerson(personId)) return PERSON_NOT_FOUND;
  const body = readBody(input);
  const action = body.action as ReserveRequest["action"];
  if (!RESERVE_ACTIONS.includes(action)) return fail(400, "invalid_action", "Acción no válida para la reserva.");
  const reserve = await deps.simulation.getReserve(personId);

  if (action === "create") {
    if (!isPositiveInteger(body.rentCOP)) return fail(400, "invalid_rent", "Escribe el valor del canon en pesos.");
    if (reserve && reserve.status !== "released") return fail(409, "reserve_exists", "Ya tienes una reserva en curso.");
    const { level } = await currentMetrics(personId, deps.simulation);
    const created: Reserve = {
      personId,
      rentCOP: body.rentCOP,
      months: reserveMonths(level),
      targetUSD: reserveTargetUSD(body.rentCOP, level),
      savedUSD: 0,
      status: "building",
    };
    await deps.simulation.saveReserve(created);
    return { status: 201, body: created };
  }

  if (!reserve) return fail(404, "reserve_not_found", "Todavía no tienes una reserva.");

  if (action === "contribute") {
    if (reserve.status !== "building") return fail(409, "invalid_transition", "Solo puedes aportar mientras armas la reserva.");
    const amount = body.amountUSD;
    if (typeof amount !== "number" || !Number.isFinite(amount) || toCents(amount) <= 0) {
      return fail(400, "invalid_amount", "Escribe un aporte mayor a US$0.");
    }
    const savedCents = toCents(reserve.savedUSD) + toCents(amount);
    if (savedCents > toCents(reserve.targetUSD)) return fail(400, "exceeds_target", "Ese aporte supera la meta de tu reserva.");
    if (savedCents > toCents(getBalances(personId)?.USD ?? 0)) return fail(400, "insufficient_balance", "No tienes saldo suficiente en dólares.");
    const updated: Reserve = { ...reserve, savedUSD: savedCents / 100 };
    await deps.simulation.saveReserve(updated);
    return { status: 200, body: updated };
  }

  if (action === "lock") {
    if (reserve.status !== "building") return fail(409, "invalid_transition", "Esta reserva no se puede bloquear.");
    if (toCents(reserve.savedUSD) < toCents(reserve.targetUSD)) return fail(409, "reserve_incomplete", "Completa la meta antes de bloquear la reserva.");
    const updated: Reserve = { ...reserve, status: "locked" };
    await deps.simulation.saveReserve(updated);
    return { status: 200, body: updated };
  }

  if (reserve.status !== "locked") return fail(409, "invalid_transition", "Solo puedes liberar una reserva bloqueada.");
  const updated: Reserve = { ...reserve, status: "released" };
  await deps.simulation.saveReserve(updated);
  return { status: 200, body: updated };
}

/**
 * Issues one simulated bond per certificate. Requires a valid certificate that shares
 * `level`, and a locked reserve for the same rent. The fee comes from lib/rules.ts.
 */
export async function issueBond(input: unknown, deps: ServiceDeps): Promise<ServiceResult<Bond>> {
  const body = readBody(input);
  if (typeof body.jti !== "string" || body.jti.length === 0) return fail(400, "invalid_request", "Falta el certificado.");
  if (!isPositiveInteger(body.rentCOP)) return fail(400, "invalid_rent", "Escribe el valor del canon en pesos.");

  const verified = await loadVerifiedClaims(body.jti, deps);
  if ("reason" in verified) return CERTIFICATE_ERRORS[verified.reason];
  const { claims } = verified;
  const level = claims.scope.includes("level") ? claims.metrics.level : undefined;
  if (!level) return fail(403, "level_not_authorized", "La persona no autorizó compartir su nivel; no se puede cotizar.");

  const reserve = await deps.simulation.getReserve(claims.sub);
  if (!reserve || reserve.status !== "locked") return fail(409, "reserve_not_locked", "La reserva todavía no está completa y bloqueada.");
  if (reserve.rentCOP !== body.rentCOP) return fail(400, "rent_mismatch", "El canon no coincide con el de la reserva.");

  const { bond, created } = await deps.simulation.issueBond({
    id: randomUUID(),
    certJti: claims.jti,
    rentCOP: body.rentCOP,
    monthlyFeeCOP: monthlyBondFeeCOP(body.rentCOP, level, true),
    monthlyFeePct: monthlyBondFeePct(level, true),
    status: "issued",
  });
  // Bonds stored before `monthlyFeePct` existed get it from the same rule.
  return { status: created ? 201 : 200, body: { ...bond, monthlyFeePct: bond.monthlyFeePct ?? monthlyBondFeePct(level, true) } };
}

function addMonths(isoDate: string, months: number): string {
  const [year, month, day] = isoDate.slice(0, 10).split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1 + months, day));
  return date.toISOString().slice(0, 10);
}

function monthNumber(isoDate: string): number {
  const [year, month] = isoDate.slice(0, 7).split("-").map(Number);
  return year * 12 + month;
}

type RentTransaction = Transaction & { dueDate: string };

/** Last rent paid and the next installment, or `null` without a rent in the history. */
function nextRentInstallment(history: Transaction[]): { lastRent: RentTransaction; dueDate: string; payable: boolean } | null {
  const lastRent = history
    .filter((item): item is RentTransaction => item.category === "rent" && item.direction === "out" && Boolean(item.dueDate))
    .sort((left, right) => left.dueDate.localeCompare(right.dueDate))
    .at(-1);
  if (!lastRent) return null;
  const dueDate = addMonths(lastRent.dueDate, 1);
  // Only the installment due next month or earlier can be paid, so it is once per month.
  return { lastRent, dueDate, payable: monthNumber(dueDate) <= monthNumber(DEMO_AS_OF) + 1 };
}

/**
 * Pays the next rent installment by Bre-B, dated on the demo's "today". Only the
 * installment due next month or earlier can be paid, so it is once per month. It needs
 * enough simulated COP balance: USD is never converted automatically.
 */
export async function payRent(input: unknown, deps: ServiceDeps): Promise<ServiceResult<RentPayResponse>> {
  const personId = readBody(input).personId;
  if (typeof personId !== "string" || !getPerson(personId)) return PERSON_NOT_FOUND;

  const next = nextRentInstallment(await getHistory(personId, deps.simulation));
  if (!next) return fail(409, "no_rent_history", "No hay un arriendo para pagar.");
  if (!next.payable) return fail(409, "rent_already_paid", "Ya pagaste el arriendo de este mes.");
  const { lastRent, dueDate } = next;

  const transaction: RentTransaction = {
    id: `${personId}-${dueDate.slice(0, 7)}-rent-simulated`,
    personId,
    date: DEMO_AS_OF,
    direction: "out",
    amount: lastRent.amount,
    currency: lastRent.currency,
    channel: "BRE_B",
    counterparty: lastRent.counterparty,
    category: "rent",
    dueDate,
  };
  if (copShortfall(await currentBalanceCOP(personId, deps.simulation), transaction.amount) > 0) return INSUFFICIENT_COP;
  // The store re-checks both rules atomically, so concurrent payments cannot discount twice.
  const added = await deps.simulation.addRentPayment(transaction, seedBalanceCOP(personId));
  if (added === "already_paid") return fail(409, "rent_already_paid", "Ya pagaste el arriendo de este mes.");
  if (added === "insufficient_funds") return INSUFFICIENT_COP;
  return {
    status: 201,
    body: {
      transaction,
      metrics: await currentMetrics(personId, deps.simulation),
      balanceCOP: await currentBalanceCOP(personId, deps.simulation),
    },
  };
}

const INSUFFICIENT_COP = fail(409, "insufficient_cop_balance", "No tienes saldo suficiente en pesos para pagar el arriendo.");

function seedBalanceCOP(personId: string): number {
  return getBalances(personId)?.COP ?? 0;
}

/** Seed COP balance minus the simulated rent payments; `POST /api/demo/reset` restores it. */
async function currentBalanceCOP(personId: string, simulation: SimulationStore): Promise<number> {
  return copBalanceAfterPayments(seedBalanceCOP(personId), await simulation.listPayments(personId));
}

/** What María's rent screen shows before she confirms a payment. Read-only. */
export async function getRentOverview(personId: string, simulation: SimulationStore = getSimulationStore()): Promise<RentOverview | ApiError> {
  if (!getPerson(personId)) return PERSON_NOT_FOUND.body;
  const history = await getHistory(personId, simulation);
  const next = nextRentInstallment(history);
  if (!next) return fail(409, "no_rent_history", "No hay un arriendo para pagar.").body;
  const balanceCOP = await currentBalanceCOP(personId, simulation);
  return {
    amountCOP: next.lastRent.amount,
    counterparty: next.lastRent.counterparty,
    channel: "BRE_B",
    dueDate: next.dueDate,
    payable: next.payable,
    onTimePayments: calculateMetrics(history, DEMO_AS_OF).onTimePayments,
    balanceCOP,
    shortfallCOP: next.payable ? copShortfall(balanceCOP, next.lastRent.amount) : 0,
  };
}

/** The home balance card: the seed USD balance split by the current reserve. Read-only. */
export async function getBalanceBreakdown(personId: string, simulation: SimulationStore = getSimulationStore()): Promise<BalanceBreakdown | ApiError> {
  if (!getPerson(personId)) return PERSON_NOT_FOUND.body;
  return balanceBreakdown(getBalances(personId)?.USD ?? 0, await simulation.getReserve(personId));
}

/**
 * What the reserve screen shows before she confirms an operation. Read-only.
 * The rent is fixed to the demo's new lease (the same as the last rent paid), so the
 * reserve matches the bond; the person cannot edit it.
 */
export async function getReserveOverview(personId: string, simulation: SimulationStore = getSimulationStore()): Promise<ReserveOverview | ApiError> {
  if (!getPerson(personId)) return PERSON_NOT_FOUND.body;
  const history = await getHistory(personId, simulation);
  const next = nextRentInstallment(history);
  if (!next) return fail(409, "no_rent_history", "No hay un arriendo para calcular la reserva.").body;
  const { level } = calculateMetrics(history, DEMO_AS_OF);
  const rentCOP = next.lastRent.amount;
  const reserve = await simulation.getReserve(personId);
  const remainingCents = reserve?.status === "building" ? Math.max(0, toCents(reserve.targetUSD) - toCents(reserve.savedUSD)) : 0;
  const plan = { rentCOP, months: reserveMonths(level), targetUSD: reserveTargetUSD(rentCOP, level) };
  const balanceUSD = getBalances(personId)?.USD ?? 0;
  // The same caps as `contribute`: never past the target nor past the USD balance not set aside yet.
  const freeCents = reserve?.status === "building" ? Math.max(0, toCents(balanceUSD) - toCents(reserve.savedUSD)) : 0;
  // Contributions are capped by the USD balance, so the whole target must fit in it.
  const targetUSD = reserve && reserve.status !== "released" ? reserve.targetUSD : plan.targetUSD;
  return {
    reserve,
    plan,
    balanceUSD,
    remainingUSD: remainingCents / 100,
    contributableUSD: Math.min(remainingCents, freeCents) / 100,
    shortfallUSD: Math.max(0, toCents(targetUSD) - toCents(balanceUSD)) / 100,
  };
}

/**
 * Clears the simulated state (reserves, bonds, rent payments, certificates and codes) so
 * the demo can run again without restarting the server. Outside `DEMO_MODE=true` the
 * route does not exist: 404.
 */
export async function resetDemo(deps: ServiceDeps, env: Readonly<Record<string, string | undefined>> = process.env): Promise<ServiceResult<DemoResetResponse>> {
  if (!isDemoMode(env)) return fail(404, "not_found", "Esta ruta no existe.");
  await Promise.all([deps.certificates.reset(), deps.simulation.reset()]);
  return { status: 200, body: { ok: true } };
}
