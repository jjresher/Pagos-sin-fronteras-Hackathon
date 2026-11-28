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

test("the eight-step demo completes twice on one server with real APIs", async ({ browser }) => {
  test.setTimeout(120_000);
  const maria = await browser.newPage({ viewport: { width: 390, height: 844 } });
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
    }
    // Leave the shared test server at its seed for the remaining suites.
    await resetDemo(insurer);
  } finally {
    await maria.close();
    await insurer.close();
  }
});
