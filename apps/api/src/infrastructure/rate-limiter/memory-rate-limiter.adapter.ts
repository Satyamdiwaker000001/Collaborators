import type { IRateLimiter, RateLimitResult } from './rate-limiter.interface.js';

interface RateLimitBucket {
  tokens: number;
  lastRefillMs: number;
}

/**
 * In-memory token bucket rate-limiter adapter for local development and testing.
 * Notice: For multi-instance production environments, this must be replaced
 * with an atomic Redis-backed sliding window or token bucket implementation.
 */
export class MemoryRateLimiterAdapter implements IRateLimiter {
  private buckets: Map<string, RateLimitBucket> = new Map();
  private readonly maxBuckets = 20_000;

  async consume(key: string, limit: number, windowSeconds: number): Promise<RateLimitResult> {
    const now = Date.now();
    const windowMs = windowSeconds * 1000;

    if (this.buckets.size > this.maxBuckets) {
      for (const [bKey, bVal] of this.buckets.entries()) {
        if (now - bVal.lastRefillMs >= windowMs * 2) {
          this.buckets.delete(bKey);
        }
      }
    }

    let bucket = this.buckets.get(key);

    if (!bucket || now - bucket.lastRefillMs >= windowMs) {
      bucket = {
        tokens: limit,
        lastRefillMs: now,
      };
      this.buckets.set(key, bucket);
    }

    if (bucket.tokens > 0) {
      bucket.tokens -= 1;
      return {
        allowed: true,
        totalLimit: limit,
        remaining: bucket.tokens,
        resetTimeMs: bucket.lastRefillMs + windowMs,
      };
    }

    return {
      allowed: false,
      totalLimit: limit,
      remaining: 0,
      resetTimeMs: bucket.lastRefillMs + windowMs,
    };
  }

  async reset(key: string): Promise<void> {
    this.buckets.delete(key);
  }
}
