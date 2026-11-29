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

  async incrby(key: string, increment: number): Promise<number> {
    const value = Number(this.data.get(key) ?? 0) + increment;
    this.data.set(key, value);
    return value;
  }

  async decrby(key: string, decrement: number): Promise<number> {
    return this.incrby(key, -decrement);
  }

  async rpush(key: string, value: unknown): Promise<number> {
    const list = (this.data.get(key) as unknown[] | undefined) ?? [];
    list.push(structuredClone(value));
    this.data.set(key, list);
    return list.length;
  }

  async del(...keys: string[]): Promise<number> {
    return keys.filter((key) => this.data.delete(key)).length;
  }

  private readonly cursors = new Map<string, string>();

  /**
   * Supports only `prefix*` patterns. Pages by `count` and, like Redis, keeps returning
   * keys that exist for the whole iteration even if others are deleted in between.
   */
  async scan(cursor: string | number, options: { match: string; count?: number }): Promise<[string, string[]]> {
    const prefix = options.match.replace(/\*$/, "");
    const after = String(cursor) === "0" ? "" : (this.cursors.get(String(cursor)) ?? "");
    const remaining = [...this.data.keys()].filter((key) => key.startsWith(prefix) && key > after).sort();
    const page = remaining.slice(0, options.count ?? 10);
    if (page.length === remaining.length) return ["0", page];
    const next = String(this.cursors.size + 1);
    this.cursors.set(next, page[page.length - 1]);
    return [next, page];
  }

  async lrange<T>(key: string, start: number, stop: number): Promise<T[]> {
    const list = (this.data.get(key) as T[] | undefined) ?? [];
    return structuredClone(list.slice(start, stop === -1 ? undefined : stop + 1));
  }
}

export function fakeRedis(): Redis {
  return new FakeRedis() as unknown as Redis;
}
