import { randomUUID } from "node:crypto";
import {
  buildClaims, generateAccessCode, isExpired, normalizeAccessCode, normalizeScope,
  signCertificate, verifyCertificate,
} from "./certificate";
import { getHistory, getPerson } from "./data/source";
import { calculateMetrics } from "./metrics";
import { DEMO_AS_OF } from "./rules";
import { fail, readBody, type ServiceDeps, type ServiceResult } from "./service";
import type {
  CertificateClaims, CertificateCreateResponse, CertificateOpenResponse, RevokeResponse,
} from "./types";

const MAX_CODE_ATTEMPTS = 5;

type InvalidReason = NonNullable<CertificateOpenResponse["reason"]>;

function invalid(reason: InvalidReason): ServiceResult<CertificateOpenResponse> {
  return { status: 200, body: { claims: null, valid: false, reason } };
}

export async function createCertificate(input: unknown, deps: ServiceDeps): Promise<ServiceResult<CertificateCreateResponse>> {
  const body = readBody(input);
  const person = typeof body.personId === "string" ? getPerson(body.personId) : undefined;
  if (!person) return fail(404, "person_not_found", "No existe esta persona simulada.");
  const scope = normalizeScope(body.scope);
  if (!scope) return fail(400, "invalid_scope", "Elige al menos una métrica válida para compartir.");

  // History includes simulated rent payments, so a new certificate reflects them.
  const metrics = calculateMetrics(await getHistory(person.id, deps.simulation), DEMO_AS_OF);
  const jti = randomUUID();
  const claims = buildClaims({ person, metrics, scope, jti, nowSeconds: Math.floor(deps.now() / 1000) });
  const token = await signCertificate(claims, (await deps.keys()).privateKey);

  for (let attempt = 0; attempt < MAX_CODE_ATTEMPTS; attempt += 1) {
    const accessCode = generateAccessCode();
    if (await deps.certificates.create({ jti, accessCode, token, expiresAt: claims.exp })) {
      return { status: 201, body: { token, jti, accessCode, expiresAt: new Date(claims.exp * 1000).toISOString() } };
    }
  }
  return fail(503, "code_unavailable", "No pudimos generar un código. Intenta de nuevo.");
}

/** Uniform errors for routes that act on a certificate by jti (bond, chat). */
export const CERTIFICATE_ERRORS = {
  not_found: fail(404, "certificate_not_found", "No existe este certificado."),
  tampered: fail(403, "certificate_tampered", "La firma del certificado no es válida."),
  revoked: fail(403, "certificate_revoked", "La persona revocó este certificado."),
  expired: fail(403, "certificate_expired", "Este certificado venció."),
} as const;

/**
 * Loads a certificate by jti and checks signature, revocation and expiry.
 * Single use applies to the access code, not here: an insurer that opened the
 * code keeps using the jti to issue the bond or ask questions.
 */
export async function loadVerifiedClaims(
  jti: string,
  deps: ServiceDeps,
): Promise<{ claims: CertificateClaims } | { reason: "not_found" | Exclude<InvalidReason, "used"> }> {
  const record = await deps.certificates.findByJti(jti);
  if (!record) return { reason: "not_found" };
  const claims = await verifyCertificate(record.token, (await deps.keys()).publicKey);
  if (!claims || claims.jti !== record.jti) return { reason: "tampered" };
  if (await deps.certificates.isRevoked(claims.jti)) return { reason: "revoked" };
  if (isExpired(claims, Math.floor(deps.now() / 1000))) return { reason: "expired" };
  return { claims };
}

/** Check order: signature, revocation, expiry, then the atomic single-use consume. */
export async function openCertificate(input: unknown, deps: ServiceDeps): Promise<ServiceResult<CertificateOpenResponse>> {
  const accessCode = normalizeAccessCode(readBody(input).accessCode);
  if (!accessCode) return fail(400, "invalid_request", "Escribe el código que te compartieron.");

  const record = await deps.certificates.findByCode(accessCode);
  if (!record) return fail(404, "code_not_found", "Este código no existe. Revísalo con quien te lo compartió.");

  const claims = await verifyCertificate(record.token, (await deps.keys()).publicKey);
  if (!claims || claims.jti !== record.jti) return invalid("tampered");
  if (await deps.certificates.isRevoked(claims.jti)) return invalid("revoked");
  if (isExpired(claims, Math.floor(deps.now() / 1000))) return invalid("expired");

  const result = await deps.certificates.consume(accessCode);
  if (result === "used") return invalid("used");
  if (result === "revoked") return invalid("revoked");
  if (result === "missing") return fail(404, "code_not_found", "Este código no existe. Revísalo con quien te lo compartió.");
  return { status: 200, body: { claims, valid: true } };
}

export async function revokeCertificate(jti: string, deps: ServiceDeps): Promise<ServiceResult<RevokeResponse>> {
  if (!(await deps.certificates.revoke(jti))) return fail(404, "certificate_not_found", "No existe este certificado.");
  return { status: 200, body: { ok: true } };
}
