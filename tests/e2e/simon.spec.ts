import { expect, test, type APIRequestContext, type Page } from "@playwright/test";

// Simón's journey reuses María's screens and selectors with his own data. It only changes
// Simón's simulated state, so it can run in parallel with María's specs.

async function reserveState(request: APIRequestContext): Promise<string> {
  const response = await request.get("/api/reserves/simon");
  if (response.status() === 404) return "none";
  return (await response.json()).status;
}

async function expectNoMaria(page: Page) {
  await expect(page.locator("main")).not.toContainText("María");
  await expect(page.locator("main")).not.toContainText("mariadisena");
}

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
});

test("Simón enters from the home page and sees his own level and late payments", async ({ page }) => {
  await page.goto("/");
  await page.getByTestId("entry-simon").click();
  await expect(page).toHaveURL(/\/simon$/);
  await expect(page.getByText("Hola, Simón")).toBeVisible();
  await expect(page.getByText("$simonmejia")).toBeVisible();
  await expect(page.getByTestId("display-level")).toHaveText("Bajo");
  await expect(page.getByTestId("home-reserve-status")).toHaveText("Meta: US$1.500.");
  await expectNoMaria(page);

  await page.getByTestId("view-huella").click();
  await expect(page).toHaveURL(/\/simon\/huella$/);
  await expectNoMaria(page);
  await page.getByRole("link", { name: /Mi nivel/ }).click();
  await expect(page).toHaveURL(/\/simon\/nivel$/);
  await expect(page.getByTestId("display-level")).toHaveText("Bajo");
  await expect(page.getByTestId("level-on-time")).toHaveText("30 de 36");
  await expect(page.getByTestId("level-late-note")).toBeVisible();
  // The level is explained with the rule threshold and tied to the reserve size, not as a rejection.
  await expect(page.getByTestId("level-on-time-pct")).toHaveText("30 de 36 pagos a tiempo (83 %)");
  await expect(page.getByTestId("level-on-time-bar")).toHaveAttribute("aria-valuenow", "83");
  await expect(page.getByTestId("level-explanation")).toContainText("Para el nivel medio se necesita al menos el 85 % de pagos a tiempo (tienes 83 %)");
  await expect(page.getByTestId("level-reserve")).toContainText("tu reserva es de 3 cánones; con nivel medio sería de 2 cánones");
  await expect(page.locator("main")).not.toContainText("rechazad");
  await expectNoMaria(page);
});
test("Simón's code certifies his own metrics, after consent", async ({ page, request }) => {
  await page.goto("/simon/compartir");
  await expectNoMaria(page);
  await page.getByTestId("btn-continue-scope").click();
  await expect(page.getByTestId("generate-code")).toBeDisabled();
  await page.getByTestId("share-consent").check();
  await page.getByTestId("generate-code").click();
  const code = (await page.getByTestId("display-access-code").innerText()).trim();
  expect(code).toMatch(/^[A-HJ-NP-Z2-9]{6}$/);

  const opened = await (await request.post("/api/certificates/open", { data: { accessCode: code } })).json();
  expect(opened.valid).toBe(true);
  expect(opened.claims).toMatchObject({ sub: "simon", name: "Simón", metrics: { level: "low", onTimePayments: { total: 36, onTime: 30 } } });
});

test("the insurer sees Simón's authorized data and his bond stays pending without a locked reserve", async ({ browser, page }) => {
  await page.goto("/simon/compartir");
  await page.getByTestId("btn-continue-scope").click();
  await page.getByTestId("share-consent").check();
  await page.getByTestId("generate-code").click();
  const code = (await page.getByTestId("display-access-code").innerText()).trim();

  const insurer = await browser.newPage();
  await insurer.goto("/afianzadora");
  await expect(insurer.getByTestId("application-title")).toHaveText("Solicitud de arriendo sin codeudor");
  await expect(insurer.locator("main")).not.toContainText("María");
  await insurer.getByTestId("access-code").fill(code);
  await insurer.getByTestId("open-certificate").click();
  const certificate = insurer.getByTestId("certificate-valid");
  await expect(certificate).toContainText("Simón");
  await expect(certificate).toContainText("Nivel: Bajo");
  await expect(certificate).toContainText("Pagos a tiempo: 30 de 36");
  await expect(certificate).not.toContainText("Saldo mínimo");
  await expect(certificate).not.toContainText("Concentración");
  await expect(insurer.getByTestId("application-title")).toHaveText("Solicitud de Simón");

  // Visual summary of the signed claims: level, on-time proportion and the medium-level threshold.
  await expect(insurer.getByTestId("evidence-level")).toContainText("Nivel: Bajo");
  await expect(insurer.getByTestId("evidence-on-time")).toContainText("Pagos a tiempo: 30 de 36 · 83 %");
  const progress = insurer.getByRole("progressbar", { name: "Pagos a tiempo" });
  await expect(progress).toHaveAttribute("aria-valuenow", "30");
  await expect(progress).toHaveAttribute("aria-valuemax", "36");
  await expect(insurer.getByTestId("evidence-on-time-gap")).toHaveText("El nivel Medio pide al menos 85 % de pagos a tiempo; este certificado muestra 83 %.");
  await expect(insurer.getByTestId("evidence-context")).toContainText("Historial: 18 meses");
  await expect(insurer.getByTestId("evidence-context")).toContainText("Ingresos: $5.000.000 – $6.500.000 / mes");

  // «Pregúntale a Belo» explains the level with the same signed claims, from the demo cache.
  await insurer.getByTestId("suggested-level").click();
  await expect(insurer.getByTestId("chat-answer").last()).toHaveText(
    "Simón tiene nivel bajo: hizo a tiempo 30 de 36 pagos con fecha límite (83 %), y el nivel medio pide al menos el 85 %.",
  );
  await expect(insurer.getByTestId("chat-trace").last()).toHaveText("Usó: explicación del nivel · regla 85 % a tiempo · dato firmado");

  // Simón can never lock his reserve with his balance, so the API answers 409 reserve_not_locked.
  await insurer.getByTestId("issue-bond").click();
  await insurer.getByTestId("confirm-bond").click();
  const pending = insurer.getByTestId("bond-pending");
  await expect(pending).toContainText("Pendiente: falta completar y bloquear la reserva");
  await expect(pending).toContainText("Pendiente de reserva");
  await expect(pending).toContainText("Simón");
  await expect(insurer.getByTestId("bond-next-steps")).toContainText("Simón completa y bloquea su reserva");
  await expect(insurer.getByTestId("bond-next-steps")).toContainText("mismo certificado");
  await expect(insurer.getByTestId("bond-issued")).toHaveCount(0);
  // Only signed claims reach the portal: never balances, saved amounts or the reserve shortfall.
  for (const forbidden of ["María", "rechaz", "tarde", "atras", "Saldo", "saldo disponible", "faltan", "US$", "depósito"]) {
    await expect(insurer.locator("main")).not.toContainText(forbidden);
  }

  // Retrying with the same certificate goes back to the form; it stays pending while the reserve is unlocked.
  await insurer.getByTestId("bond-retry").click();
  await insurer.getByTestId("issue-bond").click();
  await insurer.getByTestId("confirm-bond").click();
  await expect(insurer.getByTestId("bond-pending")).toContainText("Pendiente de reserva");
});

test("a certificate without on-time payments shows no proportion and derives no reason for the level", async ({ browser, page }) => {
  await page.goto("/simon/compartir");
  await page.getByRole("checkbox", { name: "Pagos a tiempo" }).uncheck();
  await page.getByTestId("btn-continue-scope").click();
  await page.getByTestId("share-consent").check();
  await page.getByTestId("generate-code").click();
  const code = (await page.getByTestId("display-access-code").innerText()).trim();

  const insurer = await browser.newPage();
  await insurer.goto("/afianzadora");
  await insurer.getByTestId("access-code").fill(code);
  await insurer.getByTestId("open-certificate").click();
  const certificate = insurer.getByTestId("certificate-valid");
  await expect(certificate).toContainText("Verificado por Belo · firma válida");
  await expect(insurer.getByTestId("evidence-level")).toContainText("Nivel: Bajo");
  await expect(insurer.getByTestId("evidence-context")).toContainText("Historial: 18 meses");
  await expect(insurer.getByTestId("evidence-on-time")).toHaveCount(0);
  await expect(insurer.getByRole("progressbar")).toHaveCount(0);
  await expect(insurer.getByTestId("evidence-on-time-gap")).toHaveCount(0);
  for (const forbidden of ["Pagos a tiempo", "30 de 36", "83 %", "85 %", "Saldo", "Concentración"]) {
    await expect(certificate).not.toContainText(forbidden);
  }

  // The chat does not derive the missing on-time payments either.
  await insurer.getByTestId("suggested-level").click();
  const answer = insurer.getByTestId("chat-answer").last();
  await expect(answer).toHaveText("Simón tiene nivel bajo. Este certificado no incluye los datos que explican el nivel de Simón.");
  await expect(answer).not.toContainText(/\d/);
});

test("Simón sets aside his whole balance after confirming, but cannot complete or lock his reserve", async ({ page, request }) => {
  await page.goto("/simon/reserva");
  await expectNoMaria(page);
  await expect(page.getByTestId("reserve-status")).toHaveText("Sin reserva");
  await expect(page.getByTestId("reserve-target")).toHaveText("US$1.500");
  await expect(page.getByTestId("reserve-shortfall")).toContainText("te faltan US$1.200");

  // Cancelling sends nothing.
  await page.getByTestId("start-reserve").click();
  await page.getByTestId("cancel-operation").click();
  expect(await reserveState(request)).toBe("none");

  await page.getByTestId("start-reserve").click();
  await page.getByTestId("confirm-reserve").click();
  await expect(page.getByTestId("reserve-status")).toHaveText("En construcción");
  await expect(page.getByTestId("reserve-shortfall")).toContainText("Hoy puedes apartar US$300");
  await expect(page.getByTestId("reserve-progress")).toHaveText("US$0 de US$1.500");

  // The offer is what his balance allows, never the whole target; cancelling sends nothing.
  await expect(page.getByTestId("start-contribute")).toHaveText("Apartar US$300");
  await page.getByTestId("start-contribute").click();
  await page.getByTestId("cancel-operation").click();
  await expect(page.getByTestId("reserve-saved")).toHaveText("US$0");
  await page.getByTestId("start-contribute").click();
  await expect(page.getByTestId("confirm-panel")).toContainText("no se podrá bloquear hasta completar la meta de US$1.500");
  await page.getByTestId("confirm-contribute").click();
  await expect(page.getByTestId("reserve-saved")).toHaveText("US$300");
  await expect(page.getByTestId("reserve-status")).toHaveText("En construcción");
  await expect(page.getByTestId("reserve-progress")).toHaveText("US$300 de US$1.500");
  await expect(page.getByTestId("reserve-remaining")).toHaveText("faltan US$1.200");
  await expect(page.getByTestId("reserve-shortfall")).toContainText("cuando recibas más pagos");
  await expect(page.getByTestId("operation-error")).toHaveCount(0);
  // Nothing left to set aside: no contribution that would fail, and no lock.
  await expect(page.getByTestId("start-contribute")).toHaveCount(0);
  await expect(page.getByTestId("start-lock")).toHaveCount(0);
  await expect(page.locator("body")).toHaveJSProperty("scrollWidth", 390);
  expect(await reserveState(request)).toBe("building");
  expect(await (await request.get("/api/reserves/simon")).json()).toMatchObject({ savedUSD: 300, targetUSD: 1500 });
});

test("Simón sees he lacks pesos for the rent and cannot pay it, not even with a direct request", async ({ page, request }) => {
  await page.goto("/simon/arriendo");
  await expectNoMaria(page);
  await expect(page.getByTestId("rent-status")).toHaveText("$2.000.000");
  await expect(page.getByTestId("rent-on-time")).toHaveText("30 de 36");
  await expect(page.getByTestId("rent-balance-cop")).toHaveText("$500.000");
  await expect(page.getByTestId("rent-shortfall")).toContainText("te faltan $1.500.000");
  await expect(page.getByTestId("start-rent")).toHaveCount(0);

  const metricsBefore = await (await request.get("/api/persons/simon/metrics")).json();
  const response = await request.post("/api/rent/pay", { data: { personId: "simon" } });
  expect(response.status()).toBe(409);
  expect(await response.json()).toEqual({ error: { code: "insufficient_cop_balance", message: "No tienes saldo suficiente en pesos para pagar el arriendo." } });
  expect(await (await request.get("/api/persons/simon/metrics")).json()).toEqual(metricsBefore);

  await page.reload();
  await expect(page.getByTestId("rent-on-time")).toHaveText("30 de 36");
  await expect(page.getByTestId("rent-balance-cop")).toHaveText("$500.000");
});

test("any other profile is a 404", async ({ page }) => {
  const response = await page.goto("/andres");
  expect(response?.status()).toBe(404);
});
