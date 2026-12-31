import { z } from 'zod';
import { ALL_ROLES, type Role } from '../../../common/auth/roles.js';
import { ALL_ACCOUNT_STATUSES, type AccountStatus } from '../domain/user.types.js';

const OptionalProfileUrlSchema = z
  .string()
  .trim()
  .max(500)
  .transform((val) => (val === '' ? null : val))
  .nullable()
  .refine(
    (val) => val === null || /^https?:\/\/.+/i.test(val),
    { message: 'URL must start with http:// or https://' },
  )
  .optional();

/**
 * Validation schema for admin creating or inviting an application user (Developer, Mentor, or Candidate).
 * Self-assignment or direct creation of ADMIN role is explicitly blocked.
 */
export const CreateUserSchema = z.object({
  email: z.string().trim().email('Invalid email address').max(255),
  firstName: z.string().trim().min(1, 'First name is required').max(100),
  lastName: z.string().trim().max(100).optional().nullable(),
  displayName: z.string().trim().max(150).optional().nullable(),
  phone: z.string().trim().max(25).optional().nullable(),
  bio: z.string().trim().max(1000).optional().nullable(),
  githubUrl: OptionalProfileUrlSchema,
  linkedinUrl: OptionalProfileUrlSchema,
  profileImageRef: z.string().trim().max(500).optional().nullable(),
  joiningDate: z.string().min(1, 'Joining date is required'),
  role: z
    .enum(ALL_ROLES as unknown as [Role, ...Role[]])
    .refine((val) => val !== 'ADMIN', {
      message: 'Direct creation of ADMIN users via standard invitation is prohibited',
    }),
});

export type CreateUserDto = z.infer<typeof CreateUserSchema>;

/**
 * Validation schema for updating own profile.
 * Only permitted profile fields can be modified. Role and AccountStatus CANNOT be modified.
 */
export const UpdateProfileSchema = z.object({
  firstName: z.string().trim().min(1, 'First name cannot be empty').max(100).optional(),
  lastName: z.string().trim().max(100).optional().nullable(),
  displayName: z.string().trim().max(150).optional().nullable(),
  phone: z.string().trim().max(25).optional().nullable(),
  bio: z.string().trim().max(1000).optional().nullable(),
  githubUrl: OptionalProfileUrlSchema,
  linkedinUrl: OptionalProfileUrlSchema,
  profileImageRef: z.string().trim().max(500).optional().nullable(),
});

export type UpdateProfileDto = z.infer<typeof UpdateProfileSchema>;

/**
 * Validation schema for admin updating any user profile.
 * Can update profile fields and optionally reassign role.
 */
export const AdminUpdateUserSchema = UpdateProfileSchema.extend({
  role: z.enum(ALL_ROLES as unknown as [Role, ...Role[]]).optional(),
});

export type AdminUpdateUserDto = z.infer<typeof AdminUpdateUserSchema>;

/**
 * Validation schema for updating account status (Activate, Suspend, Deactivate).
 */
export const UpdateAccountStatusSchema = z.object({
  status: z.enum(ALL_ACCOUNT_STATUSES as unknown as [AccountStatus, ...AccountStatus[]]),
  reason: z.string().trim().max(500).optional(),
});

export type UpdateAccountStatusDto = z.infer<typeof UpdateAccountStatusSchema>;

/**
 * Validation schema for admin resetting a user's password.
 * When newPassword is omitted, a temporary password is generated server-side.
 */
export const AdminResetPasswordSchema = z.object({
  newPassword: z.string().min(8, 'Password must be at least 8 characters').max(128).optional(),
});

export type AdminResetPasswordDto = z.infer<typeof AdminResetPasswordSchema>;

/**
 * Validation schema for listing, searching, filtering, sorting, and paginating users.
 */
export const ListUsersQuerySchema = z.object({
  search: z.string().trim().optional(),
  role: z.enum(ALL_ROLES as unknown as [Role, ...Role[]]).optional(),
  status: z.enum(ALL_ACCOUNT_STATUSES as unknown as [AccountStatus, ...AccountStatus[]]).optional(),
  sortBy: z.enum(['createdAt', 'updatedAt', 'firstName', 'lastName', 'email']).default('createdAt'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export type ListUsersQueryDto = z.infer<typeof ListUsersQuerySchema>;
