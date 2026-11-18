import { z } from 'zod';
import {
  ALL_PROJECT_PRIORITIES,
  ALL_PROJECT_STATUSES,
  ALL_PROJECT_TYPES,
  type ProjectPriority,
  type ProjectStatus,
  type ProjectType,
  ProjectPriorities,
  ProjectStatuses,
  ProjectTypes,
} from '../domain/project.types.js';

export const CreateProjectSchema = z.object({
  teamId: z.string().uuid({ message: 'teamId must be a valid UUID' }),
  name: z
    .string()
    .trim()
    .min(1, 'Project name is required')
    .max(200, 'Project name must be 200 characters or fewer'),
  code: z
    .string()
    .trim()
    .min(2, 'Project code must be at least 2 characters')
    .max(50, 'Project code must be 50 characters or fewer')
    .regex(
      /^[a-zA-Z0-9_-]+$/,
      'Project code may only contain letters, numbers, hyphens, and underscores',
    )
    .optional(),
  description: z
    .string()
    .trim()
    .max(2000, 'Description must be 2000 characters or fewer')
    .optional(),
  objectives: z
    .string()
    .trim()
    .max(2000, 'Objectives must be 2000 characters or fewer')
    .optional(),
  projectType: z
    .enum(ALL_PROJECT_TYPES as readonly [ProjectType, ...ProjectType[]])
    .default(ProjectTypes.INTERNAL),
  priority: z
    .enum(ALL_PROJECT_PRIORITIES as readonly [ProjectPriority, ...ProjectPriority[]])
    .default(ProjectPriorities.MEDIUM),
  startDate: z.string().trim().optional(),
  targetEndDate: z.string().trim().optional(),
});

export type CreateProjectDto = z.infer<typeof CreateProjectSchema>;

export const UpdateProjectSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, 'Project name is required')
      .max(200, 'Project name must be 200 characters or fewer')
      .optional(),
    code: z
      .string()
      .trim()
      .min(2, 'Project code must be at least 2 characters')
      .max(50, 'Project code must be 50 characters or fewer')
      .regex(
        /^[a-zA-Z0-9_-]+$/,
        'Project code may only contain letters, numbers, hyphens, and underscores',
      )
      .nullable()
      .optional(),
    description: z
      .string()
      .trim()
      .max(2000, 'Description must be 2000 characters or fewer')
      .nullable()
      .optional(),
    objectives: z
      .string()
      .trim()
      .max(2000, 'Objectives must be 2000 characters or fewer')
      .nullable()
      .optional(),
    projectType: z
      .enum(ALL_PROJECT_TYPES as readonly [ProjectType, ...ProjectType[]])
      .optional(),
    priority: z
      .enum(ALL_PROJECT_PRIORITIES as readonly [ProjectPriority, ...ProjectPriority[]])
      .optional(),
    status: z
      .enum(ALL_PROJECT_STATUSES as readonly [ProjectStatus, ...ProjectStatus[]])
      .optional(),
    startDate: z.string().trim().nullable().optional(),
    targetEndDate: z.string().trim().nullable().optional(),
    actualEndDate: z.string().trim().nullable().optional(),
  })
  .strict();

export type UpdateProjectDto = z.infer<typeof UpdateProjectSchema>;

export const AssignProjectMemberSchema = z.object({
  developerId: z.string().uuid({ message: 'developerId must be a valid UUID' }),
});

export type AssignProjectMemberDto = z.infer<typeof AssignProjectMemberSchema>;

export const ListProjectsQuerySchema = z.object({
  search: z.string().trim().optional(),
  teamId: z.string().uuid().optional(),
  status: z
    .enum(ALL_PROJECT_STATUSES as readonly [ProjectStatus, ...ProjectStatus[]])
    .optional(),
  priority: z
    .enum(ALL_PROJECT_PRIORITIES as readonly [ProjectPriority, ...ProjectPriority[]])
    .optional(),
  projectType: z
    .enum(ALL_PROJECT_TYPES as readonly [ProjectType, ...ProjectType[]])
    .optional(),
  developerId: z.string().uuid().optional(),
  sortBy: z
    .enum(['name', 'createdAt', 'updatedAt', 'startDate', 'targetEndDate', 'priority', 'status'])
    .default('createdAt'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
});

export type ListProjectsQueryDto = z.infer<typeof ListProjectsQuerySchema>;
