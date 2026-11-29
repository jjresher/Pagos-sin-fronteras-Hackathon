import { afterEach, describe, expect, it, vi } from "vitest";
import { postJson } from "../../lib/post-json";

afterEach(() => vi.unstubAllGlobals());

function respond(status: number, body: unknown) {
  vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify(body), { status })));
}

describe("postJson", () => {
  it("returns the API error code with its message, so a screen can tell a pending bond apart", async () => {
    respond(409, { error: { code: "reserve_not_locked", message: "La reserva todavía no está completa y bloqueada." } });
    expect(await postJson("/api/bonds", {})).toEqual({
      ok: false, status: 409, code: "reserve_not_locked", message: "La reserva todavía no está completa y bloqueada.",
    });
  });

  it("returns the body on success and a readable message without a connection", async () => {
    respond(201, { id: "bond" });
    expect(await postJson("/api/bonds", {})).toEqual({ ok: true, data: { id: "bond" } });
    vi.stubGlobal("fetch", vi.fn(async () => { throw new TypeError("offline"); }));
    expect(await postJson("/api/bonds", {})).toMatchObject({ ok: false, status: 0, message: "No se pudo conectar con Belo. Revisa tu conexión e intenta de nuevo." });
  });
});
