import { expect, test, type Page } from "@playwright/test";

const CODE_PATTERN = /^[A-HJ-NP-Z2-9]{6}$/;

async function generateCode(page: Page): Promise<string> {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/maria");
  await page.getByTestId("maria-share").click();
  await page.getByTestId("btn-continue-scope").click();
  await expect(page.getByTestId("generate-code")).toBeDisabled();
  await page.getByTestId("share-consent").check();
  await page.getByTestId("generate-code").click();
  const code = (await page.getByTestId("display-access-code").textContent())?.trim() ?? "";
  expect(code).toMatch(CODE_PATTERN);
  return code;
}

async function openAsInsurer(page: Page, code: string) {
  await page.goto("/afianzadora");
  await page.getByTestId("access-code").fill(code);
  await page.getByTestId("open-certificate").click();
}

test("María shares a code that the insurer can open only once", async ({ browser, page }) => {
  const code = await generateCode(page);
  const insurer = await browser.newPage();

  await openAsInsurer(insurer, code.toLowerCase());
  const certificate = insurer.getByTestId("certificate-valid");
  await expect(certificate).toContainText("Verificado por Belo · firma válida");
  await expect(certificate).toContainText("Nivel: Alto");
  await expect(certificate).not.toContainText("Saldo mínimo");
  await expect(certificate).not.toContainText("Concentración");

  // Script step 4, with DEMO_MODE=true: both answers come from the demo cache, without the network.
  await insurer.getByTestId("chat-question").fill("¿Le alcanza para un canon de $2.000.000?");
  await insurer.getByTestId("ask-belo").click();
  const answers = insurer.getByTestId("chat-answer");
  await expect(answers.nth(0)).toHaveText("Sí. El ingreso mensual verificado de María está entre $8.000.000 y $10.500.000, al menos 2 veces un canon de $2.000.000.");
  await expect(insurer.getByTestId("chat-trace").nth(0)).toHaveText("Usó: ingreso vs canon · regla 2× · dato firmado");
  await expect(insurer.getByTestId("chat-question")).toHaveValue("");
  // Messenger layout: the answer sits under its question, and an asked suggestion goes away.
  const firstExchange = insurer.getByTestId("chat-exchange").nth(0);
  const questionBox = await firstExchange.getByText("¿Le alcanza para un canon de $2.000.000?").boundingBox();
  const answerBox = await answers.nth(0).boundingBox();
  expect(answerBox!.y).toBeGreaterThan(questionBox!.y);
  await expect(insurer.getByTestId("suggested-rent")).toHaveCount(0);
  await expect(insurer.getByTestId("suggested-clients")).toBeVisible();

  await insurer.getByTestId("suggested-clients").click();
  await expect(answers.nth(1)).toHaveText("María no autorizó compartir eso.");
  await expect(insurer.getByTestId("chat-trace").nth(1)).toHaveText("Usó: ningún dato del certificado");
  for (const forbidden of ["JWS", "token", "cripto"]) await expect(insurer.locator("main")).not.toContainText(forbidden);

  await openAsInsurer(insurer, code);
  await expect(insurer.getByTestId("certificate-error")).toContainText("ya fue usado");
  await expect(insurer.getByTestId("ask-belo")).toBeDisabled();
});

test("a revoked code and an unknown code are rejected with different messages", async ({ browser, page }) => {
  const code = await generateCode(page);
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByTestId("revoke-code").click();
  await expect(page.getByTestId("revoked-status")).toBeVisible();

  const insurer = await browser.newPage();
  await openAsInsurer(insurer, code);
  await expect(insurer.getByTestId("certificate-error")).toContainText("revocó");

  await openAsInsurer(insurer, "ZZZZZZ");
  await expect(insurer.getByTestId("certificate-error")).toContainText("no existe");
});
