import { expect, test } from "@playwright/test";

test("Maria's mobile home links to share, reserve and rent without moving money", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/maria");
  await expect(page.getByRole("heading", { name: "Fianza Belo" })).toBeVisible();
  await expect(page.getByText("Alto", { exact: true })).toBeVisible();

  for (const [id, href] of [["maria-share", "/maria/compartir"], ["maria-reserve", "/maria/reserva"], ["maria-rent", "/maria/arriendo"]]) {
    const link = page.getByTestId(id);
    await expect(link).toHaveAttribute("href", href);
    expect((await link.boundingBox())?.height).toBeGreaterThanOrEqual(44);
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
