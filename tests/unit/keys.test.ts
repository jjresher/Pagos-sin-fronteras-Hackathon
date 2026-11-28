import { createPrivateKey, createPublicKey, sign, verify } from "node:crypto";
import { execFileSync } from "node:child_process";
import { describe, expect, it } from "vitest";

describe("generated certificate keys", () => {
  it("produces a matching ES256 key pair", () => {
    const output = execFileSync(process.execPath, ["scripts/generate-keys.mjs"], {
      encoding: "utf8",
    });
    const entries = Object.fromEntries(
      output.trim().split("\n").map((line) => {
        const separator = line.indexOf("=");
        return [line.slice(0, separator), JSON.parse(line.slice(separator + 1)) as string];
      }),
    );
    const privateKey = createPrivateKey(entries.CERT_PRIVATE_KEY_PEM);
    const publicKey = createPublicKey(entries.CERT_PUBLIC_KEY_PEM);
    const message = Buffer.from("Fianza Belo");
    const signature = sign("sha256", message, privateKey);

    expect(privateKey.asymmetricKeyType).toBe("ec");
    expect(verify("sha256", message, publicKey, signature)).toBe(true);
  });
});
