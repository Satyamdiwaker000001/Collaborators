export interface RateLimitResult {
  allowed: boolean;
  totalLimit: number;
  remaining: number;
  resetTimeMs: number;
}

export interface IRateLimiter {
  consume(key: string, limit: number, windowSeconds: number): Promise<RateLimitResult>;
  reset(key: string): Promise<void>;
}
