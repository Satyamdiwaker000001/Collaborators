import type { Request, Response, NextFunction } from 'express';
import { defaultCacheService } from '../../infrastructure/cache/cache.service.js';
import { defaultRateLimiterService } from '../../infrastructure/rate-limiter/rate-limiter.service.js';

interface BurstTracker {
  count: number;
  windowStartMs: number;
  blockedUntilMs: number;
  strikes: number;
}

const BURST_WINDOW_SECONDS = 5;
const BURST_WINDOW_MS = BURST_WINDOW_SECONDS * 1000;
const BURST_MAX_REQUESTS = 75; // >75 reqs in 5s from a single IP triggers temporary block
const BASE_BLOCK_MS = 60_000; // 1 minute initial quarantine (doubles on repeat strikes, max 8 min)
const STRIKE_TTL_SECONDS = 30 * 60; // 30 minutes strike memory
const MAX_TRACKED_IPS = 10_000; // Anti-memory-exhaustion cap

const ipTrackers = new Map<string, BurstTracker>();

function pruneTrackers(now: number): void {
  if (ipTrackers.size <= MAX_TRACKED_IPS) return;
  for (const [ip, tracker] of ipTrackers.entries()) {
    if (now > tracker.blockedUntilMs && now - tracker.windowStartMs > BURST_WINDOW_MS * 6) {
      ipTrackers.delete(ip);
    }
  }
}

/**
 * Anti-DDoS & DoS Shield Middleware (Redis-backed when Upstash Redis is configured):
 * - Detects high-frequency request floods per IP over short burst windows
 * - Applies progressive temporary IP quarantine (1m -> 2m -> 4m -> 8m) with Retry-After headers
 * - Persists IP blocks in Upstash Redis so attackers cannot evade blocks on server restart
 * - Skips lightweight /api/v1/health probes so platform health checks are never blocked
 */
export async function ddosProtectionMiddleware(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  if (req.path === '/api/v1/health' || req.path === '/api/v1/health/live' || req.path === '/api/v1/health/ready') {
    return next();
  }

  const clientIp = req.ip || req.socket.remoteAddress || 'unknown-ip';
  const now = Date.now();

  // Redis-backed distributed burst shield
  if (defaultCacheService.isRedisBacked()) {
    const blockKey = `ddos:block:${clientIp}`;
    const strikesKey = `ddos:strikes:${clientIp}`;
    const burstKey = `ddos:burst:${clientIp}`;

    const blockedUntil = await defaultCacheService.get<number>(blockKey);
    if (blockedUntil && blockedUntil > now) {
      const retryAfterSec = Math.max(1, Math.ceil((blockedUntil - now) / 1000));
      res.setHeader('Retry-After', retryAfterSec);
      res.status(429).json({
        success: false,
        error: {
          code: 'DDOS_PROTECTION_BLOCKED',
          message: `Abnormal request burst detected. Access temporarily restricted for ${retryAfterSec}s.`,
        },
      });
      return;
    }

    const burstResult = await defaultRateLimiterService.check(
      burstKey,
      BURST_MAX_REQUESTS,
      BURST_WINDOW_SECONDS,
    );

    if (!burstResult.allowed) {
      const prevStrikes = (await defaultCacheService.get<number>(strikesKey)) || 0;
      const strikes = Math.min(prevStrikes + 1, 4);
      const blockDurationMs = BASE_BLOCK_MS * Math.pow(2, strikes - 1);
      const blockUntilMs = now + blockDurationMs;
      const blockSeconds = Math.ceil(blockDurationMs / 1000);

      await defaultCacheService.set(strikesKey, strikes, STRIKE_TTL_SECONDS);
      await defaultCacheService.set(blockKey, blockUntilMs, blockSeconds);

      res.setHeader('Retry-After', blockSeconds);
      res.status(429).json({
        success: false,
        error: {
          code: 'DDOS_PROTECTION_BLOCKED',
          message: `Rate burst threshold exceeded. Access temporarily restricted for ${blockSeconds}s.`,
        },
      });
      return;
    }

    return next();
  }

  // Fallback in-memory burst shield for local dev when Redis is unset
  pruneTrackers(now);

  let tracker = ipTrackers.get(clientIp);
  if (!tracker) {
    tracker = {
      count: 1,
      windowStartMs: now,
      blockedUntilMs: 0,
      strikes: 0,
    };
    ipTrackers.set(clientIp, tracker);
    return next();
  }

  if (tracker.blockedUntilMs > now) {
    const retryAfterSec = Math.max(1, Math.ceil((tracker.blockedUntilMs - now) / 1000));
    res.setHeader('Retry-After', retryAfterSec);
    res.status(429).json({
      success: false,
      error: {
        code: 'DDOS_PROTECTION_BLOCKED',
        message: `Abnormal request burst detected. Access temporarily restricted for ${retryAfterSec}s.`,
      },
    });
    return;
  }

  if (now - tracker.windowStartMs > BURST_WINDOW_MS) {
    tracker.count = 1;
    tracker.windowStartMs = now;
    return next();
  }

  tracker.count += 1;
  if (tracker.count > BURST_MAX_REQUESTS) {
    tracker.strikes = Math.min(tracker.strikes + 1, 4);
    const blockDurationMs = BASE_BLOCK_MS * Math.pow(2, tracker.strikes - 1);
    tracker.blockedUntilMs = now + blockDurationMs;
    const retryAfterSec = Math.ceil(blockDurationMs / 1000);

    res.setHeader('Retry-After', retryAfterSec);
    res.status(429).json({
      success: false,
      error: {
        code: 'DDOS_PROTECTION_BLOCKED',
        message: `Rate burst threshold exceeded. Access temporarily restricted for ${retryAfterSec}s.`,
      },
    });
    return;
  }

  next();
}
