import type { ICacheService } from './cache.interface.js';

/**
 * Lightweight Upstash Redis REST adapter (zero extra npm dependencies).
 * Works cleanly on serverless and free-tier hosts like Render without persistent TCP sockets.
 */
export class UpstashRedisCacheAdapter implements ICacheService {
  private readonly baseUrl: string;
  private readonly token: string;

  constructor(url: string, token: string) {
    this.baseUrl = url.replace(/\/+$/, '');
    this.token = token;
  }

  private async command<T = unknown>(args: Array<string | number>): Promise<T> {
    const res = await fetch(this.baseUrl, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(args),
    });

    if (!res.ok) {
      const text = await res.text().catch(() => '');
      throw new Error(`Upstash Redis HTTP ${res.status}: ${text.slice(0, 200)}`);
    }

    const body = (await res.json()) as { result?: T; error?: string };
    if (body.error) {
      throw new Error(`Upstash Redis error: ${body.error}`);
    }
    return body.result as T;
  }

  async get<T>(key: string): Promise<T | null> {
    const raw = await this.command<string | null>(['GET', key]);
    if (raw === null || raw === undefined) return null;
    try {
      return JSON.parse(raw) as T;
    } catch {
      return raw as unknown as T;
    }
  }

  async set<T>(key: string, value: T, ttlSeconds?: number): Promise<void> {
    const serialized = JSON.stringify(value);
    if (ttlSeconds && ttlSeconds > 0) {
      await this.command(['SET', key, serialized, 'EX', Math.ceil(ttlSeconds)]);
    } else {
      await this.command(['SET', key, serialized]);
    }
  }

  async delete(key: string): Promise<void> {
    await this.command(['DEL', key]);
  }

  async deleteByPrefix(prefix: string): Promise<void> {
    let cursor = '0';
    const matchPattern = `${prefix}*`;
    do {
      const result = await this.command<[string, string[]]>([
        'SCAN',
        cursor,
        'MATCH',
        matchPattern,
        'COUNT',
        100,
      ]);
      if (!Array.isArray(result) || result.length < 2) break;
      cursor = String(result[0]);
      const keys = Array.isArray(result[1]) ? result[1] : [];
      if (keys.length > 0) {
        await this.command(['DEL', ...keys]);
      }
    } while (cursor !== '0');
  }

  async has(key: string): Promise<boolean> {
    const count = await this.command<number>(['EXISTS', key]);
    return Number(count) > 0;
  }

  async clear(): Promise<void> {
    // Only clear Collaborators-scoped prefixes via SCAN to stay safe on shared Redis instances
    await this.deleteByPrefix('user:');
    await this.deleteByPrefix('session:');
  }
}

export function isUpstashRedisConfigured(): boolean {
  return Boolean(
    process.env.UPSTASH_REDIS_REST_URL?.trim() &&
      process.env.UPSTASH_REDIS_REST_TOKEN?.trim(),
  );
}

export function createDefaultCacheAdapter(fallback: ICacheService): ICacheService {
  const url = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
  if (url && token) {
    return new UpstashRedisCacheAdapter(url, token);
  }
  return fallback;
}
