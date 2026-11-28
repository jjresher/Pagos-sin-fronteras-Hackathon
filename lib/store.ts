import { Redis } from "@upstash/redis";

/**
 * What the server keeps per shared certificate. The token is the signed JWS that
 * María authorized: it only carries the claims in her scope, never transactions.
 */
export interface CertificateRecord {
  jti: string;
  accessCode: string;
  token: string;
  /** Epoch seconds, same as the `exp` claim. */
  expiresAt: number;
}

export type ConsumeResult = "consumed" | "used" | "revoked" | "missing";

export interface CertificateStore {
  /** Saves a new record. Returns false if the access code is already taken. */
  create(record: CertificateRecord): Promise<boolean>;
  findByCode(accessCode: string): Promise<CertificateRecord | null>;
  findByJti(jti: string): Promise<CertificateRecord | null>;
  isRevoked(jti: string): Promise<boolean>;
  /** Marks the certificate as revoked. Returns false if the jti does not exist. */
  revoke(jti: string): Promise<boolean>;
  /** Atomically marks the code as used. Only one caller ever gets "consumed". */
  consume(accessCode: string): Promise<ConsumeResult>;
}

interface MemoryEntry { record: CertificateRecord; used: boolean; revoked: boolean }

export class MemoryCertificateStore implements CertificateStore {
  private readonly byCode = new Map<string, MemoryEntry>();
  private readonly codeByJti = new Map<string, string>();

  async create(record: CertificateRecord): Promise<boolean> {
    if (this.byCode.has(record.accessCode) || this.codeByJti.has(record.jti)) return false;
    this.byCode.set(record.accessCode, { record: { ...record }, used: false, revoked: false });
    this.codeByJti.set(record.jti, record.accessCode);
    return true;
  }

  async findByCode(accessCode: string): Promise<CertificateRecord | null> {
    const entry = this.byCode.get(accessCode);
    return entry ? { ...entry.record } : null;
  }

  async findByJti(jti: string): Promise<CertificateRecord | null> {
    const code = this.codeByJti.get(jti);
    return code ? this.findByCode(code) : null;
  }

  async isRevoked(jti: string): Promise<boolean> {
    const code = this.codeByJti.get(jti);
    return code ? this.byCode.get(code)?.revoked === true : false;
  }

  async revoke(jti: string): Promise<boolean> {
    const code = this.codeByJti.get(jti);
    const entry = code ? this.byCode.get(code) : undefined;
    if (!entry) return false;
    entry.revoked = true;
    return true;
  }

  // No await between the check and the write, so concurrent calls cannot interleave.
  async consume(accessCode: string): Promise<ConsumeResult> {
    const entry = this.byCode.get(accessCode);
    if (!entry) return "missing";
    if (entry.revoked) return "revoked";
    if (entry.used) return "used";
    entry.used = true;
    return "consumed";
  }
}

const PREFIX = "fianza:cert";
// Keep records a while after expiry so a late open still answers "expired" instead of "not found".
const RETENTION_AFTER_EXPIRY_SECONDS = 7 * 86400;

export class UpstashCertificateStore implements CertificateStore {
  constructor(private readonly redis: Redis) {}

  private ttl(record: CertificateRecord): number {
    const nowSeconds = Math.floor(Date.now() / 1000);
    return Math.max(1, record.expiresAt - nowSeconds + RETENTION_AFTER_EXPIRY_SECONDS);
  }

  async create(record: CertificateRecord): Promise<boolean> {
    const ex = this.ttl(record);
    const created = await this.redis.set(`${PREFIX}:code:${record.accessCode}`, record, { nx: true, ex });
    if (created === null) return false;
    await this.redis.set(`${PREFIX}:jti:${record.jti}`, record.accessCode, { ex });
    return true;
  }

  async findByCode(accessCode: string): Promise<CertificateRecord | null> {
    return this.redis.get<CertificateRecord>(`${PREFIX}:code:${accessCode}`);
  }

  async findByJti(jti: string): Promise<CertificateRecord | null> {
    const code = await this.redis.get<string>(`${PREFIX}:jti:${jti}`);
    return code ? this.findByCode(code) : null;
  }

  async isRevoked(jti: string): Promise<boolean> {
    return (await this.redis.exists(`${PREFIX}:revoked:${jti}`)) === 1;
  }

  async revoke(jti: string): Promise<boolean> {
    const record = await this.findByJti(jti);
    if (!record) return false;
    await this.redis.set(`${PREFIX}:revoked:${jti}`, 1, { ex: this.ttl(record) });
    return true;
  }

  // SET NX is atomic in Redis: across all server instances only one open wins.
  async consume(accessCode: string): Promise<ConsumeResult> {
    const record = await this.findByCode(accessCode);
    if (!record) return "missing";
    if (await this.isRevoked(record.jti)) return "revoked";
    const won = await this.redis.set(`${PREFIX}:used:${accessCode}`, 1, { nx: true, ex: this.ttl(record) });
    return won === null ? "used" : "consumed";
  }
}

type Env = Readonly<Record<string, string | undefined>>;

const globalStore = globalThis as typeof globalThis & { __fianzaCertificateStore?: CertificateStore };

/** Upstash when its variables exist; otherwise one in-memory store per server process. */
export function getCertificateStore(env: Env = process.env): CertificateStore {
  const url = env.UPSTASH_REDIS_REST_URL;
  const token = env.UPSTASH_REDIS_REST_TOKEN;
  if (url && token) return new UpstashCertificateStore(new Redis({ url, token }));
  // globalThis survives Next.js hot reloads in development.
  globalStore.__fianzaCertificateStore ??= new MemoryCertificateStore();
  return globalStore.__fianzaCertificateStore;
}
