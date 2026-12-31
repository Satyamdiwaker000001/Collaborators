import type { ICacheService } from './cache.interface.js';
import { MemoryCacheAdapter } from './memory-cache.adapter.js';
import { createDefaultCacheAdapter, isUpstashRedisConfigured } from './upstash-redis-cache.adapter.js';

export class CacheService implements ICacheService {
  constructor(private adapter: ICacheService = createDefaultCacheAdapter(new MemoryCacheAdapter())) {}

  public isRedisBacked(): boolean {
    return isUpstashRedisConfigured();
  }

  async get<T>(key: string): Promise<T | null> {
    try {
      return await this.adapter.get<T>(key);
    } catch (err) {
      // Non-fatal cache lookup failure
      console.warn(`[CacheService.get failed for key ${key}]:`, err);
      return null;
    }
  }

  async set<T>(key: string, value: T, ttlSeconds?: number): Promise<void> {
    try {
      await this.adapter.set<T>(key, value, ttlSeconds);
    } catch (err) {
      console.warn(`[CacheService.set failed for key ${key}]:`, err);
    }
  }

  async delete(key: string): Promise<void> {
    try {
      await this.adapter.delete(key);
    } catch (err) {
      console.warn(`[CacheService.delete failed for key ${key}]:`, err);
    }
  }

  async deleteByPrefix(prefix: string): Promise<void> {
    try {
      await this.adapter.deleteByPrefix(prefix);
    } catch (err) {
      console.warn(`[CacheService.deleteByPrefix failed for prefix ${prefix}]:`, err);
    }
  }

  async has(key: string): Promise<boolean> {
    try {
      return await this.adapter.has(key);
    } catch (err) {
      return false;
    }
  }

  async clear(): Promise<void> {
    await this.adapter.clear();
  }
}

export const defaultCacheService = new CacheService();
