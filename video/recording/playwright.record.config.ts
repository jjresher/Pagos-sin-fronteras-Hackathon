import { generateKeyPairSync } from "node:crypto";
import { defineConfig } from "@playwright/test";

// Records the real product journey for slide 6 of the pitch video (issue #54).
// Port 3200 so it never collides with `npm run dev` (3000) or `npm run e2e` (3100).
// A production build, so the recording shows no dev-mode indicator or compile pauses.
const PORT = 3200;

// Throwaway signing keys, as in the root playwright.config.ts.
function signingKeysEnv(): Record<string, string> {
  if (process.env.CERT_PRIVATE_KEY_PEM && process.env.CERT_PUBLIC_KEY_PEM) return {};
  const { privateKey, publicKey } = generateKeyPairSync("ec", { namedCurve: "P-256" });
  return {
    CERT_PRIVATE_KEY_PEM: privateKey.export({ type: "pkcs8", format: "pem" }).toString(),
    CERT_PUBLIC_KEY_PEM: publicKey.export({ type: "spki", format: "pem" }).toString(),
  };
}

export default defineConfig({
  testDir: ".",
  testMatch: /.*\.record\.ts/,
  outputDir: "../../test-results/video-recording",
  workers: 1,
  retries: 0,
  timeout: 240_000,
  use: { baseURL: `http://127.0.0.1:${PORT}` },
  webServer: {
    command: `npm run build && npm run start -- --hostname 127.0.0.1 --port ${PORT}`,
    cwd: "../..",
    url: `http://127.0.0.1:${PORT}`,
    reuseExistingServer: false,
    timeout: 400_000,
    env: { DEMO_MODE: "true", UPSTASH_REDIS_REST_URL: "", UPSTASH_REDIS_REST_TOKEN: "", GEMINI_API_KEY: "", ...signingKeysEnv() },
  },
});
