import { Redis } from "@upstash/redis";
import { copSpent } from "./balance";
import type { Bond, Reserve, Transaction } from "./types";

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
  /** Deletes every certificate, code and mark. Demo only. */
  reset(): Promise<void>;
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

  async reset(): Promise<void> {
    this.byCode.clear();
    this.codeByJti.clear();
  }
}

/**
 * Deletes only the keys under `prefix:` with SCAN + DEL, in batches. Never FLUSHALL:
 * the Redis database may hold keys that are not this project's.
 */
async function deleteByPrefix(redis: Redis, prefix: string): Promise<void> {
  let cursor = "0";
  do {
    const [next, keys] = await redis.scan(cursor, { match: `${prefix}:*`, count: 100 });
    if (keys.length > 0) await redis.del(...keys);
    cursor = String(next);
  } while (cursor !== "0");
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

  async reset(): Promise<void> {
    await deleteByPrefix(this.redis, PREFIX);
  }
}

export type RentPaymentResult = "added" | "already_paid" | "insufficient_funds";

/** Simulated money state: reserves, issued bonds and rent payments added to the history. */
export interface SimulationStore {
  getReserve(personId: string): Promise<Reserve | null>;
  saveReserve(reserve: Reserve): Promise<void>;
  /** Stores the bond only if its certificate has none yet; otherwise returns the existing one. */
  issueBond(bond: Bond): Promise<{ bond: Bond; created: boolean }>;
  /**
   * Records a rent payment once per person and due date, only if the person's simulated
   * COP payments (this one included) stay within `limitCOP`, the seed COP balance. The
   * check and the write are atomic, so concurrent payments never discount twice.
   */
  addRentPayment(transaction: Transaction & { dueDate: string }, limitCOP: number): Promise<RentPaymentResult>;
  listPayments(personId: string): Promise<Transaction[]>;
  /** Deletes every reserve, bond and simulated payment. Demo only. */
  reset(): Promise<void>;
}

export class MemorySimulationStore implements SimulationStore {
  private readonly reserves = new Map<string, Reserve>();
  private readonly bonds = new Map<string, Bond>();
  private readonly payments = new Map<string, Transaction[]>();

  async getReserve(personId: string): Promise<Reserve | null> {
    const reserve = this.reserves.get(personId);
    return reserve ? { ...reserve } : null;
  }

  async saveReserve(reserve: Reserve): Promise<void> {
    this.reserves.set(reserve.personId, { ...reserve });
  }

  async issueBond(bond: Bond): Promise<{ bond: Bond; created: boolean }> {
    const existing = this.bonds.get(bond.certJti);
    if (existing) return { bond: { ...existing }, created: false };
    this.bonds.set(bond.certJti, { ...bond });
    return { bond: { ...bond }, created: true };
  }

  // No await between the checks and the write, so concurrent calls cannot interleave.
  async addRentPayment(transaction: Transaction & { dueDate: string }, limitCOP: number): Promise<RentPaymentResult> {
    const list = this.payments.get(transaction.personId) ?? [];
    if (list.some((item) => item.category === "rent" && item.dueDate === transaction.dueDate)) return "already_paid";
    if (copSpent(list) + copSpent([transaction]) > limitCOP) return "insufficient_funds";
    this.payments.set(transaction.personId, [...list, { ...transaction }]);
    return "added";
  }

  async listPayments(personId: string): Promise<Transaction[]> {
    return (this.payments.get(personId) ?? []).map((item) => ({ ...item }));
  }

  async reset(): Promise<void> {
    this.reserves.clear();
    this.bonds.clear();
    this.payments.clear();
  }
}

const SIM_PREFIX = "fianza:sim";

export class UpstashSimulationStore implements SimulationStore {
  constructor(private readonly redis: Redis) {}

  async getReserve(personId: string): Promise<Reserve | null> {
    return this.redis.get<Reserve>(`${SIM_PREFIX}:reserve:${personId}`);
  }

  async saveReserve(reserve: Reserve): Promise<void> {
    await this.redis.set(`${SIM_PREFIX}:reserve:${reserve.personId}`, reserve);
  }

  // SET NX: two insurers clicking at once still get a single bond per certificate.
  async issueBond(bond: Bond): Promise<{ bond: Bond; created: boolean }> {
    const key = `${SIM_PREFIX}:bond:${bond.certJti}`;
    if ((await this.redis.set(key, bond, { nx: true })) !== null) return { bond, created: true };
    const existing = await this.redis.get<Bond>(key);
    return existing ? { bond: existing, created: false } : { bond, created: true };
  }

  // SET NX keeps one payment per due date; INCRBY on a spent counter is atomic across
  // instances, so two payments can never spend the same pesos. A payment that would go
  // over the limit gives its pesos and its due date back.
  async addRentPayment(transaction: Transaction & { dueDate: string }, limitCOP: number): Promise<RentPaymentResult> {
    const rentKey = `${SIM_PREFIX}:rent:${transaction.personId}:${transaction.dueDate}`;
    const won = await this.redis.set(rentKey, 1, { nx: true });
    if (won === null) return "already_paid";
    const amount = copSpent([transaction]);
    const spentKey = `${SIM_PREFIX}:spent-cop:${transaction.personId}`;
    if ((await this.redis.incrby(spentKey, amount)) > limitCOP) {
      await this.redis.decrby(spentKey, amount);
      await this.redis.del(rentKey);
      return "insufficient_funds";
    }
    await this.redis.rpush(`${SIM_PREFIX}:payments:${transaction.personId}`, transaction);
    return "added";
  }

  async listPayments(personId: string): Promise<Transaction[]> {
    return this.redis.lrange<Transaction>(`${SIM_PREFIX}:payments:${personId}`, 0, -1);
  }

  async reset(): Promise<void> {
    await deleteByPrefix(this.redis, SIM_PREFIX);
  }
}

type Env = Readonly<Record<string, string | undefined>>;

function redisFromEnv(env: Env): Redis | null {
  const url = env.UPSTASH_REDIS_REST_URL;
  const token = env.UPSTASH_REDIS_REST_TOKEN;
  return url && token ? new Redis({ url, token }) : null;
}

// globalThis survives Next.js hot reloads in development.
const globalStores = globalThis as typeof globalThis & {
  __fianzaCertificateStore?: CertificateStore;
  __fianzaSimulationStore?: SimulationStore;
};

/** Upstash when its variables exist; otherwise one in-memory store per server process. */
export function getCertificateStore(env: Env = process.env): CertificateStore {
  const redis = redisFromEnv(env);
  if (redis) return new UpstashCertificateStore(redis);
  globalStores.__fianzaCertificateStore ??= new MemoryCertificateStore();
  return globalStores.__fianzaCertificateStore;
}

/** Upstash when its variables exist; otherwise one in-memory store per server process. */
export function getSimulationStore(env: Env = process.env): SimulationStore {
  const redis = redisFromEnv(env);
  if (redis) return new UpstashSimulationStore(redis);
  globalStores.__fianzaSimulationStore ??= new MemorySimulationStore();
  return globalStores.__fianzaSimulationStore;
}
