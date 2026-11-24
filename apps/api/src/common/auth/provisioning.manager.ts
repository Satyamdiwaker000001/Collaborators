import { randomBytes, randomUUID } from 'node:crypto';
import type { IUserRepository } from '../../modules/users/repositories/user-repository.interface.js';
import type { ISupabaseAdminAuthAdapter } from './supabase-admin.adapter.js';
import type { User } from '../../modules/users/domain/user.types.js';
import { AccountStatuses } from '../../modules/users/domain/user.types.js';
import { Roles, type Role } from './roles.js';
import { AppError } from '../../utils/app-error.js';

export interface ProvisionUserRequest {
  email: string;
  firstName: string;
  lastName?: string | null | undefined;
  displayName?: string | null | undefined;
  role: Role;
  phone?: string | null | undefined;
  bio?: string | null | undefined;
  profileImageRef?: string | null | undefined;
  initialPassword?: string | undefined;
  sendInvite?: boolean | undefined;
}

export interface ProvisionUserResult {
  internalUser: User;
  supabaseAuthId: string;
  officialEmail: string;
  temporaryPassword?: string | undefined; // Only returned once upon creation if explicitly generated
  accountStatus: string;
  provisionedAt: string;
}

export interface ProvisioningAuditEntry {
  id: string;
  email: string;
  role: Role;
  state: 'PENDING' | 'AUTH_CREATED' | 'INTERNAL_LINKED' | 'COMPENSATED' | 'FAILED';
  supabaseAuthId?: string;
  internalUserId?: string;
  errorMessage?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface ProvisioningManagerOptions {
  userRepository: IUserRepository;
  authAdapter: ISupabaseAdminAuthAdapter;
  /**
   * Production feature gate: live Supabase Auth provisioning must remain disabled
   * until internal records have durable PostgreSQL persistence.
   * In testing/dev, this can be enabled explicitly with fake or test adapters.
   */
  isFeatureGateEnabled?: boolean;
}

/**
 * State machine managing identity linking between persistent Supabase Auth and Collaborators users.
 * Guarantees compensation, idempotency, and concurrency protection.
 */
export class AccountProvisioningManager {
  private readonly userRepository: IUserRepository;
  private readonly authAdapter: ISupabaseAdminAuthAdapter;
  private readonly isFeatureGateEnabled: boolean;
  private readonly auditLog: ProvisioningAuditEntry[] = [];
  private readonly activeOperations = new Set<string>(); // Email mutex

  constructor(options: ProvisioningManagerOptions) {
    this.userRepository = options.userRepository;
    this.authAdapter = options.authAdapter;
    // By default, disabled in production unless durable persistence is active or explicitly opted-in
    this.isFeatureGateEnabled = options.isFeatureGateEnabled ?? (process.env.ENABLE_SUPABASE_PROVISIONING === 'true');
  }

  public getIsFeatureGateEnabled(): boolean {
    return this.isFeatureGateEnabled;
  }

  public getAuditEntries(): ProvisioningAuditEntry[] {
    return [...this.auditLog];
  }

  /**
   * Provision internal user (Mentor or Developer) with compensating rollback.
   */
  public async provisionInternalUser(request: ProvisionUserRequest): Promise<ProvisionUserResult> {
    if (!this.isFeatureGateEnabled) {
      throw new AppError(
        503,
        'Live Supabase Auth provisioning is currently disabled: internal records are in-memory. Enable feature gate when durable PostgreSQL persistence is active.',
      );
    }

    const email = request.email.toLowerCase().trim();

    // 1. Role validation: Only MENTOR or DEVELOPER can be provisioned through this workflow
    if (request.role === Roles.ADMIN) {
      throw new AppError(400, 'Direct provisioning of ADMIN role is prohibited');
    }
    if ((request.role as string) === 'CANDIDATE') {
      throw new AppError(400, 'Candidate is an external recruitment entity and cannot receive internal platform accounts');
    }

    // 2. Concurrency lock per email
    if (this.activeOperations.has(email)) {
      throw new AppError(409, `A provisioning operation is already in progress for ${email}`);
    }
    this.activeOperations.add(email);

    const audit: ProvisioningAuditEntry = {
      id: randomUUID(),
      email,
      role: request.role,
      state: 'PENDING',
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.auditLog.push(audit);

    let newlyCreatedAuthId: string | null = null;
    let tempPassword: string | undefined = undefined;

    try {
      // 3. Check for existing internal user record
      const existingInternal = await this.userRepository.findByEmail(email);
      if (existingInternal) {
        throw new AppError(409, `User with email ${email} is already registered internally`);
      }

      // 4. Check if Supabase Auth user already exists
      let authUser = await this.authAdapter.getUserByEmail(email);

      if (!authUser) {
        // Create in Supabase Auth
        tempPassword = request.initialPassword || this.generateCryptographicPassword();
        authUser = await this.authAdapter.createUser({
          email,
          password: tempPassword,
          emailConfirm: true,
          userMetadata: {
            firstName: request.firstName,
            lastName: request.lastName ?? null,
            displayName: request.displayName ?? `${request.firstName} ${request.lastName || ''}`.trim(),
            role: request.role,
          },
          appMetadata: {
            role: request.role,
            provider: 'email',
          },
        });
        newlyCreatedAuthId = authUser.id;
        audit.supabaseAuthId = authUser.id;
        audit.state = 'AUTH_CREATED';
        audit.updatedAt = new Date();
      } else {
        // Auth user already exists: Check if it's already linked to another internal user
        const linkedUser = await this.userRepository.findBySupabaseAuthId(authUser.id);
        if (linkedUser) {
          throw new AppError(409, `Supabase Auth identity ${authUser.id} is already linked to user ${linkedUser.email}`);
        }
      }

      // 5. Create Internal Collaborators User Record
      let internalUser: User;
      try {
        internalUser = await this.userRepository.create({
          id: randomUUID(),
          supabaseAuthId: authUser.id,
          email,
          firstName: request.firstName,
          lastName: request.lastName ?? null,
          displayName: request.displayName ?? `${request.firstName} ${request.lastName || ''}`.trim(),
          phone: request.phone ?? null,
          bio: request.bio ?? null,
          profileImageRef: request.profileImageRef ?? null,
          role: request.role,
          accountStatus: AccountStatuses.ACTIVE,
        });

        audit.internalUserId = internalUser.id;
        audit.state = 'INTERNAL_LINKED';
        audit.updatedAt = new Date();
      } catch (internalErr: any) {
        // Internal record creation failed!
        // COMPENSATING TRANSACTION: If we newly created this Auth user in this operation, delete it to prevent orphan identity.
        // If the Auth user pre-existed, do NOT delete it.
        if (newlyCreatedAuthId) {
          await this.authAdapter.deleteUser(newlyCreatedAuthId);
          audit.state = 'COMPENSATED';
        } else {
          audit.state = 'FAILED';
        }
        audit.errorMessage = internalErr.message;
        audit.updatedAt = new Date();

        throw new AppError(
          500,
          `Failed to create internal user record: ${internalErr.message}. Compensation applied: ${Boolean(newlyCreatedAuthId)}`,
        );
      }

      return {
        internalUser,
        supabaseAuthId: authUser.id,
        officialEmail: email,
        temporaryPassword: tempPassword,
        accountStatus: internalUser.accountStatus,
        provisionedAt: new Date().toISOString(),
      };
    } finally {
      this.activeOperations.delete(email);
    }
  }

  /**
   * Cryptographically strong temporary password generator (16+ chars, upper, lower, digits, symbols).
   */
  public generateCryptographicPassword(): string {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%^&*';
    const bytes = randomBytes(16);
    let pwd = 'P@ss!';
    for (let i = 0; i < bytes.length; i++) {
      pwd += chars[bytes[i]! % chars.length];
    }
    return pwd;
  }
}
