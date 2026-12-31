/**
 * Legacy idle session hook — intentionally neutralized.
 * Session idle timeout (90s with 5s warning countdown + 30s silent GET /auth/me heartbeat)
 * is now managed exclusively by SessionIdleGuard.tsx to avoid duplicate timers and
 * mid-flight token-rotation 401 race conditions.
 */
export function useIdleSessionManager(): void {
  // Handled by SessionIdleGuard
}
