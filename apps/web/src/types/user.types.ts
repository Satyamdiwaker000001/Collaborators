import type { Role } from './auth.types';

export const AccountStatuses = {
  ACTIVE: 'ACTIVE',
  INVITED: 'INVITED',
  SUSPENDED: 'SUSPENDED',
  DEACTIVATED: 'DEACTIVATED',
} as const;

export type AccountStatus = (typeof AccountStatuses)[keyof typeof AccountStatuses];

export const ALL_ACCOUNT_STATUSES: readonly AccountStatus[] = [
  AccountStatuses.ACTIVE,
  AccountStatuses.INVITED,
  AccountStatuses.SUSPENDED,
  AccountStatuses.DEACTIVATED,
];

export interface UserItem {
  id: string;
  email: string;
  firstName: string;
  lastName: string | null;
  displayName: string | null;
  phone: string | null;
  profileImageRef: string | null;
  bio: string | null;
  role: Role;
  accountStatus: AccountStatus;
  joiningDate?: string | null;
  createdAt: string;
  updatedAt: string;
  lastActiveAt: string | null;
}

export interface ListUsersParams {
  search?: string;
  role?: Role;
  status?: AccountStatus;
  sortBy?: 'createdAt' | 'updatedAt' | 'firstName' | 'lastName' | 'email';
  sortOrder?: 'asc' | 'desc';
  page?: number;
  limit?: number;
}

export interface CreateUserInput {
  email: string;
  firstName: string;
  lastName?: string | null;
  displayName?: string | null;
  phone?: string | null;
  bio?: string | null;
  role: Role;
  joiningDate?: string | null;
}

export interface UpdateUserInput {
  firstName?: string;
  lastName?: string | null;
  displayName?: string | null;
  phone?: string | null;
  bio?: string | null;
  role?: Role;
}

export interface UpdateAccountStatusInput {
  status: AccountStatus;
  reason?: string;
}
