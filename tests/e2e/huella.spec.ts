import { expect, test } from "@playwright/test";

test("Huella opens each section and returns to the hub at mobile width", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByTestId("entry-maria").click();
  await page.getByTestId("view-huella").click();
  await expect(page.getByRole("heading", { name: "Mi Huella" })).toBeVisible();

  for (const [name, route] of [["Mi nivel", "nivel"], ["Compartir", "compartir"], ["Reserva", "reserva"], ["Pagar arriendo", "arriendo"]]) {
    await page.getByRole("link", { name: new RegExp(`^${name}`) }).click();
    await expect(page).toHaveURL(new RegExp(`/maria/${route}$`));
    await expect(page.getByText("Concepto para Belo · Hackathon 30X · datos simulados")).toBeVisible();
    await expect(page.locator("body")).toHaveJSProperty("scrollWidth", 390);
    await page.getByRole("link", { name: "Volver" }).click();
    await expect(page).toHaveURL(/\/maria\/huella$/);
  }
  await page.getByRole("link", { name: "Volver" }).click();
  await expect(page).toHaveURL(/\/maria$/);
  await page.getByTestId("shortcut-huella").click();
  await expect(page).toHaveURL(/\/maria\/huella$/);
});
