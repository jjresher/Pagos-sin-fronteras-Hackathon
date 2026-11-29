import { expect, test, type Page } from "@playwright/test";

async function resetDemo(insurer: Page) {
  await insurer.goto("/afianzadora");
  insurer.once("dialog", (dialog) => dialog.accept());
  const resetResponse = insurer.waitForResponse((response) => response.url().endsWith("/api/demo/reset") && response.request().method() === "POST");
  const reload = insurer.waitForEvent("load");
  await insurer.getByTestId("demo-reset").click();
  expect((await resetResponse).ok()).toBe(true);
  await reload;
  await expect(insurer.getByTestId("certificate-valid")).toBeHidden();
  await expect(insurer.getByTestId("chat-answer")).toHaveCount(0);
  await expect(insurer.getByTestId("bond-issued")).toBeHidden();
  await expect(insurer.getByTestId("ask-belo")).toBeDisabled();
}

async function share(maria: Page) {
  await maria.goto("/maria");
  await expect(maria.getByTestId("display-level")).toHaveText("Alto");
  await maria.getByTestId("maria-share").click();
  await maria.getByTestId("btn-continue-scope").click();
  await expect(maria.getByTestId("generate-code")).toBeDisabled();
  await maria.getByTestId("share-consent").check();
  await maria.getByRole("button", { name: "← Atrás" }).click();
  await maria.getByRole("checkbox", { name: "Meses de historial" }).uncheck();
  await maria.getByTestId("btn-continue-scope").click();
  await expect(maria.getByTestId("share-consent")).not.toBeChecked();
  await expect(maria.getByTestId("generate-code")).toBeDisabled();
  await maria.getByTestId("share-consent").check();
  await maria.getByTestId("generate-code").click();
  await expect(maria.getByTestId("display-access-code")).toHaveText(/^[A-HJ-NP-Z2-9]{6}$/);
  return (await maria.getByTestId("display-access-code").innerText()).trim();
}

/** Script steps 9–12: Simón's history is observed, and his bond waits for a locked reserve. */
async function simonComparison(simon: Page, insurer: Page) {
  await simon.goto("/");
  await simon.getByTestId("entry-simon").click();
  await expect(simon.getByTestId("display-level")).toHaveText("Bajo");
  await simon.goto("/simon/nivel");
  await expect(simon.getByTestId("level-on-time")).toHaveText("30 de 36");
  await expect(simon.getByTestId("level-late-note")).toBeVisible();
  await expect(simon.getByTestId("level-on-time-pct")).toHaveText("30 de 36 pagos a tiempo (83 %)");
  await expect(simon.getByTestId("level-explanation")).toContainText("85 %");
  await expect(simon.getByTestId("level-reserve")).toContainText("3 cánones");

  await simon.goto("/simon/compartir");
  await simon.getByTestId("btn-continue-scope").click();
  await expect(simon.getByTestId("generate-code")).toBeDisabled();
  await simon.getByTestId("share-consent").check();
  await simon.getByTestId("generate-code").click();
  const code = (await simon.getByTestId("display-access-code").innerText()).trim();

  await insurer.goto("/afianzadora");
  await insurer.getByTestId("access-code").fill(code);
  await insurer.getByTestId("open-certificate").click();
  const certificate = insurer.getByTestId("certificate-valid");
  await expect(certificate).toContainText("Verificado por Belo · firma válida");
  await expect(certificate).toContainText("Nivel: Bajo");
  await expect(certificate).toContainText("Pagos a tiempo: 30 de 36");
  await expect(insurer.getByTestId("application-title")).toHaveText("Solicitud de Simón");
  await expect(insurer.locator("main")).not.toContainText("María");

  // A reset leaves Simón without a reserve, so each run starts from the seed.
  await simon.goto("/simon/reserva");
  await expect(simon.getByTestId("reserve-status")).toHaveText("Sin reserva");
  await expect(simon.getByTestId("reserve-shortfall")).toContainText("te faltan US$1.200");
  await simon.getByTestId("start-reserve").click();
  await simon.getByTestId("confirm-reserve").click();
  await expect(simon.getByTestId("reserve-status")).toHaveText("En construcción");
  // He sets aside his whole balance (US$300) after confirming; the reserve stays pending, unlocked.
  await expect(simon.getByTestId("start-contribute")).toHaveText("Apartar US$300");
  await simon.getByTestId("start-contribute").click();
  await simon.getByTestId("confirm-contribute").click();
  await expect(simon.getByTestId("reserve-progress")).toHaveText("US$300 de US$1.500");
  await expect(simon.getByTestId("reserve-remaining")).toHaveText("faltan US$1.200");
  await expect(simon.getByTestId("reserve-status")).toHaveText("En construcción");
  await expect(simon.getByTestId("start-contribute")).toHaveCount(0);
  await expect(simon.getByTestId("start-lock")).toHaveCount(0);

  await insurer.getByTestId("issue-bond").click();
  await insurer.getByTestId("confirm-bond").click();
  await expect(insurer.getByTestId("bond-pending")).toContainText("Pendiente: falta completar y bloquear la reserva");
  await expect(insurer.getByTestId("bond-issued")).toHaveCount(0);
  for (const definitive of ["rechaz", "denegad", "no aprob"]) await expect(insurer.locator("main")).not.toContainText(definitive);
}

test("María's eight-step demo and Simón's comparison complete twice on one server with real APIs", async ({ browser }) => {
  test.setTimeout(180_000);
  const maria = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const simon = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const insurer = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  try {
    for (let run = 1; run <= 2; run++) {
      await test.step(`complete demo ${run}`, async () => {
        await resetDemo(insurer);
        await expect(insurer.getByText(/sin codeudor/).first()).toBeVisible();
        const code = await share(maria);
        await insurer.getByTestId("access-code").fill(code);
        await insurer.getByTestId("open-certificate").click();
        await expect(insurer.getByTestId("certificate-valid")).toContainText("Verificado por Belo · firma válida");

        await insurer.getByTestId("chat-question").fill("¿Le alcanza para un canon de $2.000.000?");
        await insurer.getByTestId("ask-belo").click();
        await expect(insurer.getByTestId("chat-answer").nth(0)).toContainText("Sí. El ingreso mensual verificado de María");
        await insurer.getByTestId("suggested-clients").click();
        await expect(insurer.getByTestId("chat-answer").nth(1)).toHaveText("María no autorizó compartir eso.");

        await maria.goto("/maria/reserva");
        for (const [start, confirm, status] of [
          ["start-reserve", "confirm-reserve", "En construcción"],
          ["start-contribute", "confirm-contribute", "Completa, sin bloquear"],
          ["start-lock", "confirm-lock", "Bloqueada a favor de la afianzadora"],
        ]) {
          await maria.getByTestId(start).click();
          await expect(maria.getByTestId("confirm-panel")).toBeVisible();
          await maria.getByTestId(confirm).click();
          await expect(maria.getByTestId("reserve-status")).toHaveText(status);
        }
        await insurer.getByTestId("issue-bond").click();
        await insurer.getByTestId("confirm-bond").click();
        await expect(insurer.getByTestId("bond-fee")).toHaveText("2 % · $40.000");

        await maria.goto("/maria/arriendo");
        await expect(maria.getByTestId("rent-on-time")).toHaveText("36 de 36");
        await maria.getByTestId("start-rent").click();
        await maria.getByTestId("confirm-rent").click();
        await expect(maria.getByTestId("rent-status")).toHaveText("Pago enviado por Bre-B");
        await expect(maria.getByTestId("rent-on-time")).toHaveText("37 de 37");
        await expect(maria.getByTestId("rent-balance-cop")).toHaveText("$0");

        await insurer.goto("/afianzadora");
        await insurer.getByTestId("access-code").fill(code);
        await insurer.getByTestId("open-certificate").click();
        await expect(insurer.getByTestId("certificate-error")).toContainText("ya fue usado");

        const updatedCode = await share(maria);
        await insurer.goto("/afianzadora");
        await insurer.getByTestId("access-code").fill(updatedCode);
        await insurer.getByTestId("open-certificate").click();
        await expect(insurer.getByTestId("certificate-valid")).toContainText("37");
      });
      await test.step(`Simón comparison ${run}`, () => simonComparison(simon, insurer));
    }
    // Leave the shared test server at its seed for the remaining suites.
    await resetDemo(insurer);
  } finally {
    await maria.close();
    await simon.close();
    await insurer.close();
  }
});
