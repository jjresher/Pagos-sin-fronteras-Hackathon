import { randomInt } from "node:crypto";
import { CompactSign, compactVerify, importPKCS8, importSPKI } from "jose";
import { CERTIFICATE_VALID_DAYS } from "./rules";
import type { CertificateClaims, Metrics, Person } from "./types";

type SigningKey = Awaited<ReturnType<typeof importPKCS8>>;
type VerifyingKey = Awaited<ReturnType<typeof importSPKI>>;

export interface SigningKeys { privateKey: SigningKey; publicKey: VerifyingKey }

export class CertificateConfigError extends Error {}

const ALGORITHM = "ES256";
const SECONDS_PER_DAY = 86400;

// Unambiguous characters only: no 0, O, 1 or I (see .claude/rules/domain.md).
const ACCESS_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const ACCESS_CODE_LENGTH = 6;
const MAX_ACCESS_CODE_INPUT = 32;

// Record forces this list to cover every key of Metrics.
const METRIC_KEYS: Readonly<Record<keyof Metrics, true>> = {
  monthlyIncomeRangeCOP: true,
  monthsWithIncome: true,
  historyMonths: true,
  onTimePayments: true,
  minMonthlyBalanceAvgCOP: true,
  topClientSharePct: true,
  topClientTenureMonths: true,
  level: true,
};

function isMetricKey(value: unknown): value is keyof Metrics {
  return typeof value === "string" && Object.hasOwn(METRIC_KEYS, value);
}

/** Returns the deduplicated scope, or null when it is empty or has unknown keys. */
export function normalizeScope(input: unknown): Array<keyof Metrics> | null {
  if (!Array.isArray(input) || input.length === 0) return null;
  if (!input.every(isMetricKey)) return null;
  return [...new Set(input)];
}

export function pickMetrics(metrics: Metrics, scope: ReadonlyArray<keyof Metrics>): Partial<Metrics> {
  return Object.fromEntries(scope.map((key) => [key, structuredClone(metrics[key])])) as Partial<Metrics>;
}

export function buildClaims(params: {
  person: Person;
  metrics: Metrics;
  scope: ReadonlyArray<keyof Metrics>;
  jti: string;
  nowSeconds: number;
}): CertificateClaims {
  const { person, metrics, scope, jti, nowSeconds } = params;
  return {
    jti,
    sub: person.id,
    name: person.name,
    country: person.country,
    iat: nowSeconds,
    exp: nowSeconds + CERTIFICATE_VALID_DAYS * SECONDS_PER_DAY,
    scope: [...scope],
    metrics: pickMetrics(metrics, scope),
  };
}

export function isExpired(claims: CertificateClaims, nowSeconds: number): boolean {
  return nowSeconds >= claims.exp;
}

export async function signCertificate(claims: CertificateClaims, privateKey: SigningKey): Promise<string> {
  return new CompactSign(new TextEncoder().encode(JSON.stringify(claims)))
    .setProtectedHeader({ alg: ALGORITHM, typ: "JWT" })
    .sign(privateKey);
}

function looksLikeClaims(value: unknown): value is CertificateClaims {
  if (typeof value !== "object" || value === null) return false;
  const claims = value as Record<string, unknown>;
  return typeof claims.jti === "string"
    && typeof claims.sub === "string"
    && typeof claims.iat === "number"
    && typeof claims.exp === "number"
    && Array.isArray(claims.scope)
    && typeof claims.metrics === "object" && claims.metrics !== null;
}

/** Returns the claims only when the ES256 signature is valid; null otherwise. Does not check expiry. */
export async function verifyCertificate(token: string, publicKey: VerifyingKey): Promise<CertificateClaims | null> {
  try {
    const { payload } = await compactVerify(token, publicKey, { algorithms: [ALGORITHM] });
    const claims: unknown = JSON.parse(new TextDecoder().decode(payload));
    return looksLikeClaims(claims) ? claims : null;
  } catch {
    return null;
  }
}

export function generateAccessCode(): string {
  let code = "";
  for (let index = 0; index < ACCESS_CODE_LENGTH; index += 1) {
    code += ACCESS_CODE_ALPHABET[randomInt(ACCESS_CODE_ALPHABET.length)];
  }
  return code;
}

/** Uppercases and strips spaces or dashes; null when the input cannot be a code. */
export function normalizeAccessCode(input: unknown): string | null {
  if (typeof input !== "string") return null;
  const code = input.replace(/[\s-]/g, "").toUpperCase();
  if (code.length === 0 || code.length > MAX_ACCESS_CODE_INPUT) return null;
  return code;
}

// Env values sometimes keep the newlines escaped as "\n" (for example, pasted into Vercel).
function readPem(value: string | undefined): string | null {
  const pem = value?.replace(/\\n/g, "\n").trim();
  return pem ? pem : null;
}

let cachedKeys: { source: string; keys: Promise<SigningKeys> } | null = null;

export function loadSigningKeys(env: Readonly<Record<string, string | undefined>> = process.env): Promise<SigningKeys> {
  const privatePem = readPem(env.CERT_PRIVATE_KEY_PEM);
  const publicPem = readPem(env.CERT_PUBLIC_KEY_PEM);
  if (!privatePem || !publicPem) {
    return Promise.reject(new CertificateConfigError("Faltan CERT_PRIVATE_KEY_PEM o CERT_PUBLIC_KEY_PEM. Corre npm run keys y cópialas en .env.local."));
  }
  const source = privatePem + publicPem;
  if (cachedKeys?.source !== source) {
    const keys = Promise.all([importPKCS8(privatePem, ALGORITHM), importSPKI(publicPem, ALGORITHM)])
      .then(([privateKey, publicKey]) => ({ privateKey, publicKey }))
      .catch(() => {
        cachedKeys = null;
        throw new CertificateConfigError("Las llaves del certificado no son PEM ES256 válidas.");
      });
    cachedKeys = { source, keys };
  }
  return cachedKeys.keys;
}
