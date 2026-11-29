import { expect, test } from "@playwright/test";

test("metrics API distinguishes simulated profiles and rejects unknown people", async ({ request }) => {
  const maria = await request.get("/api/persons/maria/metrics");
  expect(maria.ok()).toBe(true);
  expect((await maria.json()).level).toBe("high");
  const simon = await request.get("/api/persons/simon/metrics");
  expect(await simon.json()).toMatchObject({ historyMonths: 18, onTimePayments: { total: 36, onTime: 30 }, level: "low" });
  expect((await request.get("/api/persons/andres/metrics")).status()).toBe(404);
  const unknown = await request.get("/api/persons/unknown/metrics");
  expect(unknown.status()).toBe(404);
  expect(await unknown.json()).toEqual({ error: { code: "person_not_found", message: "No existe esta persona simulada." } });
});
