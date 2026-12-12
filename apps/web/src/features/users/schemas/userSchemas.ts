import { z } from 'zod';
import { Roles, type Role } from '@/types';

export const inviteUserSchema = z.object({
  email: z.string().trim().email('Invalid email address').max(255),
  firstName: z.string().trim().min(1, 'First name is required').max(100),
  lastName: z.string().trim().max(100).optional(),
  displayName: z.string().trim().max(150).optional(),
  phone: z.string().trim().max(25).optional(),
  bio: z.string().trim().max(1000).optional(),
  joiningDate: z.string().min(1, 'Joining date is required'),
  role: z.enum([Roles.MENTOR, Roles.DEVELOPER] as [Role, ...Role[]], {
    errorMap: () => ({ message: 'Please select an eligible role (Mentor, Developer, Candidate)' }),
  }),
});

export type InviteUserFormData = z.infer<typeof inviteUserSchema>;

export const editUserSchema = z.object({
  firstName: z.string().trim().min(1, 'First name cannot be empty').max(100),
  lastName: z.string().trim().max(100).optional(),
  displayName: z.string().trim().max(150).optional(),
  phone: z.string().trim().max(25).optional(),
  bio: z.string().trim().max(1000).optional(),
  role: z.enum([Roles.ADMIN, Roles.MENTOR, Roles.DEVELOPER] as [Role, ...Role[]]).optional(),
});

export type EditUserFormData = z.infer<typeof editUserSchema>;

