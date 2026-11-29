"use client";

import { useState } from "react";

type ResetState = "idle" | "pending" | "done" | "error";

/** Discreet demo-only control: asks for confirmation, then clears the simulated state. */
export default function DemoResetButton() {
  const [state, setState] = useState<ResetState>("idle");

  async function reset() {
    const confirmed = window.confirm("¿Reiniciar la demo? Se borran reservas, fianzas, pagos simulados, certificados y códigos.");
    if (!confirmed) return;
    setState("pending");
    try {
      const response = await fetch("/api/demo/reset", { method: "POST" });
      setState(response.ok ? "done" : "error");
      // Refreshing only server components preserves stale client claims and bonds.
      if (response.ok) window.location.reload();
    } catch {
      setState("error");
    }
  }

  return (
    <span className="ml-2 inline-flex items-center gap-2">
      <span aria-hidden="true">·</span>
      <button
        type="button"
        data-testid="demo-reset"
        disabled={state === "pending"}
        onClick={reset}
        className="underline underline-offset-2 hover:text-[#162a23] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#152c25] disabled:opacity-55"
      >
        {state === "pending" ? "Reiniciando…" : "Reiniciar demo"}
      </button>
      <span role="status" data-testid="demo-reset-status">
        {state === "done" ? "Demo reiniciada." : state === "error" ? "No se pudo reiniciar. Intenta de nuevo." : ""}
      </span>
    </span>
  );
}
