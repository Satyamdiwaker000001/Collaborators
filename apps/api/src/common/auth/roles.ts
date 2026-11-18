export const Roles = {
  ADMIN: 'ADMIN',
  MENTOR: 'MENTOR',
  DEVELOPER: 'DEVELOPER',
  CANDIDATE: 'CANDIDATE',
} as const;

export type Role = (typeof Roles)[keyof typeof Roles];

export const ALL_ROLES: readonly Role[] = Object.freeze(Object.values(Roles));

export function isRole(value: unknown): value is Role {
  return typeof value === 'string' && (ALL_ROLES as readonly string[]).includes(value);
}

