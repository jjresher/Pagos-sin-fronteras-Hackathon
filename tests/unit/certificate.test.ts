import { generateKeyPairSync } from "node:crypto";
import type { Redis } from "@upstash/redis";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import {
  CertificateConfigError, generateAccessCode, loadSigningKeys, normalizeAccessCode,
  normalizeScope, verifyCertificate, type SigningKeys,
} from "../../lib/certificate";
import {
  createCertificate, openCertificate, revokeCertificate, withDefaultDeps, type CertificateDeps,
} from "../../lib/certificate-service";
import { getTransactions } from "../../lib/data/source";
import { CERTIFICATE_VALID_DAYS } from "../../lib/rules";
import {
  getCertificateStore, MemoryCertificateStore, UpstashCertificateStore, type CertificateStore,
} from "../../lib/store";
import type { CertificateCreateResponse, CertificateOpenResponse } from "../../lib/types";

const NOW = Date.parse("2026-11-28T12:00:00.000Z");
const DAY_MS = 86400 * 1000;
const SCOPE = ["monthlyIncomeRangeCOP", "historyMonths", "onTimePayments", "level"] as const;

function pemPair() {
  const { privateKey, publicKey } = generateKeyPairSync("ec", { namedCurve: "P-256" });
  return {
    CERT_PRIVATE_KEY_PEM: privateKey.export({ type: "pkcs8", format: "pem" }).toString(),
    CERT_PUBLIC_KEY_PEM: publicKey.export({ type: "spki", format: "pem" }).toString(),
  };
}

let keys: SigningKeys;
let otherKeys: SigningKeys;

beforeAll(async () => {
  keys = await loadSigningKeys(pemPair());
  otherKeys = await loadSigningKeys(pemPair());
});

afterEach(() => {
  vi.unstubAllEnvs();
});

function makeDeps(store: CertificateStore = new MemoryCertificateStore(), now = NOW): CertificateDeps {
  return { store, keys, now: () => now };
}

async function share(deps: CertificateDeps, scope: readonly string[] = SCOPE): Promise<CertificateCreateResponse> {
  const result = await createCertificate({ personId: "maria", scope }, deps);
  expect(result.status).toBe(201);
  return result.body as CertificateCreateResponse;
}

async function open(deps: CertificateDeps, accessCode: string) {
  return openCertificate({ accessCode }, deps);
}

function openBody(result: { body: unknown }): CertificateOpenResponse {
  return result.body as CertificateOpenResponse;
}

describe("scope and access code helpers", () => {
  it("deduplicates the scope and rejects empty or unknown keys", () => {
    expect(normalizeScope(["level", "level", "historyMonths"])).toEqual(["level", "historyMonths"]);
    expect(normalizeScope([])).toBeNull();
    expect(normalizeScope(["level", "transactions"])).toBeNull();
    expect(normalizeScope(["__proto__"])).toBeNull();
    expect(normalizeScope("level")).toBeNull();
  });

  it("generates 6-character codes without 0, O, 1 or I", () => {
    for (let index = 0; index < 500; index += 1) {
      expect(generateAccessCode()).toMatch(/^[A-HJ-NP-Z2-9]{6}$/);
    }
  });

  it("normalizes what a person types", () => {
    expect(normalizeAccessCode(" ab2-c3d ")).toBe("AB2C3D");
    expect(normalizeAccessCode("")).toBeNull();
    expect(normalizeAccessCode(123)).toBeNull();
    expect(normalizeAccessCode("X".repeat(40))).toBeNull();
  });
});

describe("signing keys", () => {
  it("fails with a clear configuration error when the keys are missing", async () => {
    await expect(loadSigningKeys({})).rejects.toBeInstanceOf(CertificateConfigError);
    await expect(loadSigningKeys({ CERT_PRIVATE_KEY_PEM: "not a pem", CERT_PUBLIC_KEY_PEM: "nope" })).rejects.toBeInstanceOf(CertificateConfigError);
  });

  it("accepts PEM values with escaped newlines, as pasted in Vercel", async () => {
    const pair = pemPair();
    const escaped = {
      CERT_PRIVATE_KEY_PEM: pair.CERT_PRIVATE_KEY_PEM.replace(/\n/g, "\\n"),
      CERT_PUBLIC_KEY_PEM: pair.CERT_PUBLIC_KEY_PEM.replace(/\n/g, "\\n"),
    };
    await expect(loadSigningKeys(escaped)).resolves.toHaveProperty("publicKey");
  });

  it("answers 500 missing_signing_keys from the routes when the env has no keys", async () => {
    vi.stubEnv("CERT_PRIVATE_KEY_PEM", "");
    vi.stubEnv("CERT_PUBLIC_KEY_PEM", "");
    const result = await withDefaultDeps((deps) => createCertificate({ personId: "maria", scope: SCOPE }, deps));
    expect(result.status).toBe(500);
    expect(result.body).toMatchObject({ error: { code: "missing_signing_keys" } });
  });
});

describe("create certificate", () => {
  it("signs only the authorized metrics with a 7-day expiry", async () => {
    const deps = makeDeps();
    const created = await share(deps, ["level", "historyMonths"]);
    expect(created.accessCode).toMatch(/^[A-HJ-NP-Z2-9]{6}$/);
    expect(Date.parse(created.expiresAt)).toBe(NOW + CERTIFICATE_VALID_DAYS * DAY_MS);

    const claims = await verifyCertificate(created.token, keys.publicKey);
    expect(claims).toMatchObject({ jti: created.jti, sub: "maria", name: "María", country: "CO", scope: ["level", "historyMonths"] });
    expect(Object.keys(claims!.metrics).sort()).toEqual(["historyMonths", "level"]);
    expect(claims!.metrics.level).toBe("high");
  });

  it("rejects unknown people and invalid scopes", async () => {
    const deps = makeDeps();
    expect(await createCertificate({ personId: "nadie", scope: SCOPE }, deps)).toMatchObject({ status: 404, body: { error: { code: "person_not_found" } } });
    expect(await createCertificate({ personId: "maria", scope: [] }, deps)).toMatchObject({ status: 400, body: { error: { code: "invalid_scope" } } });
    expect(await createCertificate({ personId: "maria", scope: ["transactions"] }, deps)).toMatchObject({ status: 400 });
    expect(await createCertificate(null, deps)).toMatchObject({ status: 404 });
  });

  it("retries when a generated code is already taken", async () => {
    const store = new MemoryCertificateStore();
    const create = vi.spyOn(store, "create").mockResolvedValueOnce(false);
    const result = await createCertificate({ personId: "maria", scope: SCOPE }, makeDeps(store));
    expect(result.status).toBe(201);
    expect(create).toHaveBeenCalledTimes(2);
  });
});

describe("open certificate", () => {
  it("returns the verified claims for a valid code, without transactions", async () => {
    const deps = makeDeps();
    const created = await share(deps);
    const result = await open(deps, created.accessCode.toLowerCase());
    expect(result.status).toBe(200);
    const body = openBody(result);
    expect(body.valid).toBe(true);
    expect(body.reason).toBeUndefined();
    expect(body.claims?.scope).toEqual([...SCOPE]);
    expect(body.claims?.metrics).not.toHaveProperty("topClientSharePct");

    const serialized = JSON.stringify(result.body);
    expect(serialized).not.toContain("transactions");
    for (const transaction of getTransactions("maria")) {
      expect(serialized).not.toContain(transaction.counterparty);
      expect(serialized).not.toContain(transaction.id);
    }
  });

  it("rejects a token whose payload was altered", async () => {
    const store = new MemoryCertificateStore();
    const deps = makeDeps(store);
    const created = await share(deps);
    const [header, payload, signature] = created.token.split(".");
    const claims = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    claims.metrics.level = "high";
    claims.metrics.historyMonths = 99;
    const forged = [header, Buffer.from(JSON.stringify(claims)).toString("base64url"), signature].join(".");
    await store.create({ jti: "forged-jti", accessCode: "FORGED", token: forged, expiresAt: claims.exp });

    expect(openBody(await open(deps, "FORGED"))).toEqual({ claims: null, valid: false, reason: "tampered" });
  });

  it("rejects a token signed with another key", async () => {
    const store = new MemoryCertificateStore();
    const foreign = await share({ store, keys: otherKeys, now: () => NOW });
    expect(openBody(await open(makeDeps(store), foreign.accessCode))).toMatchObject({ valid: false, reason: "tampered" });
  });

  it("rejects a token stored under a different jti", async () => {
    const store = new MemoryCertificateStore();
    const deps = makeDeps(store);
    const created = await share(deps);
    await store.create({ jti: "swapped", accessCode: "SWAPPD", token: created.token, expiresAt: NOW / 1000 + 86400 });
    expect(openBody(await open(deps, "SWAPPD"))).toMatchObject({ valid: false, reason: "tampered" });
  });

  it("rejects an expired certificate and does not consume it", async () => {
    const store = new MemoryCertificateStore();
    const created = await share(makeDeps(store));
    const later = makeDeps(store, NOW + CERTIFICATE_VALID_DAYS * DAY_MS);
    expect(openBody(await open(later, created.accessCode))).toEqual({ claims: null, valid: false, reason: "expired" });
    const justBefore = makeDeps(store, NOW + CERTIFICATE_VALID_DAYS * DAY_MS - 1000);
    expect(openBody(await open(justBefore, created.accessCode)).valid).toBe(true);
  });

  it("rejects a revoked certificate", async () => {
    const deps = makeDeps();
    const created = await share(deps);
    expect(await revokeCertificate(created.jti, deps)).toEqual({ status: 200, body: { ok: true } });
    expect(openBody(await open(deps, created.accessCode))).toEqual({ claims: null, valid: false, reason: "revoked" });
    expect(await revokeCertificate("unknown-jti", deps)).toMatchObject({ status: 404, body: { error: { code: "certificate_not_found" } } });
  });

  it("rejects a code that was already used", async () => {
    const deps = makeDeps();
    const created = await share(deps);
    expect(openBody(await open(deps, created.accessCode)).valid).toBe(true);
    expect(openBody(await open(deps, created.accessCode))).toEqual({ claims: null, valid: false, reason: "used" });
  });

  it("lets only one of many concurrent opens consume the code", async () => {
    const deps = makeDeps();
    const created = await share(deps);
    const results = await Promise.all(Array.from({ length: 10 }, () => open(deps, created.accessCode)));
    const bodies = results.map(openBody);
    expect(bodies.filter((body) => body.valid)).toHaveLength(1);
    expect(bodies.filter((body) => body.reason === "used")).toHaveLength(9);
  });

  it("answers 404 for unknown codes and 400 for empty input", async () => {
    const deps = makeDeps();
    expect(await open(deps, "ZZZZZZ")).toMatchObject({ status: 404, body: { error: { code: "code_not_found" } } });
    expect(await openCertificate({}, deps)).toMatchObject({ status: 400, body: { error: { code: "invalid_request" } } });
  });
});

/** Minimal in-memory stand-in for the Upstash client: only the calls the store uses. */
class FakeRedis {
  private readonly data = new Map<string, unknown>();

  async set(key: string, value: unknown, options?: { nx?: boolean; ex?: number }): Promise<"OK" | null> {
    if (options?.nx && this.data.has(key)) return null;
    this.data.set(key, structuredClone(value));
    return "OK";
  }

  async get<T>(key: string): Promise<T | null> {
    return this.data.has(key) ? (structuredClone(this.data.get(key)) as T) : null;
  }

  async exists(key: string): Promise<number> {
    return this.data.has(key) ? 1 : 0;
  }
}

describe("certificate stores", () => {
  it("runs the full flow on the Upstash store", async () => {
    const deps = makeDeps(new UpstashCertificateStore(new FakeRedis() as unknown as Redis));
    const first = await share(deps);
    const results = await Promise.all([open(deps, first.accessCode), open(deps, first.accessCode)]);
    expect(results.map(openBody).map((body) => body.valid).sort()).toEqual([false, true]);

    const second = await share(deps);
    await revokeCertificate(second.jti, deps);
    expect(openBody(await open(deps, second.accessCode)).reason).toBe("revoked");
    expect(await revokeCertificate("unknown-jti", deps)).toMatchObject({ status: 404 });
  });

  it("uses memory without Upstash variables and Upstash with them", () => {
    expect(getCertificateStore({})).toBeInstanceOf(MemoryCertificateStore);
    expect(getCertificateStore({})).toBe(getCertificateStore({}));
    expect(getCertificateStore({ UPSTASH_REDIS_REST_URL: "https://example.upstash.io", UPSTASH_REDIS_REST_TOKEN: "test" })).toBeInstanceOf(UpstashCertificateStore);
  });
});
