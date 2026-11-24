import type { Request, Response, NextFunction } from 'express';
import { defaultRateLimiterService } from '../../infrastructure/rate-limiter/rate-limiter.service.js';

export function createRateLimitMiddleware(
  prefix: string,
  limit: number,
  windowSeconds: number,
) {
  return async (req: Request, res: Response, next: NextFunction) => {
    // Determine real client IP without trusting arbitrary spoofed forwarded headers
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown-ip';
    const key = `ratelimit:${prefix}:${clientIp}`;

    const result = await defaultRateLimiterService.check(key, limit, windowSeconds);

    res.setHeader('X-RateLimit-Limit', result.totalLimit);
    res.setHeader('X-RateLimit-Remaining', result.remaining);
    res.setHeader('X-RateLimit-Reset', Math.ceil(result.resetTimeMs / 1000));

    if (!result.allowed) {
      return res.status(429).json({
        success: false,
        error: {
          code: 'RATE_LIMIT_EXCEEDED',
          message: 'Too many requests. Please try again later.',
        },
      });
    }

    return next();
  };
}
