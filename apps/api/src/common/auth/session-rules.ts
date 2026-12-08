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
  /** Inactivity timeout in milliseconds (default: 120 seconds). */
  IDLE_TIMEOUT_MS: Math.max(
    15_000,
    Number(process.env.SESSION_IDLE_TIMEOUT_SECONDS || 120) * 1000,
  ),
} as const;

export function isSessionManagedRole(role?: Role | string | null): boolean {
  if (!role) return false;
  return SESSION_ELIGIBLE_ROLES.has(role as Role);
}
