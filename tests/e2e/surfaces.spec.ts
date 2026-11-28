import { expect, test } from "@playwright/test";

test("Maria's mobile shell exposes the planned actions without moving money", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/maria");
  await expect(page.getByRole("heading", { name: "Fianza Belo" })).toBeVisible();
  await expect(page.getByText("Alto", { exact: true })).toBeVisible();
  const shareLink = page.getByTestId("maria-share");
  await expect(shareLink).toBeEnabled();
  expect((await shareLink.boundingBox())?.height).toBeGreaterThanOrEqual(44);

  for (const id of ["maria-reserve", "maria-rent"]) {
    const button = page.getByTestId(id);
    await expect(button).toBeDisabled();
    expect((await button.boundingBox())?.height).toBeGreaterThanOrEqual(44);
  }
  await expect(page.getByText("Concepto para Belo · Hackathon 30X · datos simulados")).toBeVisible();
});

test("insurer shell labels access code and keeps unimplemented verification disabled", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/afianzadora");
  await expect(page.getByLabel("Código de acceso")).toBeVisible();
  await expect(page.getByTestId("open-certificate")).toBeDisabled();
  await expect(page.getByText("Concepto para Belo · Hackathon 30X · datos simulados")).toBeVisible();
});
