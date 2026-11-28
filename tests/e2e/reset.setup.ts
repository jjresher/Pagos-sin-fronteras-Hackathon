import { expect, test as setup } from "@playwright/test";

setup("reset the simulated demo state", async ({ request }) => {
  const response = await request.post("/api/demo/reset");
  expect(response.status(), "El servidor debe correr con DEMO_MODE=true").toBe(200);
  expect(await response.json()).toEqual({ ok: true });
});
