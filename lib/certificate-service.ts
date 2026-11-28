import { randomUUID } from "node:crypto";
import {
  buildClaims, CertificateConfigError, generateAccessCode, isExpired, loadSigningKeys,
  normalizeAccessCode, normalizeScope, signCertificate, verifyCertificate, type SigningKeys,
} from "./certificate";
import { getPerson, getTransactions } from "./data/source";
import { calculateMetrics } from "./metrics";
import { DEMO_AS_OF } from "./rules";
import { getCertificateStore, type CertificateStore } from "./store";
import type {
  ApiError, CertificateCreateResponse, CertificateOpenResponse, RevokeResponse,
} from "./types";

export interface CertificateDeps {
  store: CertificateStore;
  keys: SigningKeys;
  /** Milliseconds since epoch; injectable so tests can move the clock. */
  now: () => number;
}

export interface ServiceResult<T> { status: number; body: T | ApiError }

const MAX_CODE_ATTEMPTS = 5;

function fail(status: number, code: string, message: string): ServiceResult<never> {
  return { status, body: { error: { code, message } } };
}

function invalid(reason: NonNullable<CertificateOpenResponse["reason"]>): ServiceResult<CertificateOpenResponse> {
  return { status: 200, body: { claims: null, valid: false, reason } };
}

export async function createCertificate(input: unknown, deps: CertificateDeps): Promise<ServiceResult<CertificateCreateResponse>> {
  const body = (typeof input === "object" && input !== null ? input : {}) as Record<string, unknown>;
  const person = typeof body.personId === "string" ? getPerson(body.personId) : undefined;
  if (!person) return fail(404, "person_not_found", "No existe esta persona simulada.");
  const scope = normalizeScope(body.scope);
  if (!scope) return fail(400, "invalid_scope", "Elige al menos una métrica válida para compartir.");

  const metrics = calculateMetrics(getTransactions(person.id), DEMO_AS_OF);
  const jti = randomUUID();
  const claims = buildClaims({ person, metrics, scope, jti, nowSeconds: Math.floor(deps.now() / 1000) });
  const token = await signCertificate(claims, deps.keys.privateKey);

  for (let attempt = 0; attempt < MAX_CODE_ATTEMPTS; attempt += 1) {
    const accessCode = generateAccessCode();
    if (await deps.store.create({ jti, accessCode, token, expiresAt: claims.exp })) {
      return { status: 201, body: { token, jti, accessCode, expiresAt: new Date(claims.exp * 1000).toISOString() } };
    }
  }
  return fail(503, "code_unavailable", "No pudimos generar un código. Intenta de nuevo.");
}

/** Check order: signature, revocation, expiry, then the atomic single-use consume. */
export async function openCertificate(input: unknown, deps: CertificateDeps): Promise<ServiceResult<CertificateOpenResponse>> {
  const body = (typeof input === "object" && input !== null ? input : {}) as Record<string, unknown>;
  const accessCode = normalizeAccessCode(body.accessCode);
  if (!accessCode) return fail(400, "invalid_request", "Escribe el código que te compartieron.");

  const record = await deps.store.findByCode(accessCode);
  if (!record) return fail(404, "code_not_found", "Este código no existe. Revísalo con quien te lo compartió.");

  const claims = await verifyCertificate(record.token, deps.keys.publicKey);
  if (!claims || claims.jti !== record.jti) return invalid("tampered");
  if (await deps.store.isRevoked(claims.jti)) return invalid("revoked");
  if (isExpired(claims, Math.floor(deps.now() / 1000))) return invalid("expired");

  const result = await deps.store.consume(accessCode);
  if (result === "used") return invalid("used");
  if (result === "revoked") return invalid("revoked");
  if (result === "missing") return fail(404, "code_not_found", "Este código no existe. Revísalo con quien te lo compartió.");
  return { status: 200, body: { claims, valid: true } };
}

export async function revokeCertificate(jti: string, deps: CertificateDeps): Promise<ServiceResult<RevokeResponse>> {
  if (!(await deps.store.revoke(jti))) return fail(404, "certificate_not_found", "No existe este certificado.");
  return { status: 200, body: { ok: true } };
}

/** Builds the real dependencies and turns missing configuration into a clear 500. */
export async function withDefaultDeps<T>(run: (deps: CertificateDeps) => Promise<ServiceResult<T>>): Promise<ServiceResult<T>> {
  try {
    const deps: CertificateDeps = { store: getCertificateStore(), keys: await loadSigningKeys(), now: Date.now };
    return await run(deps);
  } catch (error) {
    if (error instanceof CertificateConfigError) return fail(500, "missing_signing_keys", error.message);
    console.error("certificate_service_error", error instanceof Error ? error.name : "unknown");
    return fail(500, "internal_error", "Algo falló. Intenta de nuevo.");
  }
}
