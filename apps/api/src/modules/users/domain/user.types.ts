import { Roles, type Role } from '../../../common/auth/roles.js';

export const AccountStatuses = {
  ACTIVE: 'ACTIVE',
  INVITED: 'INVITED',
  SUSPENDED: 'SUSPENDED',
  DEACTIVATED: 'DEACTIVATED',
} as const;

export type AccountStatus = (typeof AccountStatuses)[keyof typeof AccountStatuses];

export const ALL_ACCOUNT_STATUSES: readonly AccountStatus[] = Object.freeze(
  Object.values(AccountStatuses),
);

export function isAccountStatus(value: unknown): value is AccountStatus {
  return typeof value === 'string' && (ALL_ACCOUNT_STATUSES as readonly string[]).includes(value);
}

/**
 * Domain User Entity representing user profile & account metadata.
 */
export interface User {
  id: string;
  supabaseAuthId?: string | null;
  email: string;
  firstName: string;
  lastName: string | null;
  displayName: string | null;
  phone: string | null;
  profileImageRef: string | null;
  bio: string | null;
  githubUrl?: string | null;
  linkedinUrl?: string | null;
  role: Role;
  accountStatus: AccountStatus;
  joiningDate?: Date | string | null;
  createdAt: Date;
  updatedAt: Date;
  lastActiveAt: Date | null;
}

/**
 * Safe public / authenticated user profile representation.
 * Explicitly excludes any sensitive internals or authentication credentials.
 */
export type UserResponse = {
  id: string;
  supabaseAuthId?: string | null;
  email: string;
  firstName: string;
  lastName: string | null;
  displayName: string | null;
  phone: string | null;
  profileImageRef: string | null;
  bio: string | null;
  githubUrl: string | null;
  linkedinUrl: string | null;
  role: Role;
  accountStatus: AccountStatus;
  createdAt: string;
  updatedAt: string;
  lastActiveAt: string | null;
};

export function toUserResponse(user: User): UserResponse {
  return {
    id: user.id,
    supabaseAuthId: user.supabaseAuthId ?? null,
    email: user.email,
    firstName: user.firstName,
    lastName: user.lastName,
    displayName: user.displayName,
    phone: user.phone,
    profileImageRef: user.profileImageRef,
    bio: user.bio,
    githubUrl: user.githubUrl ?? null,
    linkedinUrl: user.linkedinUrl ?? null,
    role: user.role,
    accountStatus: user.accountStatus,
    createdAt: user.createdAt.toISOString(),
    updatedAt: user.updatedAt.toISOString(),
    lastActiveAt: user.lastActiveAt ? user.lastActiveAt.toISOString() : null,
  };
}
