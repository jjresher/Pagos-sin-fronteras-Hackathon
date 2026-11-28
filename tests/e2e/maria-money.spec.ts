import { expect, test, type APIRequestContext, type Page } from "@playwright/test";

// These flows change the simulated state of the server (memory or Upstash). The "setup"
// project calls /api/demo/reset first, so they always start from the seed.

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
  await cancelKeepsState(page, request, "start-reserve", "none");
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
});

// Runs after the lock above (tests in a file run in order), so María's reserve is locked.
test("the insurer issues María's bond at 2 % after confirming", async ({ browser, page }) => {
  await page.goto("/maria");
  await page.getByTestId("maria-share").click();
  await page.getByTestId("btn-continue-scope").click();
  await page.getByTestId("share-consent").check();
  await page.getByTestId("generate-code").click();
  const code = (await page.getByTestId("display-access-code").textContent())?.trim() ?? "";

  const insurer = await browser.newPage();
  await insurer.goto("/afianzadora");
  await expect(insurer.getByTestId("issue-bond")).toBeDisabled();
  await insurer.getByTestId("access-code").fill(code);
  await insurer.getByTestId("open-certificate").click();
  await expect(insurer.getByTestId("certificate-valid")).toBeVisible();

  // A rent different from the reserve's is rejected by the API.
  await insurer.getByTestId("bond-rent-input").fill("2.500.000");
  await insurer.getByTestId("issue-bond").click();
  await insurer.getByTestId("confirm-bond").click();
  await expect(insurer.getByTestId("bond-error")).toHaveText("El canon no coincide con el de la reserva.");

  // Cancelling sends nothing.
  await insurer.getByTestId("bond-rent-input").fill("2.000.000");
  await insurer.getByTestId("issue-bond").click();
  await expect(insurer.getByTestId("bond-confirm-panel")).toContainText("canon de $2.000.000");
  await insurer.getByTestId("cancel-bond").click();
  await expect(insurer.getByTestId("bond-issued")).toBeHidden();

  await insurer.getByTestId("issue-bond").click();
  await insurer.getByTestId("confirm-bond").click();
  await expect(insurer.getByTestId("bond-rent")).toHaveText("$2.000.000");
  await expect(insurer.getByTestId("bond-fee")).toHaveText("2 % · $40.000");
  await expect(insurer.getByTestId("bond-issued")).toContainText("simulada");
  await expect(insurer.locator("main")).not.toContainText("depósito");
});

test("María pays the rent by Bre-B after confirming, and her history adds a month", async ({ page }) => {
  await page.goto("/maria/arriendo");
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
