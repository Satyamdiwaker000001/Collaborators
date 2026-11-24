import { Roles } from '../../../common/auth/roles.js';
import { PasswordService } from '../../../common/auth/password.service.js';
import type { User } from '../domain/user.types.js';

export interface SeededUserAccount {
  user: User;
  passwordHash: string;
  plaintextPasswordForDemo: string;
}

/**
 * Deterministic seeded mock accounts representing the 3 internal roles.
 * All password hashes are salted scrypt derivations.
 */
export const SEEDED_ACCOUNTS: SeededUserAccount[] = [
  {
    user: {
      id: 'usr-admin-00000000-0000-0000-0000-000000000001',
      supabaseAuthId: 'sup-admin-00000000-0000-0000-0000-000000000001',
      email: 'admin@collaborators.org',
      firstName: 'Alexander',
      lastName: 'Vance',
      displayName: 'Alex Vance (Admin)',
      phone: '+1555010001',
      profileImageRef: null,
      bio: 'Platform Administrator & Governance Lead',
      role: Roles.ADMIN,
      accountStatus: 'ACTIVE',
      createdAt: new Date('2026-01-01T00:00:00Z'),
      updatedAt: new Date('2026-01-01T00:00:00Z'),
      lastActiveAt: new Date(),
    },
    plaintextPasswordForDemo: 'Admin@123456',
    passwordHash: PasswordService.hashPassword('Admin@123456'),
  },
];
