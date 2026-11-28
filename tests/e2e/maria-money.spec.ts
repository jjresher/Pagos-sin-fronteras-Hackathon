import { expect, test, type APIRequestContext, type Page } from "@playwright/test";

// These flows change the simulated state of the server (memory or Upstash). CI starts a
// fresh server; on a reused local server they fail on purpose when the state is no longer fresh.
const RESET_HINT = "reinicia el servidor o llama a /api/demo/reset";

async function reserveState(request: APIRequestContext): Promise<string> {
  const response = await request.get("/api/reserves/maria");
  if (response.status() === 404) return "none";
  return (await response.json()).status;
}

async function cancelKeepsState(page: Page, request: APIRequestContext, startId: string, expected: string) {
  await page.getByTestId(startId).click();
  await expect(page.getByTestId("confirm-panel")).toBeVisible();
  await page.getByTestId("cancel-operation").click();
  await expect(page.getByTestId("confirm-panel")).toBeHidden();
  expect(await reserveState(request)).toBe(expected);
}

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
});

test("María creates, completes and locks her reserve, confirming each step", async ({ page, request }) => {
  const initial = await reserveState(request);
  expect(["none", "released"], `La reserva ya está en "${initial}": ${RESET_HINT}.`).toContain(initial);

  await page.goto("/maria");
  await expect(page.getByTestId("home-reserve-rent")).toHaveText("Canon del nuevo arriendo: $2.000.000");
  await expect(page.getByTestId("home-reserve-status")).toHaveText("Meta: US$500.");
  await page.getByTestId("maria-reserve").click();
  await expect(page).toHaveURL(/\/maria\/reserva$/);
  await expect(page.getByTestId("reserve-status")).toHaveText("Sin reserva");
  await expect(page.getByTestId("reserve-rent")).toHaveText("Canon del nuevo arriendo: $2.000.000");
  await expect(page.getByTestId("reserve-target")).toHaveText("US$500");
  await expect(page.getByText("contragarantía a favor de la afianzadora").first()).toBeVisible();

  // Create: cancelling sends nothing; confirming creates it empty.
  await cancelKeepsState(page, request, "start-reserve", initial);
  await page.getByTestId("start-reserve").click();
  await expect(page.getByTestId("confirm-panel")).toContainText("US$500");
  const confirm = page.getByTestId("confirm-reserve");
  expect((await confirm.boundingBox())?.height).toBeGreaterThanOrEqual(44);
  await confirm.click();
  await expect(page.getByTestId("reserve-status")).toHaveText("En construcción");
  await expect(page.getByTestId("reserve-saved")).toHaveText("US$0");

  // Complete with the missing amount.
  await cancelKeepsState(page, request, "start-contribute", "building");
  await page.getByTestId("start-contribute").click();
  await page.getByTestId("confirm-contribute").click();
  await expect(page.getByTestId("reserve-status")).toHaveText("Completa, sin bloquear");
  await expect(page.getByTestId("reserve-saved")).toHaveText("US$500");

  // Lock in favour of the insurer.
  await cancelKeepsState(page, request, "start-lock", "building");
  await page.getByTestId("start-lock").click();
  await expect(page.getByTestId("confirm-panel")).toContainText("sigue en tu saldo y conserva su rendimiento");
  await page.getByTestId("confirm-lock").click();
  await expect(page.getByTestId("reserve-status")).toHaveText("Bloqueada a favor de la afianzadora");
  expect(await reserveState(request)).toBe("locked");

  await page.goto("/maria");
  await expect(page.getByTestId("home-reserve-status")).toHaveText("US$500 bloqueados a favor de la afianzadora.");

  // Let a reused local server run this test again.
  if (!process.env.CI) await request.post("/api/reserves/maria", { data: { action: "release" } });
});

test("María pays the rent by Bre-B after confirming, and her history adds a month", async ({ page }) => {
  await page.goto("/maria/arriendo");
  const upToDate = (await page.getByTestId("rent-status").textContent()) === "Estás al día";
  expect(upToDate, `El arriendo de este mes ya se pagó: ${RESET_HINT}.`).toBe(false);

  await expect(page.getByTestId("rent-status")).toHaveText("$2.000.000");
  await expect(page.getByTestId("rent-on-time")).toHaveText("36 de 36");
  await expect(page.getByText("Bre-B", { exact: true })).toBeVisible();

  // Cancelling sends nothing.
  await page.getByTestId("start-rent").click();
  await page.getByTestId("cancel-operation").click();
  await page.reload();
  await expect(page.getByTestId("rent-on-time")).toHaveText("36 de 36");

  await page.getByTestId("start-rent").click();
  await expect(page.getByTestId("confirm-panel")).toContainText("Vas a pagar $2.000.000 a Inmobiliaria por Bre-B");
  await page.getByTestId("confirm-rent").click();
  await expect(page.getByTestId("rent-status")).toHaveText("Pago enviado por Bre-B");
  await expect(page.getByTestId("rent-on-time")).toHaveText("37 de 37");

  await page.goto("/maria");
  await expect(page.getByTestId("home-rent-status")).toContainText("Estás al día");
});
