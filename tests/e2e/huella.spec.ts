import { expect, test } from "@playwright/test";

test("Huella opens each section and returns to the hub at mobile width", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByTestId("entry-maria").click();
  await expect(page.locator("body")).toHaveJSProperty("scrollWidth", 390);
  await expect(page.getByRole("button", { name: "Ayuda, simulado" })).toBeDisabled();
  await expect(page.getByRole("button", { name: "Notificaciones, simulado" })).toBeDisabled();
  const navigation = page.getByRole("navigation", { name: "Navegación inferior" });
  const navBox = await navigation.boundingBox();
  expect(navBox?.y).toBeGreaterThanOrEqual(740);
  for (const id of ["maria-share", "maria-reserve", "maria-rent"]) {
    const link = page.getByTestId(id);
    await link.evaluate((element) => element.scrollIntoView({ block: "center" }));
    const linkBox = await link.boundingBox();
    expect(linkBox!.y + linkBox!.height).toBeLessThan(navBox!.y);
  }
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

test("María's level reads as high with every payment on time", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/maria/nivel");
  await expect(page.getByTestId("level-on-time-pct")).toHaveText("36 de 36 pagos a tiempo (100 %)");
  await expect(page.getByTestId("level-on-time-bar")).toHaveAttribute("aria-valuenow", "100");
  await expect(page.getByTestId("level-explanation")).toContainText("Cumples el 95 % de pagos a tiempo");
  await expect(page.getByTestId("level-reserve")).toHaveText("Con nivel alto, tu reserva es de 1 canon.");
  await expect(page.locator("body")).toHaveJSProperty("scrollWidth", 390);
});

test("Maria stays in a centered phone frame on wide screens", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/maria");
  const frame = await page.locator("main > div").first().boundingBox();
  expect(frame).not.toBeNull();
  expect(frame!.width).toBeLessThanOrEqual(480);
  expect(Math.abs(frame!.x - (1280 - frame!.width) / 2)).toBeLessThan(2);
});
