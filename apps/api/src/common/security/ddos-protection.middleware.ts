import type { Request, Response, NextFunction } from 'express';

interface BurstTracker {
  count: number;
  windowStartMs: number;
  blockedUntilMs: number;
  strikes: number;
}

const BURST_WINDOW_MS = 5_000; // 5-second burst window
const BURST_MAX_REQUESTS = 75; // >75 reqs in 5s from a single IP triggers temporary block
const BASE_BLOCK_MS = 60_000; // 1 minute initial quarantine (doubles on repeat strikes, max 10 min)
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
 * Anti-DDoS & DoS Shield Middleware:
 * - Detects high-frequency request floods per IP over short burst windows
 * - Applies progressive temporary IP quarantine with Retry-After headers
 * - Guards against memory exhaustion by bounding tracked IP entries
 */
export function ddosProtectionMiddleware(req: Request, res: Response, next: NextFunction): void {
  const clientIp = req.ip || req.socket.remoteAddress || 'unknown-ip';
  const now = Date.now();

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
