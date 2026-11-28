import { generateKeyPairSync } from "node:crypto";
import { defineConfig, devices } from "@playwright/test";

// The certificate routes need signing keys. CI and fresh clones have no .env.local,
// so the test server gets a throwaway pair unless real ones are already set.
function signingKeysEnv(): Record<string, string> {
  if (process.env.CERT_PRIVATE_KEY_PEM && process.env.CERT_PUBLIC_KEY_PEM) return {};
  const { privateKey, publicKey } = generateKeyPairSync("ec", { namedCurve: "P-256" });
  return {
    CERT_PRIVATE_KEY_PEM: privateKey.export({ type: "pkcs8", format: "pem" }).toString(),
    CERT_PUBLIC_KEY_PEM: publicKey.export({ type: "spki", format: "pem" }).toString(),
  };
}

export default defineConfig({
  testDir: "./tests/e2e",
  use: { baseURL: "http://127.0.0.1:3000", ...devices["Desktop Chrome"] },
  webServer: {
    command: "npm run dev -- --hostname 127.0.0.1",
    url: "http://127.0.0.1:3000",
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    env: signingKeysEnv(),
  },
});
