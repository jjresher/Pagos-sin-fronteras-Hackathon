import { copyFileSync, mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { expect, test, type Browser, type Frame, type FrameLocator, type Page } from "@playwright/test";

// Real product recording for slide 6 of the pitch video (issue #54): María shares, the
// insurer verifies and asks Belo, María locks her reserve and the bond is issued, then
// Simón's contrast. Real app, real API, DEMO_MODE=true; only the labels outside the two
// iframes belong to the harness.

const HERE = path.dirname(fileURLToPath(import.meta.url));
const OUT_DIR = path.resolve(HERE, "../public/demo");
const VIDEO_NAME = "demo-slide6";
const FRAMES_DIR = process.env.DEMO_FRAMES_DIR;

type Marker = { t: number; id: string; caption: string };

const HARNESS = (origin: string) => `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><style>
  html, body { margin: 0; width: 1920px; height: 1080px; overflow: hidden; background: #0e1411; font-family: "Segoe UI", system-ui, sans-serif; }
  .label { position: absolute; color: #c9d4cd; font-size: 22px; font-weight: 600; letter-spacing: .01em; }
  .label span { color: #2df5ae; }
  #phone { position: absolute; left: 88px; top: 150px; width: 390px; height: 844px; border: 0; border-radius: 34px;
           box-shadow: 0 0 0 10px #1f2723, 0 0 0 11px #36423b, 0 24px 60px rgba(0,0,0,.55); background: #1a1a1a; }
  #insurer { position: absolute; left: 576px; top: 122px; width: 1280px; height: 900px; border: 0; border-radius: 14px;
             box-shadow: 0 0 0 1px #36423b, 0 24px 60px rgba(0,0,0,.55); background: #fff; }
</style></head><body>
  <div class="label" id="phone-label" style="left: 88px; top: 92px;"><span>María</span> · app de Belo</div>
  <div class="label" style="left: 576px; top: 70px;"><span>Afianzadora</span> · portal</div>
  <iframe id="phone" name="phone" src="${origin}/maria"></iframe>
  <iframe id="insurer" name="insurer" src="${origin}/afianzadora"></iframe>
</body></html>`;

/** Pauses that make the recording readable; zero during the warm-up pass. */
function pacer(page: Page, factor: number) {
  return (ms: number) => (factor > 0 ? page.waitForTimeout(ms * factor) : Promise.resolve());
}

async function journey(browser: Browser, baseURL: string, record: boolean) {
  const context = await browser.newContext({
    viewport: { width: 1920, height: 1080 },
    deviceScaleFactor: 1,
    locale: "es-CO",
    ...(record ? { recordVideo: { dir: path.resolve(HERE, "../../test-results/video-raw"), size: { width: 1920, height: 1080 } } } : {}),
  });
  const page = await context.newPage();
  const t0 = Date.now();
  const markers: Marker[] = [];
  const mark = (id: string, caption: string) => markers.push({ t: Math.round((Date.now() - t0) / 100) / 10, id, caption });
  const pause = pacer(page, record ? 1 : 0);
  const typeDelay = record ? 70 : 0;
  const shot = async (name: string) => {
    if (record && FRAMES_DIR) await page.screenshot({ path: path.join(FRAMES_DIR, `${name}.png`) });
  };

  await page.setContent(HARNESS(baseURL));
  const phone: FrameLocator = page.frameLocator("#phone");
  const insurer: FrameLocator = page.frameLocator("#insurer");
  const phoneFrame = (): Frame => page.frame({ name: "phone" })!;
  const insurerFrame = (): Frame => page.frame({ name: "insurer" })!;
  await expect(phone.getByTestId("display-level")).toHaveText("Alto");
  await expect(insurer.getByTestId("access-code")).toBeVisible();

  // 1. María sees her level, chooses what to share, consents and generates her code.
  mark("maria-share", "María ve su nivel Alto y elige qué compartir");
  await pause(2600);
  await phone.getByTestId("maria-share").click();
  await expect(phone.getByTestId("btn-continue-scope")).toBeVisible();
  await pause(2200);
  await shot("01-scope");
  await phone.getByTestId("btn-continue-scope").click();
  await expect(phone.getByTestId("generate-code")).toBeDisabled();
  await pause(900);
  await phone.getByTestId("share-consent").check();
  await pause(700);
  await phone.getByTestId("generate-code").click();
  await expect(phone.getByTestId("display-access-code")).toHaveText(/^[A-HJ-NP-Z2-9]{6}$/);
  mark("maria-code", "Autoriza y genera su código de un solo uso");
  const mariaCode = (await phone.getByTestId("display-access-code").innerText()).trim();
  await pause(2000);
  await shot("02-code");

  // 2. The insurer opens the certificate.
  mark("insurer-verify", "La afianzadora ingresa el código y abre el certificado");
  await insurer.getByTestId("access-code").click();
  await insurer.getByTestId("access-code").pressSequentially(mariaCode, { delay: typeDelay * 2 });
  await pause(400);
  await insurer.getByTestId("open-certificate").click();
  const certificate = insurer.getByTestId("certificate-valid");
  await expect(certificate).toContainText("Verificado por Belo · firma válida");
  await expect(certificate).toContainText("Vence el");
  mark("insurer-verified", "Verificado por Belo · firma válida, con fecha de vencimiento");
  await pause(3000);
  await shot("03-verified");

  // 3. Ask Belo: one answer within the authorized data, one refusal.
  mark("ai-rent", "Pregúntale a Belo: ¿le alcanza para un canon de $2.000.000?");
  await insurer.getByTestId("chat-question").click();
  await insurer.getByTestId("chat-question").pressSequentially("¿Le alcanza para un canon de $2.000.000?", { delay: typeDelay / 2 });
  await insurer.getByTestId("ask-belo").click();
  await expect(insurer.getByTestId("chat-answer").nth(0)).toContainText("Sí. El ingreso mensual verificado de María");
  await insurer.getByTestId("chat-answer").nth(0).scrollIntoViewIfNeeded();
  mark("ai-rent-answer", "Belo responde que sí, con el rango verificado");
  await pause(3200);
  await shot("04-ai-yes");
  mark("ai-clients", "¿Cuánto le paga cada cliente? Belo dice que no");
  await insurer.getByTestId("chat-question").click();
  await insurer.getByTestId("chat-question").pressSequentially("¿Cuánto le paga cada cliente?", { delay: typeDelay / 2 });
  await insurer.getByTestId("ask-belo").click();
  await expect(insurer.getByTestId("chat-answer").nth(1)).toHaveText("María no autorizó compartir eso.");
  await insurer.getByTestId("chat-answer").nth(1).scrollIntoViewIfNeeded();
  await pause(3000);
  await shot("05-ai-no");

  // 4. María creates, completes and locks her reserve, confirming each step.
  await phoneFrame().goto(`${baseURL}/maria/reserva`);
  await expect(phone.getByTestId("reserve-status")).toHaveText("Sin reserva");
  mark("maria-reserve", "María arma su reserva y confirma cada paso");
  await pause(900);
  const steps = [
    ["start-reserve", "confirm-reserve", "En construcción"],
    ["start-contribute", "confirm-contribute", "Completa, sin bloquear"],
    ["start-lock", "confirm-lock", "Bloqueada a favor de la afianzadora"],
  ] as const;
  for (const [start, confirm, status] of steps) {
    await phone.getByTestId(start).click();
    await expect(phone.getByTestId("confirm-panel")).toBeVisible();
    await phone.getByTestId(confirm).scrollIntoViewIfNeeded();
    await pause(1300);
    if (start === "start-lock") {
      await shot("06-lock-confirm");
      mark("maria-lock", "Bloquea la reserva a favor de la afianzadora");
    }
    await phone.getByTestId(confirm).click();
    await expect(phone.getByTestId("reserve-status")).toHaveText(status);
    await phone.getByTestId("reserve-status").scrollIntoViewIfNeeded();
    await pause(1100);
  }
  await pause(500);

  mark("bond-issue", "La afianzadora emite la fianza y confirma");
  await insurer.getByTestId("issue-bond").scrollIntoViewIfNeeded();
  await pause(500);
  await insurer.getByTestId("issue-bond").click();
  await expect(insurer.getByTestId("bond-confirm-panel")).toContainText("canon de $2.000.000");
  await insurer.getByTestId("confirm-bond").scrollIntoViewIfNeeded();
  await pause(1100);
  await shot("07-bond-confirm");
  await insurer.getByTestId("confirm-bond").click();
  await expect(insurer.getByTestId("bond-fee")).toHaveText("2 % · $40.000");
  await insurer.getByTestId("bond-issued").scrollIntoViewIfNeeded();
  mark("bond-issued", "Fianza emitida: 2 % · $40.000 al mes");
  await pause(3000);
  await shot("08-bond-issued");

  // 5. Simón: level Bajo, 30 de 36, shares his code; his reserve stays partial and the bond pending.
  await page.evaluate(() => { document.querySelector("#phone-label span")!.textContent = "Simón"; });
  // The portal starts a new application, so María's certificate is not next to Simón's level.
  await Promise.all([phoneFrame().goto(`${baseURL}/simon/nivel`), insurerFrame().goto(`${baseURL}/afianzadora`)]);
  await expect(phone.getByTestId("display-level")).toHaveText("Bajo");
  await expect(phone.getByTestId("level-on-time")).toHaveText("30 de 36");
  mark("simon-level", "Simón: nivel Bajo, 30 de 36 pagos a tiempo");
  await pause(1600);
  await phone.getByTestId("level-reserve").scrollIntoViewIfNeeded();
  await expect(phone.getByTestId("level-reserve")).toContainText("3 cánones");
  await pause(2200);
  await shot("09-simon-level");

  await phoneFrame().goto(`${baseURL}/simon/compartir`);
  mark("simon-share", "Simón también comparte su código");
  await pause(700);
  await phone.getByTestId("btn-continue-scope").click();
  await phone.getByTestId("share-consent").check();
  await pause(500);
  await phone.getByTestId("generate-code").click();
  await expect(phone.getByTestId("display-access-code")).toHaveText(/^[A-HJ-NP-Z2-9]{6}$/);
  const simonCode = (await phone.getByTestId("display-access-code").innerText()).trim();
  await pause(1200);

  await insurer.getByTestId("access-code").click();
  await insurer.getByTestId("access-code").pressSequentially(simonCode, { delay: typeDelay });
  await insurer.getByTestId("open-certificate").click();
  await expect(certificate).toContainText("Verificado por Belo · firma válida");
  await expect(certificate).toContainText("Nivel: Bajo");
  await expect(certificate).toContainText("Pagos a tiempo: 30 de 36");
  mark("simon-verified", "La afianzadora abre el certificado de Simón");
  await pause(2200);
  await shot("10-simon-verified");

  await phoneFrame().goto(`${baseURL}/simon/reserva`);
  await expect(phone.getByTestId("reserve-status")).toHaveText("Sin reserva");
  mark("simon-reserve", "Su reserva es de 3 cánones: aparta sus US$300");
  await pause(600);
  await phone.getByTestId("start-reserve").click();
  await expect(phone.getByTestId("confirm-panel")).toBeVisible();
  await phone.getByTestId("confirm-reserve").scrollIntoViewIfNeeded();
  await pause(1000);
  await phone.getByTestId("confirm-reserve").click();
  await expect(phone.getByTestId("reserve-status")).toHaveText("En construcción");
  await expect(phone.getByTestId("start-contribute")).toHaveText("Apartar US$300");
  await pause(400);
  await phone.getByTestId("start-contribute").click();
  await expect(phone.getByTestId("confirm-panel")).toContainText("no se podrá bloquear hasta completar la meta de US$1.500");
  await phone.getByTestId("confirm-contribute").scrollIntoViewIfNeeded();
  await pause(1100);
  await shot("11-simon-contribute-confirm");
  await phone.getByTestId("confirm-contribute").click();
  await expect(phone.getByTestId("reserve-progress")).toHaveText("US$300 de US$1.500");
  await expect(phone.getByTestId("reserve-remaining")).toHaveText("faltan US$1.200");
  await phone.getByTestId("reserve-progress").scrollIntoViewIfNeeded();
  mark("simon-partial", "US$300 de US$1.500: faltan US$1.200");
  await pause(2000);
  await shot("12-simon-partial");

  mark("simon-pending", "La fianza de Simón queda pendiente, no rechazada");
  await insurer.getByTestId("issue-bond").scrollIntoViewIfNeeded();
  await insurer.getByTestId("issue-bond").click();
  await expect(insurer.getByTestId("bond-confirm-panel")).toBeVisible();
  await pause(800);
  await insurer.getByTestId("confirm-bond").click();
  const pending = insurer.getByTestId("bond-pending");
  await expect(pending).toContainText("Pendiente: falta completar y bloquear la reserva");
  await expect(insurer.getByTestId("bond-issued")).toHaveCount(0);
  for (const definitive of ["rechaz", "denegad", "no aprob"]) await expect(insurer.locator("main")).not.toContainText(definitive);
  await pending.scrollIntoViewIfNeeded();
  await pause(3400);
  await shot("13-simon-pending");
  const duration = Math.round((Date.now() - t0) / 100) / 10;

  const video = page.video();
  await context.close();
  return { markers, duration, video };
}

test("records slide 6: María's journey and Simón's contrast on the real app", async ({ browser, baseURL, request }) => {
  const origin = baseURL!;
  // Warm-up pass without pauses or video, so no dev-mode compile shows up in the recording.
  expect((await request.post("/api/demo/reset")).ok()).toBe(true);
  await journey(browser, origin, false);

  expect((await request.post("/api/demo/reset")).ok()).toBe(true);
  if (FRAMES_DIR) mkdirSync(FRAMES_DIR, { recursive: true });
  const { markers, duration, video } = await journey(browser, origin, true);

  mkdirSync(OUT_DIR, { recursive: true });
  copyFileSync(await video!.path(), path.join(OUT_DIR, `${VIDEO_NAME}.webm`));
  writeFileSync(path.join(OUT_DIR, `${VIDEO_NAME}.json`), `${JSON.stringify(markers, null, 2)}\n`);
  console.log(`duration ${duration}s`, JSON.stringify(markers));

  // Leave the server at its seed.
  expect((await request.post("/api/demo/reset")).ok()).toBe(true);
});
