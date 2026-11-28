import { expect, test } from "@playwright/test";

test("metrics API distinguishes simulated profiles and rejects unknown people", async ({ request }) => {
  const maria = await request.get("/api/persons/maria/metrics");
  expect(maria.ok()).toBe(true);
  expect((await maria.json()).level).toBe("high");
  const andres = await request.get("/api/persons/andres/metrics");
  expect((await andres.json()).level).toBe("medium");
  const laura = await request.get("/api/persons/laura/metrics");
  expect((await laura.json()).level).toBe("low");
  const unknown = await request.get("/api/persons/unknown/metrics");
  expect(unknown.status()).toBe(404);
  expect(await unknown.json()).toEqual({ error: { code: "person_not_found", message: "No existe esta persona simulada." } });
});
