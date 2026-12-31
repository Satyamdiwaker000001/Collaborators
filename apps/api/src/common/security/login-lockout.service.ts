import { defaultCacheService } from '../../infrastructure/cache/cache.service.js';

const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_WINDOW_SECONDS = 15 * 60; // 15 minutes

interface LockoutRecord {
  attempts: number;
  lockedUntilMs: number;
}

const FAIL_PREFIX = 'auth:fail:';

function normalizeKey(email: string, ip: string): string {
  return `${FAIL_PREFIX}${email.trim().toLowerCase()}:${ip}`;
}

/**
 * Redis-backed brute-force login lockout service.
 * Locks an email+IP pair for 15 minutes after 5 consecutive failed logins.
 */
export class LoginLockoutService {
  async checkLockout(email: string, ip: string): Promise<{ locked: boolean; retryAfterSec: number }> {
    const record = await defaultCacheService.get<LockoutRecord>(normalizeKey(email, ip));
    if (!record || record.lockedUntilMs <= Date.now()) {
      return { locked: false, retryAfterSec: 0 };
    }
    return {
      locked: true,
      retryAfterSec: Math.max(1, Math.ceil((record.lockedUntilMs - Date.now()) / 1000)),
    };
  }

  async recordFailure(email: string, ip: string): Promise<{ locked: boolean; retryAfterSec: number; attempts: number }> {
    const key = normalizeKey(email, ip);
    const existing = await defaultCacheService.get<LockoutRecord>(key);
    const attempts = (existing?.attempts ?? 0) + 1;

    if (attempts >= MAX_FAILED_ATTEMPTS) {
      const lockedUntilMs = Date.now() + LOCKOUT_WINDOW_SECONDS * 1000;
      await defaultCacheService.set(key, { attempts, lockedUntilMs }, LOCKOUT_WINDOW_SECONDS);
      return { locked: true, retryAfterSec: LOCKOUT_WINDOW_SECONDS, attempts };
    }

    await defaultCacheService.set(key, { attempts, lockedUntilMs: 0 }, LOCKOUT_WINDOW_SECONDS);
    return { locked: false, retryAfterSec: 0, attempts };
  }

  async clearFailures(email: string, ip: string): Promise<void> {
    await defaultCacheService.delete(normalizeKey(email, ip));
  }
}

export const defaultLoginLockoutService = new LoginLockoutService();
