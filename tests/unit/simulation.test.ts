import { generateKeyPairSync } from "node:crypto";
import { beforeAll, describe, expect, it } from "vitest";
import { loadSigningKeys, type SigningKeys } from "../../lib/certificate";
import { createCertificate, openCertificate, revokeCertificate } from "../../lib/certificate-service";
import { verifyCertificate } from "../../lib/certificate";
import { getBalances, getHistory } from "../../lib/data/source";
import { DEMO_AS_OF } from "../../lib/rules";
import type { ServiceDeps } from "../../lib/service";
import {
  getBalanceBreakdown, getPersonMetrics, getRentOverview, getReserve, getReserveOverview, issueBond, payRent, updateReserve,
} from "../../lib/simulation-service";
import {
  getSimulationStore, MemoryCertificateStore, MemorySimulationStore, UpstashCertificateStore,
  UpstashSimulationStore, type SimulationStore,
} from "../../lib/store";
import type { Bond, CertificateCreateResponse, Metrics, RentPayResponse, Reserve, ReserveOverview } from "../../lib/types";
import { fakeRedis } from "./fake-redis";

const NOW = Date.parse("2026-11-28T12:00:00.000Z");
const DAY_MS = 86400 * 1000;
const RENT = 2000000;

let keys: SigningKeys;

beforeAll(async () => {
  const { privateKey, publicKey } = generateKeyPairSync("ec", { namedCurve: "P-256" });
  keys = await loadSigningKeys({
    CERT_PRIVATE_KEY_PEM: privateKey.export({ type: "pkcs8", format: "pem" }).toString(),
    CERT_PUBLIC_KEY_PEM: publicKey.export({ type: "spki", format: "pem" }).toString(),
  });
});

function makeDeps(overrides: Partial<ServiceDeps> = {}): ServiceDeps {
  return {
    certificates: new MemoryCertificateStore(),
    simulation: new MemorySimulationStore(),
    keys: async () => keys,
    now: () => NOW,
    ...overrides,
  };
}

async function share(deps: ServiceDeps, scope: Array<keyof Metrics> = ["level", "monthlyIncomeRangeCOP"]): Promise<CertificateCreateResponse> {
  const result = await createCertificate({ personId: "maria", scope }, deps);
  expect(result.status).toBe(201);
  return result.body as CertificateCreateResponse;
}

async function reserveAction(deps: ServiceDeps, action: string, extra: Record<string, unknown> = {}, personId = "maria") {
  return updateReserve(personId, { action, ...extra }, deps);
}

async function lockMariaReserve(deps: ServiceDeps): Promise<void> {
  expect((await reserveAction(deps, "create", { rentCOP: RENT })).status).toBe(201);
  expect((await reserveAction(deps, "contribute", { amountUSD: 500 })).status).toBe(200);
  expect((await reserveAction(deps, "lock")).status).toBe(200);
}

describe("reserve", () => {
  it("sizes the reserve by level: María 1 canon = US$500, Simón 3 = US$1.500", async () => {
    const deps = makeDeps();
    expect(await reserveAction(deps, "create", { rentCOP: RENT })).toEqual({
      status: 201,
      body: { personId: "maria", rentCOP: RENT, months: 1, targetUSD: 500, savedUSD: 0, status: "building" },
    });
    expect((await reserveAction(deps, "create", { rentCOP: RENT }, "simon")).body).toMatchObject({ months: 3, targetUSD: 1500 });
    expect((await getReserve("maria", deps)).body).toMatchObject({ targetUSD: 500, status: "building" });
  });

  it("walks the valid transitions: create, contribute, lock, release, create again", async () => {
    const deps = makeDeps();
    await reserveAction(deps, "create", { rentCOP: RENT });
    expect((await reserveAction(deps, "contribute", { amountUSD: 200 })).body).toMatchObject({ savedUSD: 200 });
    expect((await reserveAction(deps, "contribute", { amountUSD: 300 })).body).toMatchObject({ savedUSD: 500 });
    expect((await reserveAction(deps, "lock")).body).toMatchObject({ status: "locked" });
    expect((await reserveAction(deps, "release")).body).toMatchObject({ status: "released" });
    expect((await reserveAction(deps, "create", { rentCOP: RENT })).status).toBe(201);
  });

  it("rejects invalid transitions", async () => {
    const deps = makeDeps();
    expect(await getReserve("maria", deps)).toMatchObject({ status: 404, body: { error: { code: "reserve_not_found" } } });
    expect(await reserveAction(deps, "contribute", { amountUSD: 10 })).toMatchObject({ status: 404 });
    expect(await reserveAction(deps, "lock")).toMatchObject({ status: 404 });

    await reserveAction(deps, "create", { rentCOP: RENT });
    expect(await reserveAction(deps, "create", { rentCOP: RENT })).toMatchObject({ status: 409, body: { error: { code: "reserve_exists" } } });
    expect(await reserveAction(deps, "release")).toMatchObject({ status: 409, body: { error: { code: "invalid_transition" } } });
    expect(await reserveAction(deps, "lock")).toMatchObject({ status: 409, body: { error: { code: "reserve_incomplete" } } });

    await reserveAction(deps, "contribute", { amountUSD: 500 });
    await reserveAction(deps, "lock");
    expect(await reserveAction(deps, "contribute", { amountUSD: 1 })).toMatchObject({ status: 409, body: { error: { code: "invalid_transition" } } });
    expect(await reserveAction(deps, "lock")).toMatchObject({ status: 409, body: { error: { code: "invalid_transition" } } });
    expect(await reserveAction(deps, "create", { rentCOP: RENT })).toMatchObject({ status: 409 });
  });

  it("never lets contributions exceed the target or the USD balance", async () => {
    const deps = makeDeps();
    await reserveAction(deps, "create", { rentCOP: RENT });
    await reserveAction(deps, "contribute", { amountUSD: 450 });
    expect(await reserveAction(deps, "contribute", { amountUSD: 50.01 })).toMatchObject({ status: 400, body: { error: { code: "exceeds_target" } } });
    expect((await getReserve("maria", deps)).body).toMatchObject({ savedUSD: 450 });

    // Simón needs US$1.500 but only has US$300: he can start the reserve, not complete or lock it.
    await reserveAction(deps, "create", { rentCOP: RENT }, "simon");
    expect((await reserveAction(deps, "contribute", { amountUSD: 300 }, "simon")).status).toBe(200);
    expect(await reserveAction(deps, "contribute", { amountUSD: 1 }, "simon")).toMatchObject({ status: 400, body: { error: { code: "insufficient_balance" } } });
    expect(await reserveAction(deps, "lock", {}, "simon")).toMatchObject({ status: 409, body: { error: { code: "reserve_incomplete" } } });
  });

  it("adds cents exactly", async () => {
    const deps = makeDeps();
    await reserveAction(deps, "create", { rentCOP: RENT });
    for (const amount of [0.1, 0.2, 499.7]) await reserveAction(deps, "contribute", { amountUSD: amount });
    expect((await getReserve("maria", deps)).body).toMatchObject({ savedUSD: 500 });
    expect((await reserveAction(deps, "lock")).body).toMatchObject({ status: "locked" });
  });

  it("validates the input", async () => {
    const deps = makeDeps();
    expect(await reserveAction(deps, "create", { rentCOP: RENT }, "nadie")).toMatchObject({ status: 404, body: { error: { code: "person_not_found" } } });
    expect(await reserveAction(deps, "withdraw")).toMatchObject({ status: 400, body: { error: { code: "invalid_action" } } });
    expect(await updateReserve("maria", null, deps)).toMatchObject({ status: 400 });
    for (const rentCOP of [0, -1, 1.5, "2000000", undefined]) {
      expect(await reserveAction(deps, "create", { rentCOP })).toMatchObject({ status: 400, body: { error: { code: "invalid_rent" } } });
    }
    await reserveAction(deps, "create", { rentCOP: RENT });
    for (const amountUSD of [0, -5, Number.NaN, Number.POSITIVE_INFINITY, "10", 0.001]) {
      expect(await reserveAction(deps, "contribute", { amountUSD })).toMatchObject({ status: 400, body: { error: { code: "invalid_amount" } } });
    }
  });
});

describe("bond", () => {
  it("issues María's bond at 2 % = $40.000 once the reserve is locked", async () => {
    const deps = makeDeps();
    const certificate = await share(deps);
    await lockMariaReserve(deps);
    const result = await issueBond({ jti: certificate.jti, rentCOP: RENT }, deps);
    expect(result.status).toBe(201);
    expect(result.body).toMatchObject({ certJti: certificate.jti, rentCOP: RENT, monthlyFeeCOP: 40000, monthlyFeePct: 2, status: "issued" });
  });

  it("fills monthlyFeePct on a bond stored before the field existed", async () => {
    const deps = makeDeps();
    const certificate = await share(deps);
    await lockMariaReserve(deps);
    const legacy = { id: "legacy", certJti: certificate.jti, rentCOP: RENT, monthlyFeeCOP: 40000, status: "issued" } as Bond;
    await deps.simulation.issueBond(legacy);
    const result = await issueBond({ jti: certificate.jti, rentCOP: RENT }, deps);
    expect(result.status).toBe(200);
    expect(result.body).toMatchObject({ id: "legacy", monthlyFeePct: 2 });
  });

  it("works after the access code was used, since the insurer keeps the jti", async () => {
    const deps = makeDeps();
    const certificate = await share(deps);
    expect((await openCertificate({ accessCode: certificate.accessCode }, deps)).status).toBe(200);
    await lockMariaReserve(deps);
    expect((await issueBond({ jti: certificate.jti, rentCOP: RENT }, deps)).status).toBe(201);
  });

  it("never issues twice for the same certificate, even concurrently", async () => {
    const deps = makeDeps();
    const certificate = await share(deps);
    await lockMariaReserve(deps);
    const results = await Promise.all(Array.from({ length: 5 }, () => issueBond({ jti: certificate.jti, rentCOP: RENT }, deps)));
    expect(results.filter((result) => result.status === 201)).toHaveLength(1);
    expect(new Set(results.map((result) => (result.body as Bond).id)).size).toBe(1);
  });

  it("requires a locked reserve for the same rent", async () => {
    const deps = makeDeps();
    const certificate = await share(deps);
    expect(await issueBond({ jti: certificate.jti, rentCOP: RENT }, deps)).toMatchObject({ status: 409, body: { error: { code: "reserve_not_locked" } } });
    await reserveAction(deps, "create", { rentCOP: RENT });
    await reserveAction(deps, "contribute", { amountUSD: 500 });
    expect(await issueBond({ jti: certificate.jti, rentCOP: RENT }, deps)).toMatchObject({ status: 409, body: { error: { code: "reserve_not_locked" } } });
    await reserveAction(deps, "lock");
    expect(await issueBond({ jti: certificate.jti, rentCOP: 2500000 }, deps)).toMatchObject({ status: 400, body: { error: { code: "rent_mismatch" } } });
  });

  it("requires the level to be shared", async () => {
    const deps = makeDeps();
    const certificate = await share(deps, ["monthlyIncomeRangeCOP"]);
    await lockMariaReserve(deps);
    expect(await issueBond({ jti: certificate.jti, rentCOP: RENT }, deps)).toMatchObject({ status: 403, body: { error: { code: "level_not_authorized" } } });
  });

  it("rejects unknown, revoked, expired and tampered certificates", async () => {
    const deps = makeDeps();
    await lockMariaReserve(deps);
    expect(await issueBond({ jti: "unknown", rentCOP: RENT }, deps)).toMatchObject({ status: 404, body: { error: { code: "certificate_not_found" } } });

    const revoked = await share(deps);
    await revokeCertificate(revoked.jti, deps);
    expect(await issueBond({ jti: revoked.jti, rentCOP: RENT }, deps)).toMatchObject({ status: 403, body: { error: { code: "certificate_revoked" } } });

    const expiring = await share(deps);
    const later = { ...deps, now: () => NOW + 7 * DAY_MS };
    expect(await issueBond({ jti: expiring.jti, rentCOP: RENT }, later)).toMatchObject({ status: 403, body: { error: { code: "certificate_expired" } } });

    const genuine = await share(deps);
    const [header, payload, signature] = genuine.token.split(".");
    const claims = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    claims.jti = "forged";
    const forged = [header, Buffer.from(JSON.stringify(claims)).toString("base64url"), signature].join(".");
    await deps.certificates.create({ jti: "forged", accessCode: "FORGED", token: forged, expiresAt: claims.exp });
    expect(await issueBond({ jti: "forged", rentCOP: RENT }, deps)).toMatchObject({ status: 403, body: { error: { code: "certificate_tampered" } } });
  });

  it("validates the input", async () => {
    const deps = makeDeps();
    expect(await issueBond(null, deps)).toMatchObject({ status: 400, body: { error: { code: "invalid_request" } } });
    expect(await issueBond({ jti: "x", rentCOP: "2000000" }, deps)).toMatchObject({ status: 400, body: { error: { code: "invalid_rent" } } });
  });
});

describe("balance breakdown", () => {
  it("follows María's reserve through every state without changing the seed balance", async () => {
    const deps = makeDeps();
    const breakdown = () => getBalanceBreakdown("maria", deps.simulation);
    expect(await breakdown()).toEqual({ totalUSD: 500, setAsideUSD: 0, lockedUSD: 0, availableUSD: 500 });
    await reserveAction(deps, "create", { rentCOP: RENT });
    expect(await breakdown()).toEqual({ totalUSD: 500, setAsideUSD: 0, lockedUSD: 0, availableUSD: 500 });
    await reserveAction(deps, "contribute", { amountUSD: 200 });
    expect(await breakdown()).toEqual({ totalUSD: 500, setAsideUSD: 200, lockedUSD: 0, availableUSD: 300 });
    await reserveAction(deps, "contribute", { amountUSD: 300 });
    expect(await breakdown()).toEqual({ totalUSD: 500, setAsideUSD: 500, lockedUSD: 0, availableUSD: 0 });
    await reserveAction(deps, "lock");
    expect(await breakdown()).toEqual({ totalUSD: 500, setAsideUSD: 0, lockedUSD: 500, availableUSD: 0 });
    await reserveAction(deps, "release");
    expect(await breakdown()).toEqual({ totalUSD: 500, setAsideUSD: 0, lockedUSD: 0, availableUSD: 500 });
    expect(getBalances("maria")).toEqual({ USD: 500, COP: 2000000 });
  });

  it("sets aside Simón's whole balance, and rejects unknown people", async () => {
    const deps = makeDeps();
    await reserveAction(deps, "create", { rentCOP: RENT }, "simon");
    await reserveAction(deps, "contribute", { amountUSD: 300 }, "simon");
    expect(await getBalanceBreakdown("simon", deps.simulation)).toEqual({ totalUSD: 300, setAsideUSD: 300, lockedUSD: 0, availableUSD: 0 });
    expect(await getBalanceBreakdown("nadie", deps.simulation)).toMatchObject({ error: { code: "person_not_found" } });
  });
});

describe("rent payment", () => {
  it("pays December by Bre-B on the demo date and adds an on-time payment to the metrics", async () => {
    const deps = makeDeps();
    const before = (await getPersonMetrics("maria", deps.simulation)) as Metrics;
    expect(before.onTimePayments).toEqual({ total: 36, onTime: 36 });

    const result = await payRent({ personId: "maria" }, deps);
    expect(result.status).toBe(201);
    const { transaction, metrics } = result.body as RentPayResponse;
    expect(transaction).toMatchObject({
      personId: "maria", date: DEMO_AS_OF, direction: "out", amount: RENT, currency: "COP",
      channel: "BRE_B", category: "rent", dueDate: "2026-12-05",
    });
    expect(metrics.onTimePayments).toEqual({ total: 37, onTime: 37 });
    expect(metrics.level).toBe("high");
    expect(await getPersonMetrics("maria", deps.simulation)).toEqual(metrics);
  });

  it("María pays with her pesos even with her dollars locked, and ends at $0 COP", async () => {
    const deps = makeDeps();
    await lockMariaReserve(deps);
    const result = await payRent({ personId: "maria" }, deps);
    expect(result.status).toBe(201);
    expect((result.body as RentPayResponse).balanceCOP).toBe(0);
    expect(await getRentOverview("maria", deps.simulation)).toMatchObject({ balanceCOP: 0, shortfallCOP: 0, payable: false });
    // Dollars and the reserve stay as they were; the seed does not change.
    expect(await getBalanceBreakdown("maria", deps.simulation)).toEqual({ totalUSD: 500, setAsideUSD: 0, lockedUSD: 500, availableUSD: 0 });
    expect(((await getReserve("maria", deps)).body as Reserve)).toMatchObject({ status: "locked", savedUSD: 500 });
    expect(getBalances("maria")).toEqual({ USD: 500, COP: RENT });
  });

  it("Simón lacks $1.500.000 COP: 409 insufficient_cop_balance, no new transaction, same metrics", async () => {
    const deps = makeDeps();
    const before = await getPersonMetrics("simon", deps.simulation);
    const historyBefore = await getHistory("simon", deps.simulation);
    expect(await getRentOverview("simon", deps.simulation)).toMatchObject({ payable: true, balanceCOP: 500000, shortfallCOP: 1500000 });

    expect(await payRent({ personId: "simon" }, deps)).toEqual({
      status: 409, body: { error: { code: "insufficient_cop_balance", message: "No tienes saldo suficiente en pesos para pagar el arriendo." } },
    });
    expect(await getHistory("simon", deps.simulation)).toEqual(historyBefore);
    expect(await deps.simulation.listPayments("simon")).toEqual([]);
    expect(await getPersonMetrics("simon", deps.simulation)).toEqual(before);
    expect(await getRentOverview("simon", deps.simulation)).toMatchObject({ payable: true, balanceCOP: 500000, shortfallCOP: 1500000 });
  });

  it.each([
    ["memory", () => new MemorySimulationStore()],
    ["Upstash", () => new UpstashSimulationStore(fakeRedis())],
  ] as const)("concurrent payments discount the COP balance once (%s)", async (_name, makeStore) => {
    const deps = makeDeps({ simulation: makeStore() });
    const results = await Promise.all(Array.from({ length: 5 }, () => payRent({ personId: "maria" }, deps)));
    expect(results.filter((result) => result.status === 201)).toHaveLength(1);
    expect(results.filter((result) => result.status === 409)).toHaveLength(4);
    expect(await deps.simulation.listPayments("maria")).toHaveLength(1);
    expect(await getRentOverview("maria", deps.simulation)).toMatchObject({ balanceCOP: 0 });
  });

  it("the store refuses a payment that would spend more pesos than the limit, atomically", async () => {
    for (const store of [new MemorySimulationStore(), new UpstashSimulationStore(fakeRedis())]) {
      const rent = (dueDate: string) => ({
        id: `x-${dueDate}`, personId: "x", date: DEMO_AS_OF, direction: "out" as const, amount: RENT, currency: "COP" as const,
        channel: "BRE_B" as const, counterparty: "Inmobiliaria", category: "rent" as const, dueDate,
      });
      // Two different installments race for the same $2.000.000: only one fits.
      const dueDates = ["2026-12-05", "2027-01-05"];
      const results = await Promise.all(dueDates.map((dueDate) => store.addRentPayment(rent(dueDate), RENT)));
      expect([...results].sort()).toEqual(["added", "insufficient_funds"]);
      expect(await store.listPayments("x")).toHaveLength(1);
      // The refused installment was not marked as paid: with enough pesos it goes through.
      const refused = dueDates[results.indexOf("insufficient_funds")];
      expect(await store.addRentPayment(rent(refused), RENT * 2)).toBe("added");
      expect(await store.addRentPayment(rent(refused), RENT * 3)).toBe("already_paid");
    }
  });

  it("is reflected in a certificate generated afterwards", async () => {
    const deps = makeDeps();
    await payRent({ personId: "maria" }, deps);
    const certificate = await share(deps, ["onTimePayments"]);
    const claims = await verifyCertificate(certificate.token, keys.publicKey);
    expect(claims?.metrics.onTimePayments).toEqual({ total: 37, onTime: 37 });
  });

  it("pays only once per month, even concurrently", async () => {
    const deps = makeDeps();
    const results = await Promise.all(Array.from({ length: 5 }, () => payRent({ personId: "maria" }, deps)));
    expect(results.filter((result) => result.status === 201)).toHaveLength(1);
    expect(results.filter((result) => result.status === 409)).toHaveLength(4);
    expect(await payRent({ personId: "maria" }, deps)).toMatchObject({ status: 409, body: { error: { code: "rent_already_paid" } } });
    expect((await getHistory("maria", deps.simulation)).filter((item) => item.dueDate === "2026-12-05")).toHaveLength(1);
  });

  it("keeps each person's history separate and validates the input", async () => {
    const deps = makeDeps();
    const simonBefore = await getPersonMetrics("simon", deps.simulation);
    await payRent({ personId: "maria" }, deps);
    expect(await getPersonMetrics("simon", deps.simulation)).toEqual(simonBefore);
    expect(await payRent({ personId: "nadie" }, deps)).toMatchObject({ status: 404 });
    expect(await payRent(null, deps)).toMatchObject({ status: 404 });
  });
});

describe("María's screen overviews", () => {
  it("plans María's reserve from her current rent and level, and tracks what is missing", async () => {
    const deps = makeDeps();
    expect(await getReserveOverview("maria", deps.simulation)).toEqual({
      reserve: null, plan: { rentCOP: RENT, months: 1, targetUSD: 500 }, balanceUSD: 500, remainingUSD: 0, shortfallUSD: 0, contributableUSD: 0,
    });

    await reserveAction(deps, "create", { rentCOP: RENT });
    expect(await getReserveOverview("maria", deps.simulation)).toMatchObject({ reserve: { status: "building", savedUSD: 0 }, remainingUSD: 500, contributableUSD: 500 });
    await reserveAction(deps, "contribute", { amountUSD: 120.1 });
    expect(await getReserveOverview("maria", deps.simulation)).toMatchObject({ remainingUSD: 379.9, contributableUSD: 379.9 });
    await reserveAction(deps, "contribute", { amountUSD: 379.9 });
    expect(await getReserveOverview("maria", deps.simulation)).toMatchObject({ reserve: { savedUSD: 500 }, remainingUSD: 0, contributableUSD: 0 });
    await reserveAction(deps, "lock");
    expect(await getReserveOverview("maria", deps.simulation)).toMatchObject({ reserve: { status: "locked" }, remainingUSD: 0, contributableUSD: 0 });
  });

  it("offers exactly what the contribute rule accepts, so the offered amount never fails", async () => {
    const deps = makeDeps();
    await reserveAction(deps, "create", { rentCOP: RENT }, "simon");
    const { contributableUSD } = await getReserveOverview("simon", deps.simulation) as ReserveOverview;
    // One cent more than the offer breaks the balance cap; the offer itself goes through.
    expect(await reserveAction(deps, "contribute", { amountUSD: contributableUSD + 0.01 }, "simon")).toMatchObject({ status: 400, body: { error: { code: "insufficient_balance" } } });
    expect((await reserveAction(deps, "contribute", { amountUSD: contributableUSD }, "simon")).status).toBe(200);
    expect(await reserveAction(deps, "contribute", { amountUSD: 0.01 }, "simon")).toMatchObject({ status: 400, body: { error: { code: "insufficient_balance" } } });
    expect(await reserveAction(deps, "contribute", { amountUSD: 1500 }, "simon")).toMatchObject({ status: 400, body: { error: { code: "exceeds_target" } } });
  });

  it("sizes Simón's plan by his low level, above his USD balance", async () => {
    const deps = makeDeps();
    expect(await getReserveOverview("simon", deps.simulation)).toEqual({
      reserve: null, plan: { rentCOP: RENT, months: 3, targetUSD: 1500 }, balanceUSD: 300, remainingUSD: 0, shortfallUSD: 1200, contributableUSD: 0,
    });
    await reserveAction(deps, "create", { rentCOP: RENT }, "simon");
    expect(await getReserveOverview("simon", deps.simulation)).toMatchObject({ reserve: { savedUSD: 0 }, remainingUSD: 1500, contributableUSD: 300 });
    await reserveAction(deps, "contribute", { amountUSD: 300 }, "simon");
    expect(await getReserveOverview("simon", deps.simulation)).toMatchObject({ reserve: { savedUSD: 300 }, remainingUSD: 1200, shortfallUSD: 1200, contributableUSD: 0 });
    expect(await reserveAction(deps, "lock", {}, "simon")).toMatchObject({ status: 409, body: { error: { code: "reserve_incomplete" } } });
  });

  it("shows the next rent installment and switches to up to date after paying", async () => {
    const deps = makeDeps();
    expect(await getRentOverview("maria", deps.simulation)).toEqual({
      amountCOP: RENT, counterparty: "Inmobiliaria", channel: "BRE_B", dueDate: "2026-12-05", payable: true,
      onTimePayments: { total: 36, onTime: 36 }, balanceCOP: RENT, shortfallCOP: 0,
    });
    await payRent({ personId: "maria" }, deps);
    expect(await getRentOverview("maria", deps.simulation)).toEqual({
      amountCOP: RENT, counterparty: "Inmobiliaria", channel: "BRE_B", dueDate: "2027-01-05", payable: false,
      onTimePayments: { total: 37, onTime: 37 }, balanceCOP: 0, shortfallCOP: 0,
    });
  });

  it("reports unknown people without reading anything", async () => {
    const deps = makeDeps();
    expect(await getReserveOverview("nadie", deps.simulation)).toEqual({ error: { code: "person_not_found", message: "No existe esta persona simulada." } });
    expect(await getRentOverview("nadie", deps.simulation)).toEqual({ error: { code: "person_not_found", message: "No existe esta persona simulada." } });
  });
});

describe("simulation stores", () => {
  it("runs reserve, bond and payment on the Upstash store", async () => {
    const redis = fakeRedis();
    const deps = makeDeps({ certificates: new UpstashCertificateStore(redis), simulation: new UpstashSimulationStore(redis) });
    const certificate = await share(deps);
    await lockMariaReserve(deps);
    expect(((await getReserve("maria", deps)).body as Reserve).status).toBe("locked");

    const [first, second] = await Promise.all([
      issueBond({ jti: certificate.jti, rentCOP: RENT }, deps),
      issueBond({ jti: certificate.jti, rentCOP: RENT }, deps),
    ]);
    expect([first.status, second.status].sort()).toEqual([200, 201]);
    expect((first.body as Bond).id).toBe((second.body as Bond).id);

    expect((await payRent({ personId: "maria" }, deps)).status).toBe(201);
    expect((await payRent({ personId: "maria" }, deps)).status).toBe(409);
    expect(((await getPersonMetrics("maria", deps.simulation)) as Metrics).onTimePayments.total).toBe(37);
  });

  it("uses memory without Upstash variables and Upstash with them", () => {
    const memory: SimulationStore = getSimulationStore({});
    expect(memory).toBeInstanceOf(MemorySimulationStore);
    expect(getSimulationStore({})).toBe(memory);
    expect(getSimulationStore({ UPSTASH_REDIS_REST_URL: "https://example.upstash.io", UPSTASH_REDIS_REST_TOKEN: "test" })).toBeInstanceOf(UpstashSimulationStore);
  });
});
