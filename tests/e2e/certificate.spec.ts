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

  await openAsInsurer(insurer, code);
  await expect(insurer.getByTestId("certificate-error")).toContainText("ya fue usado");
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
