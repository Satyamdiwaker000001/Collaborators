import { z } from 'zod';
import { ALL_TEAM_STATUSES, type TeamStatus } from '../domain/team.types.js';

export const CreateTeamSchema = z.object({
  name: z.string().trim().min(1, 'Team name is required').max(150),
  code: z
    .string()
    .trim()
    .max(50)
    .regex(/^[A-Za-z0-9_-]+$/, 'Team code can only contain alphanumeric characters, underscores, and dashes')
    .optional()
    .nullable(),
  description: z.string().trim().max(1000).optional().nullable(),
  mentorIds: z.array(z.string().uuid('Invalid mentor UUID')).optional(),
});

export type CreateTeamDto = z.infer<typeof CreateTeamSchema>;

export const UpdateTeamSchema = z.object({
  name: z.string().trim().min(1, 'Team name cannot be empty').max(150).optional(),
  code: z
    .string()
    .trim()
    .max(50)
    .regex(/^[A-Za-z0-9_-]+$/, 'Team code can only contain alphanumeric characters, underscores, and dashes')
    .optional()
    .nullable(),
  description: z.string().trim().max(1000).optional().nullable(),
  status: z.enum(ALL_TEAM_STATUSES as unknown as [TeamStatus, ...TeamStatus[]]).optional(),
});

export type UpdateTeamDto = z.infer<typeof UpdateTeamSchema>;

export const AssignMentorSchema = z.object({
  mentorId: z.string().uuid('Invalid mentor UUID'),
});

export type AssignMentorDto = z.infer<typeof AssignMentorSchema>;

export const AddTeamMemberSchema = z.object({
  developerId: z.string().uuid('Invalid developer UUID'),
});

export type AddTeamMemberDto = z.infer<typeof AddTeamMemberSchema>;

export const ListTeamsQuerySchema = z.object({
  search: z.string().trim().optional(),
  status: z.enum(ALL_TEAM_STATUSES as unknown as [TeamStatus, ...TeamStatus[]]).optional(),
  mentorId: z.string().uuid().optional(),
  memberId: z.string().uuid().optional(),
  sortBy: z.enum(['createdAt', 'updatedAt', 'name', 'code']).default('createdAt'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export type ListTeamsQueryDto = z.infer<typeof ListTeamsQuerySchema>;

