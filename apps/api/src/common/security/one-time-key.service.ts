import { randomBytes } from 'node:crypto';
import { defaultCacheService } from '../../infrastructure/cache/cache.service.js';

export interface OneTimeKeyRecord<T = Record<string, unknown>> {
  purpose: string;
  payload: T;
  createdAt: number;
  expiresAt: number;
}

const OTK_PREFIX = 'otk:';
const DEFAULT_TTL_SECONDS = 15 * 60; // 15 minutes

function buildRedisKey(purpose: string, token: string): string {
  return `${OTK_PREFIX}${purpose.trim().toLowerCase()}:${token.trim()}`;
}

/**
 * Redis-backed One-Time-Use Key (OTK) Service.
 * Generates cryptographically random tokens stored in Upstash Redis with strict TTL.
 * Keys are deleted immediately on first successful consume (strictly single-use).
 */
export class OneTimeKeyService {
  /**
   * Generates a new random one-time key and stores it in Redis with TTL.
   */
  public async generate<T = Record<string, unknown>>(
    purpose: string,
    payload: T,
    ttlSeconds: number = DEFAULT_TTL_SECONDS,
  ): Promise<{ key: string; expiresAt: number }> {
    const safeTtl = Math.max(30, Math.floor(ttlSeconds));
    const key = randomBytes(16).toString('hex');
    const now = Date.now();
    const expiresAt = now + safeTtl * 1000;

    const record: OneTimeKeyRecord<T> = {
      purpose,
      payload,
      createdAt: now,
      expiresAt,
    };

    await defaultCacheService.set(buildRedisKey(purpose, key), record, safeTtl);
    return { key, expiresAt };
  }

  /**
   * Validates and immediately deletes a one-time key (single-use guarantee).
   */
  public async consume<T = Record<string, unknown>>(
    purpose: string,
    key: string,
  ): Promise<{ valid: true; payload: T } | { valid: false; reason: 'missing' | 'invalid_or_used' | 'expired' }> {
    const trimmed = key?.trim();
    if (!trimmed) {
      return { valid: false, reason: 'missing' };
    }

    const redisKey = buildRedisKey(purpose, trimmed);
    const record = await defaultCacheService.get<OneTimeKeyRecord<T>>(redisKey);
    if (!record) {
      return { valid: false, reason: 'invalid_or_used' };
    }

    // Always delete immediately so the key can never be reused
    await defaultCacheService.delete(redisKey);

    if (Date.now() > record.expiresAt) {
      return { valid: false, reason: 'expired' };
    }

    return { valid: true, payload: record.payload };
  }

  /**
   * Manually revokes an unused one-time key.
   */
  public async revoke(purpose: string, key: string): Promise<void> {
    if (!key?.trim()) return;
    await defaultCacheService.delete(buildRedisKey(purpose, key));
  }
}

export const defaultOneTimeKeyService = new OneTimeKeyService();
