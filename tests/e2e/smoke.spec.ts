import { expect, test } from "@playwright/test";

test("the entry opens both demo journeys", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Huella", exact: true })).toBeVisible();
  await expect(page.getByTestId("entry-maria")).toHaveAttribute("href", "/maria");
  await expect(page.getByTestId("entry-insurer")).toHaveAttribute("href", "/afianzadora");
  await page.getByTestId("entry-insurer").click();
  await expect(page).toHaveURL(/\/afianzadora$/);
  await expect(page.getByLabel("Código de acceso")).toBeVisible();
  await page.goto("/");
  await page.getByTestId("entry-maria").click();
  await expect(page.getByTestId("view-huella")).toBeVisible();
});
