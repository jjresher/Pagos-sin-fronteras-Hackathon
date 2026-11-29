import { generateKeyPairSync } from "node:crypto";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { POST } from "../../app/api/demo/reset/route";
import { loadSigningKeys, type SigningKeys } from "../../lib/certificate";
import { createCertificate, openCertificate } from "../../lib/certificate-service";
import type { ServiceDeps } from "../../lib/service";
import { getRentOverview, getReserve, issueBond, payRent, resetDemo, updateReserve } from "../../lib/simulation-service";
import {
  MemoryCertificateStore, MemorySimulationStore, UpstashCertificateStore, UpstashSimulationStore,
} from "../../lib/store";
import type { CertificateCreateResponse } from "../../lib/types";
import { fakeRedis } from "./fake-redis";

const NOW = Date.parse("2026-11-28T12:00:00.000Z");
const RENT = 2000000;
const DEMO = { DEMO_MODE: "true" };

let keys: SigningKeys;

beforeAll(async () => {
  const { privateKey, publicKey } = generateKeyPairSync("ec", { namedCurve: "P-256" });
  keys = await loadSigningKeys({
    CERT_PRIVATE_KEY_PEM: privateKey.export({ type: "pkcs8", format: "pem" }).toString(),
    CERT_PUBLIC_KEY_PEM: publicKey.export({ type: "spki", format: "pem" }).toString(),
  });
});

afterEach(() => {
  vi.unstubAllEnvs();
});

const backends: Array<[string, () => Pick<ServiceDeps, "certificates" | "simulation">]> = [
  ["memory", () => ({ certificates: new MemoryCertificateStore(), simulation: new MemorySimulationStore() })],
  ["Upstash", () => {
    const redis = fakeRedis();
    return { certificates: new UpstashCertificateStore(redis), simulation: new UpstashSimulationStore(redis) };
  }],
];

/** María's whole money flow: share, reserve, lock, bond and pay the rent. */
async function runMariaFlow(deps: ServiceDeps): Promise<CertificateCreateResponse> {
  const certificate = (await createCertificate({ personId: "maria", scope: ["level"] }, deps)).body as CertificateCreateResponse;
  expect((await updateReserve("maria", { action: "create", rentCOP: RENT }, deps)).status).toBe(201);
  expect((await updateReserve("maria", { action: "contribute", amountUSD: 500 }, deps)).status).toBe(200);
  expect((await updateReserve("maria", { action: "lock" }, deps)).status).toBe(200);
  expect((await issueBond({ jti: certificate.jti, rentCOP: RENT }, deps)).status).toBe(201);
  const paid = await payRent({ personId: "maria" }, deps);
  expect(paid.status).toBe(201);
  expect(paid.body).toMatchObject({ metrics: { onTimePayments: { total: 37, onTime: 37 } }, balanceCOP: 0 });
  return certificate;
}

/** Simón's flow: share, start the reserve, put in his whole USD balance, fail to complete it, fail to pay the rent in pesos. */
async function runSimonFlow(deps: ServiceDeps): Promise<CertificateCreateResponse> {
  const certificate = (await createCertificate({ personId: "simon", scope: ["level", "onTimePayments"] }, deps)).body as CertificateCreateResponse;
  expect((await updateReserve("simon", { action: "create", rentCOP: RENT }, deps)).status).toBe(201);
  expect((await updateReserve("simon", { action: "contribute", amountUSD: 300 }, deps)).status).toBe(200);
  expect(await updateReserve("simon", { action: "contribute", amountUSD: 1200 }, deps)).toMatchObject({ status: 400, body: { error: { code: "insufficient_balance" } } });
  expect(await updateReserve("simon", { action: "lock" }, deps)).toMatchObject({ status: 409, body: { error: { code: "reserve_incomplete" } } });
  expect(await issueBond({ jti: certificate.jti, rentCOP: RENT }, deps)).toMatchObject({ status: 409, body: { error: { code: "reserve_not_locked" } } });
  expect(await payRent({ personId: "simon" }, deps)).toMatchObject({ status: 409, body: { error: { code: "insufficient_cop_balance" } } });
  expect(await getRentOverview("simon", deps.simulation)).toMatchObject({ payable: true, balanceCOP: 500000, shortfallCOP: 1500000, onTimePayments: { total: 36, onTime: 30 } });
  return certificate;
}

describe.each(backends)("demo reset with the %s store", (_name, makeStores) => {
  it("clears both profiles, so María's and Simón's stories can run again", async () => {
    const deps: ServiceDeps = { ...makeStores(), keys: async () => keys, now: () => NOW };
    await runMariaFlow(deps);
    const simonCertificate = await runSimonFlow(deps);

    await resetDemo(deps, DEMO);

    for (const personId of ["maria", "simon"]) expect((await getReserve(personId, deps)).status).toBe(404);
    expect(await getRentOverview("simon", deps.simulation)).toMatchObject({ payable: true, onTimePayments: { total: 36, onTime: 30 } });
    expect((await openCertificate({ accessCode: simonCertificate.accessCode }, deps)).status).toBe(404);
    await runMariaFlow(deps);
    await runSimonFlow(deps);
  });

  it("lets María create the reserve and pay the rent again", async () => {
    const deps: ServiceDeps = { ...makeStores(), keys: async () => keys, now: () => NOW };
    const certificate = await runMariaFlow(deps);
    expect((await payRent({ personId: "maria" }, deps)).status).toBe(409);
    expect((await updateReserve("maria", { action: "create", rentCOP: RENT }, deps)).status).toBe(409);

    expect(await resetDemo(deps, DEMO)).toEqual({ status: 200, body: { ok: true } });

    expect((await getReserve("maria", deps)).status).toBe(404);
    expect(await getRentOverview("maria", deps.simulation)).toMatchObject({ payable: true, balanceCOP: RENT, shortfallCOP: 0, onTimePayments: { total: 36, onTime: 36 } });
    expect((await openCertificate({ accessCode: certificate.accessCode }, deps)).status).toBe(404);
    await runMariaFlow(deps);
  });
});

describe("demo reset in Redis", () => {
  it("deletes only the project's keys, across several SCAN pages", async () => {
    const redis = fakeRedis();
    const deps: ServiceDeps = {
      certificates: new UpstashCertificateStore(redis),
      simulation: new UpstashSimulationStore(redis),
      keys: async () => keys,
      now: () => NOW,
    };
    for (let index = 0; index < 250; index += 1) await redis.set(`fianza:sim:reserve:p${index}`, { index });
    await redis.set("other-app:session", "keep");
    await redis.set("fianza", "keep");
    await runMariaFlow(deps);

    await resetDemo(deps, DEMO);

    expect(await redis.get("fianza:sim:reserve:p249")).toBeNull();
    expect(await redis.get("fianza:sim:reserve:maria")).toBeNull();
    expect(await redis.lrange("fianza:sim:payments:maria", 0, -1)).toEqual([]);
    expect(await redis.get("fianza:sim:spent-cop:maria")).toBeNull();
    expect(await redis.get("other-app:session")).toBe("keep");
    expect(await redis.get("fianza")).toBe("keep");
  });
});

describe("POST /api/demo/reset", () => {
  it.each([undefined, "false", "1", "TRUE"])("responds 404 with the uniform error when DEMO_MODE is %s", async (value) => {
    const deps: ServiceDeps = { ...backends[0][1](), keys: async () => keys, now: () => NOW };
    await runMariaFlow(deps);
    const env = value === undefined ? {} : { DEMO_MODE: value };
    expect(await resetDemo(deps, env)).toEqual({ status: 404, body: { error: { code: "not_found", message: "Esta ruta no existe." } } });
    // Nothing was cleared.
    expect((await getReserve("maria", deps)).status).toBe(200);
  });

  it("the route handler answers 404 outside demo mode and 200 in it", async () => {
    vi.stubEnv("UPSTASH_REDIS_REST_URL", "");
    vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "");
    vi.stubEnv("DEMO_MODE", "false");
    const closed = await POST();
    expect(closed.status).toBe(404);
    expect(await closed.json()).toEqual({ error: { code: "not_found", message: "Esta ruta no existe." } });

    vi.stubEnv("DEMO_MODE", "true");
    const open = await POST();
    expect(open.status).toBe(200);
    expect(await open.json()).toEqual({ ok: true });
  });
});
