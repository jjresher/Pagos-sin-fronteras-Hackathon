import type { Redis } from "@upstash/redis";

/** Minimal in-memory stand-in for the Upstash client: only the calls the stores use. */
class FakeRedis {
  private readonly data = new Map<string, unknown>();

  async set(key: string, value: unknown, options?: { nx?: boolean; ex?: number }): Promise<"OK" | null> {
    if (options?.nx && this.data.has(key)) return null;
    this.data.set(key, structuredClone(value));
    return "OK";
  }

  async get<T>(key: string): Promise<T | null> {
    return this.data.has(key) ? (structuredClone(this.data.get(key)) as T) : null;
  }

  async exists(key: string): Promise<number> {
    return this.data.has(key) ? 1 : 0;
  }

  async rpush(key: string, value: unknown): Promise<number> {
    const list = (this.data.get(key) as unknown[] | undefined) ?? [];
    list.push(structuredClone(value));
    this.data.set(key, list);
    return list.length;
  }

  async lrange<T>(key: string, start: number, stop: number): Promise<T[]> {
    const list = (this.data.get(key) as T[] | undefined) ?? [];
    return structuredClone(list.slice(start, stop === -1 ? undefined : stop + 1));
  }
}

export function fakeRedis(): Redis {
  return new FakeRedis() as unknown as Redis;
}
