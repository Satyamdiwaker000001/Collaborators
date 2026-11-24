import type { IRateLimiter, RateLimitResult } from './rate-limiter.interface.js';
import { MemoryRateLimiterAdapter } from './memory-rate-limiter.adapter.js';

export class RateLimiterService {
  constructor(private adapter: IRateLimiter = new MemoryRateLimiterAdapter()) {}

  async check(key: string, limit: number, windowSeconds: number): Promise<RateLimitResult> {
    return this.adapter.consume(key, limit, windowSeconds);
  }

  async reset(key: string): Promise<void> {
    return this.adapter.reset(key);
  }
}

export const defaultRateLimiterService = new RateLimiterService();
