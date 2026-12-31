import type { IRateLimiter, RateLimitResult } from './rate-limiter.interface.js';
import { MemoryRateLimiterAdapter } from './memory-rate-limiter.adapter.js';
import { logger } from '../../config/logger.js';

/**
 * Atomic Upstash Redis REST rate limiter (zero extra npm dependencies).
 * Uses INCR + PTTL + PEXPIRE so limits are shared across restarts and instances.
 * Falls back gracefully to in-memory limiting on transient Redis errors.
 */
export class UpstashRedisRateLimiterAdapter implements IRateLimiter {
  private readonly baseUrl: string;
  private readonly token: string;
  private readonly fallback: MemoryRateLimiterAdapter;

  constructor(url: string, token: string, fallback = new MemoryRateLimiterAdapter()) {
    this.baseUrl = url.replace(/\/+$/, '');
    this.token = token;
    this.fallback = fallback;
  }

  private async pipeline(commands: Array<Array<string | number>>): Promise<Array<{ result?: unknown; error?: string }>> {
    const res = await fetch(`${this.baseUrl}/pipeline`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(commands),
    });

    if (!res.ok) {
      const text = await res.text().catch(() => '');
      throw new Error(`Upstash Redis HTTP ${res.status}: ${text.slice(0, 200)}`);
    }

    return (await res.json()) as Array<{ result?: unknown; error?: string }>;
  }

  async consume(key: string, limit: number, windowSeconds: number): Promise<RateLimitResult> {
    const windowMs = Math.max(1, windowSeconds) * 1000;
    const now = Date.now();

    try {
      const results = await this.pipeline([
        ['INCR', key],
        ['PTTL', key],
      ]);

      const count = Number(results[0]?.result ?? 1);
      let pttl = Number(results[1]?.result ?? -1);

      if (count === 1 || pttl <= 0) {
        await this.pipeline([['PEXPIRE', key, windowMs]]);
        pttl = windowMs;
      }

      const remaining = Math.max(0, limit - count);
      const allowed = count <= limit;

      return {
        allowed,
        totalLimit: limit,
        remaining,
        resetTimeMs: now + pttl,
      };
    } catch (err: any) {
      logger.warn({ err: err?.message || err, key }, 'Redis rate limit failed; falling back to memory');
      return this.fallback.consume(key, limit, windowSeconds);
    }
  }

  async reset(key: string): Promise<void> {
    try {
      await this.pipeline([['DEL', key]]);
    } catch {
      // Non-fatal
    }
    await this.fallback.reset(key);
  }
}

export function isUpstashRateLimiterConfigured(): boolean {
  return Boolean(
    process.env.UPSTASH_REDIS_REST_URL?.trim() &&
      process.env.UPSTASH_REDIS_REST_TOKEN?.trim(),
  );
}

export function createDefaultRateLimiterAdapter(fallback: IRateLimiter): IRateLimiter {
  const url = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
  if (url && token) {
    return new UpstashRedisRateLimiterAdapter(url, token);
  }
  return fallback;
}
