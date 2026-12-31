import { Roles, type Role } from './roles.js';

/**
 * System Session Management Rules
 * Applicable strictly to internal workspace roles: ADMIN, MENTOR, DEVELOPER.
 * External candidate exam portal sessions are managed separately.
 */
export const SESSION_ELIGIBLE_ROLES: ReadonlySet<Role> = new Set([
  Roles.ADMIN,
  Roles.MENTOR,
  Roles.DEVELOPER,
]);

export const SESSION_POLICY = {
  /** Each eligible user can hold only one active login session at a time. */
  SINGLE_SESSION_PER_USER: true,
  /**
   * Backend Redis hard inactivity safety cap (default: 180 seconds).
   * Intentionally higher than frontend's 90s SessionIdleGuard so the 5s warning
   * countdown ALWAYS displays before any forced logout.
   */
  IDLE_TIMEOUT_MS: Math.max(
    15_000,
    Number(process.env.SESSION_IDLE_TIMEOUT_SECONDS || 180) * 1000,
  ),
} as const;

export function isSessionManagedRole(role?: Role | string | null): boolean {
  if (!role) return false;
  return SESSION_ELIGIBLE_ROLES.has(role as Role);
}
