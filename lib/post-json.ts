import type { ApiError } from "@/lib/types";

/** On failure, `code` is the API's `error.code` (for example `reserve_not_locked`), when there is one. */
export type PostResult<T> = { ok: true; data: T } | { ok: false; status: number; message: string; code?: string };

const NETWORK_ERROR = "No se pudo conectar con Belo. Revisa tu conexión e intenta de nuevo.";
const UNKNOWN_ERROR = "Algo falló. Intenta de nuevo.";

/** POST that never throws: returns the API body or a readable message for the person. */
export async function postJson<T>(url: string, body: unknown): Promise<PostResult<T>> {
  let response: Response;
  try {
    response = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  } catch {
    return { ok: false, status: 0, message: NETWORK_ERROR };
  }
  const data: unknown = await response.json().catch(() => null);
  if (response.ok && data !== null) return { ok: true, data: data as T };
  const error = (data as Partial<ApiError> | null)?.error;
  return { ok: false, status: response.status, message: error?.message ?? UNKNOWN_ERROR, code: error?.code };
}
