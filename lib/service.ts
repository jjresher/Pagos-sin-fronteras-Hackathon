import { CertificateConfigError, loadSigningKeys, type SigningKeys } from "./certificate";
import { getCertificateStore, getSimulationStore, type CertificateStore, type SimulationStore } from "./store";
import type { ApiError } from "./types";

export interface ServiceDeps {
  certificates: CertificateStore;
  simulation: SimulationStore;
  /** Loaded on demand, so routes that do not sign or verify work without keys. */
  keys: () => Promise<SigningKeys>;
  /** Milliseconds since epoch; injectable so tests can move the clock. */
  now: () => number;
}

export interface ServiceResult<T> { status: number; body: T | ApiError }

export function fail(status: number, code: string, message: string): ServiceResult<never> {
  return { status, body: { error: { code, message } } };
}

/** Demo-only features (such as the reset route) exist only with `DEMO_MODE=true`. */
export function isDemoMode(env: Readonly<Record<string, string | undefined>> = process.env): boolean {
  return env.DEMO_MODE === "true";
}

export function readBody(input: unknown): Record<string, unknown> {
  return typeof input === "object" && input !== null ? (input as Record<string, unknown>) : {};
}

/** Builds the real dependencies and turns failures into a uniform 500 without leaking details. */
export async function withDefaultDeps<T>(run: (deps: ServiceDeps) => Promise<ServiceResult<T>>): Promise<ServiceResult<T>> {
  try {
    return await run({
      certificates: getCertificateStore(),
      simulation: getSimulationStore(),
      keys: () => loadSigningKeys(),
      now: Date.now,
    });
  } catch (error) {
    if (error instanceof CertificateConfigError) return fail(500, "missing_signing_keys", error.message);
    console.error("service_error", error instanceof Error ? error.name : "unknown");
    return fail(500, "internal_error", "Algo falló. Intenta de nuevo.");
  }
}
