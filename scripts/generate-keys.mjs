import { generateKeyPairSync } from "node:crypto";

const { privateKey, publicKey } = generateKeyPairSync("ec", { namedCurve: "P-256" });
const privatePem = privateKey.export({ type: "pkcs8", format: "pem" });
const publicPem = publicKey.export({ type: "spki", format: "pem" });

process.stdout.write(`CERT_PRIVATE_KEY_PEM=${JSON.stringify(privatePem)}\n`);
process.stdout.write(`CERT_PUBLIC_KEY_PEM=${JSON.stringify(publicPem)}\n`);
