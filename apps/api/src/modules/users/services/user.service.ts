import { randomBytes, randomUUID } from 'node:crypto';
import type { IUserRepository, PaginatedResult } from '../repositories/user-repository.interface.js';
import type {
  CreateUserDto,
  UpdateProfileDto,
  AdminUpdateUserDto,
  UpdateAccountStatusDto,
  AdminResetPasswordDto,
  ListUsersQueryDto,
} from '../dto/user.schemas.js';
import {
  type User,
  type UserResponse,
  toUserResponse,
  AccountStatuses,
} from '../domain/user.types.js';
import { Roles } from '../../../common/auth/roles.js';
import { AppError } from '../../../utils/app-error.js';
import type { AuthenticatedUser } from '../../../common/auth/principal.js';
import type { AccountProvisioningManager } from '../../../common/auth/provisioning.manager.js';
import { SupabaseAdminAuthAdapter } from '../../../common/auth/supabase-admin.adapter.js';
import { defaultAuthSessionService } from '../../../common/auth/auth-session.service.js';
import { defaultEmailService } from '../../../infrastructure/email/email.service.js';

export class UserService {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly provisioningManager?: AccountProvisioningManager,
  ) {}

  /**
   * List users with search, filtering, sorting, and pagination.
   */
  public async listUsers(
    query: ListUsersQueryDto,
  ): Promise<PaginatedResult<UserResponse>> {
    const result = await this.userRepository.findMany(query);
    return {
      data: result.data.map(toUserResponse),
      meta: result.meta,
    };
  }

  /**
   * Get user profile by ID.
   */
  public async getUserById(userId: string): Promise<UserResponse> {
    const user = await this.userRepository.findById(userId);
    if (!user) {
      throw new AppError(404, `User not found: ${userId}`);
    }
    return toUserResponse(user);
  }

  /**
   * Admin creates or invites a new application user (Mentor, Developer, Candidate).
   */
  public async createUser(dto: CreateUserDto): Promise<UserResponse> {
    const existing = await this.userRepository.findByEmail(dto.email);
    if (existing) {
      throw new AppError(409, `User with email ${dto.email} already exists`);
    }

    if ((dto.role as string) === Roles.ADMIN) {
      throw new AppError(400, 'Direct creation of ADMIN role is prohibited');
    }

    if ((dto.role as string) === 'CANDIDATE') {
      throw new AppError(400, 'Candidate is an external recruitment entity and cannot be created as an internal user');
    }

    // If Supabase Auth provisioning manager is active and feature gate is enabled, provision Auth identity
    if (this.provisioningManager && this.provisioningManager.getIsFeatureGateEnabled()) {
      const provisionResult = await this.provisioningManager.provisionInternalUser({
        email: dto.email,
        firstName: dto.firstName,
        lastName: dto.lastName,
        displayName: dto.displayName,
        role: dto.role,
        phone: dto.phone,
        bio: dto.bio,
        profileImageRef: dto.profileImageRef,
      });
      void defaultEmailService.sendMemberWelcomeEmail({
        to: provisionResult.internalUser.email,
        name: provisionResult.internalUser.displayName || provisionResult.internalUser.firstName,
        role: provisionResult.internalUser.role,
        ...(provisionResult.temporaryPassword ? { temporaryPassword: provisionResult.temporaryPassword } : {}),
      });
      return toUserResponse(provisionResult.internalUser);
    }

    const newUser = await this.userRepository.create({
      id: randomUUID(),
      supabaseAuthId: null,
      email: dto.email.toLowerCase().trim(),
      firstName: dto.firstName,
      lastName: dto.lastName ?? null,
      displayName: dto.displayName ?? `${dto.firstName}${dto.lastName ? ' ' + dto.lastName : ''}`,
      phone: dto.phone ?? null,
      bio: dto.bio ?? null,
      profileImageRef: dto.profileImageRef ?? null,
      role: dto.role,
      accountStatus: AccountStatuses.INVITED,
      joiningDate: dto.joiningDate,
    });

    return toUserResponse(newUser);
  }

  /**
   * Update user profile.
   * If called by non-admin, only permitted profile fields on own account are allowed.
   */
  public async updateUser(
    targetUserId: string,
    dto: UpdateProfileDto | AdminUpdateUserDto,
    currentUser: AuthenticatedUser,
  ): Promise<UserResponse> {
    const existing = await this.userRepository.findById(targetUserId);
    if (!existing) {
      throw new AppError(404, `User not found: ${targetUserId}`);
    }

    const isAdmin = currentUser.role === Roles.ADMIN;

    // Self update restrictions: Users cannot change their own role or other users' data
    if (!isAdmin && currentUser.id !== targetUserId) {
      throw new AppError(403, 'You can only update your own profile');
    }

    const updates: Partial<Omit<User, 'id' | 'createdAt' | 'updatedAt'>> = {};

    if (dto.firstName !== undefined) updates.firstName = dto.firstName;
    if (dto.lastName !== undefined) updates.lastName = dto.lastName;
    if (dto.firstName !== undefined || dto.lastName !== undefined) {
      const nextFirst = (dto.firstName ?? existing.firstName ?? '').trim();
      const nextLast = (dto.lastName ?? existing.lastName ?? '').trim();
      updates.displayName = [nextFirst, nextLast].filter(Boolean).join(' ');
    } else if (dto.displayName !== undefined) {
      updates.displayName = dto.displayName;
    }
    if (dto.phone !== undefined) updates.phone = dto.phone;
    if (dto.bio !== undefined) updates.bio = dto.bio;
    if (dto.githubUrl !== undefined) updates.githubUrl = dto.githubUrl;
    if (dto.linkedinUrl !== undefined) updates.linkedinUrl = dto.linkedinUrl;
    if (dto.profileImageRef !== undefined) updates.profileImageRef = dto.profileImageRef;

    // Only Admin can update roles
    if ('role' in dto && dto.role !== undefined) {
      if (!isAdmin) {
        throw new AppError(403, 'Only administrators can modify roles');
      }
      updates.role = dto.role;
    }

    const updated = await this.userRepository.update(targetUserId, updates);
    if (!updated) {
      throw new AppError(500, 'Failed to update user profile');
    }

    return toUserResponse(updated);
  }

  /**
   * Update account status (Activate, Suspend, Deactivate).
   * Restricted to Admin. Admin cannot deactivate or suspend their own account.
   */
  public async updateAccountStatus(
    targetUserId: string,
    dto: UpdateAccountStatusDto,
    currentUser: AuthenticatedUser,
  ): Promise<UserResponse> {
    if (currentUser.role !== Roles.ADMIN) {
      throw new AppError(403, 'Only administrators can modify account status');
    }

    const existing = await this.userRepository.findById(targetUserId);
    if (!existing) {
      throw new AppError(404, `User not found: ${targetUserId}`);
    }

    // Safeguard: Prevent admin from suspending/deactivating self
    if (currentUser.id === targetUserId && dto.status !== AccountStatuses.ACTIVE) {
      throw new AppError(400, 'Administrators cannot suspend or deactivate their own account');
    }

    const updated = await this.userRepository.update(targetUserId, {
      accountStatus: dto.status,
    });

    if (!updated) {
      throw new AppError(500, 'Failed to update account status');
    }

    return toUserResponse(updated);
  }

  /**
   * Reset a user's password (Admin only).
   * Uses the provided password or generates a temporary password server-side,
   * then revokes the target user's active sessions.
   */
  public async resetUserPassword(
    targetUserId: string,
    dto: AdminResetPasswordDto,
    currentUser: AuthenticatedUser,
  ): Promise<{ userId: string; email: string; temporaryPassword: string }> {
    if (currentUser.role !== Roles.ADMIN) {
      throw new AppError(403, 'Only administrators can reset user passwords');
    }

    const existing = await this.userRepository.findById(targetUserId);
    if (!existing) {
      throw new AppError(404, `User not found: ${targetUserId}`);
    }

    if (!existing.supabaseAuthId) {
      throw new AppError(400, 'User account does not have a linked authentication identity');
    }

    const password = dto.newPassword ?? this.generateTemporaryPassword();
    const supabaseAdmin = new SupabaseAdminAuthAdapter();
    await supabaseAdmin.updateUserPassword(existing.supabaseAuthId, password);

    if (currentUser.id !== existing.id) {
      await defaultAuthSessionService.revokeAllUserSessionsAsync(existing.id);
    }

    void defaultEmailService.sendPasswordResetEmail({
      to: existing.email,
      name: existing.displayName || existing.firstName,
      temporaryPassword: password,
    });

    return {
      userId: existing.id,
      email: existing.email,
      temporaryPassword: password,
    };
  }

  /**
   * Permanently delete a user account (Admin only).
   * Blocks self-deletion and revokes active sessions first.
   */
  public async deleteUser(
    targetUserId: string,
    currentUser: AuthenticatedUser,
  ): Promise<{ deleted: boolean; userId: string; email: string }> {
    if (currentUser.role !== Roles.ADMIN) {
      throw new AppError(403, 'Only administrators can permanently delete users');
    }

    if (currentUser.id === targetUserId) {
      throw new AppError(400, 'Administrators cannot delete their own account');
    }

    const existing = await this.userRepository.findById(targetUserId);
    if (!existing) {
      throw new AppError(404, `User not found: ${targetUserId}`);
    }

    await defaultAuthSessionService.revokeAllUserSessionsAsync(existing.id);

    const deleted = await this.userRepository.delete(targetUserId);
    if (!deleted) {
      throw new AppError(500, 'Failed to delete user record');
    }

    if (existing.supabaseAuthId) {
      const supabaseAdmin = new SupabaseAdminAuthAdapter();
      await supabaseAdmin.deleteUser(existing.supabaseAuthId).catch(() => {});
    }

    return {
      deleted: true,
      userId: existing.id,
      email: existing.email,
    };
  }

  private generateTemporaryPassword(): string {
    const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%^&*';
    const bytes = randomBytes(16);
    let result = 'Collab!';
    for (let i = 0; i < bytes.length; i++) {
      result += alphabet[bytes[i]! % alphabet.length];
    }
    return result;
  }
}
