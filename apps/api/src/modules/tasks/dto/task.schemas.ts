import { z } from 'zod';
import {
  ALL_MILESTONE_STATUSES,
  ALL_REVIEW_DECISIONS,
  ALL_TASK_PRIORITIES,
  ALL_TASK_STATUSES,
  type MilestoneStatus,
  type ReviewDecision,
  type TaskPriority,
  type TaskStatus,
  MilestoneStatuses,
  ReviewDecisions,
  TaskPriorities,
  TaskStatuses,
} from '../domain/task.types.js';

// --- Milestone Schemas ---

export const CreateMilestoneSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, 'Milestone title is required')
      .max(200, 'Milestone title must be 200 characters or fewer'),
    description: z.string().trim().max(2000).optional(),
    startDate: z.string().trim().optional(),
    dueDate: z.string().trim().optional(),
    status: z
      .enum(ALL_MILESTONE_STATUSES as readonly [MilestoneStatus, ...MilestoneStatus[]])
      .default(MilestoneStatuses.PLANNING),
  })
  .refine(
    (data) => {
      if (data.startDate && data.dueDate) {
        return new Date(data.startDate) <= new Date(data.dueDate);
      }
      return true;
    },
    { message: 'Milestone dueDate cannot be before startDate', path: ['dueDate'] },
  );

export type CreateMilestoneDto = z.infer<typeof CreateMilestoneSchema>;

export const UpdateMilestoneSchema = z
  .object({
    title: z.string().trim().min(1).max(200).optional(),
    description: z.string().trim().max(2000).nullable().optional(),
    startDate: z.string().trim().nullable().optional(),
    dueDate: z.string().trim().nullable().optional(),
    status: z
      .enum(ALL_MILESTONE_STATUSES as readonly [MilestoneStatus, ...MilestoneStatus[]])
      .optional(),
  })
  .strict()
  .refine(
    (data) => {
      if (data.startDate && data.dueDate) {
        return new Date(data.startDate) <= new Date(data.dueDate);
      }
      return true;
    },
    { message: 'Milestone dueDate cannot be before startDate', path: ['dueDate'] },
  );

export type UpdateMilestoneDto = z.infer<typeof UpdateMilestoneSchema>;

// --- Task Schemas ---

export const CreateTaskSchema = z
  .object({
    projectId: z.string().uuid({ message: 'projectId must be a valid UUID' }),
    milestoneId: z.string().uuid().nullable().optional(),
    parentTaskId: z.string().uuid().nullable().optional(),
    title: z
      .string()
      .trim()
      .min(1, 'Task title is required')
      .max(255, 'Task title must be 255 characters or fewer'),
    description: z.string().trim().max(5000).optional(),
    priority: z
      .enum(ALL_TASK_PRIORITIES as readonly [TaskPriority, ...TaskPriority[]])
      .default(TaskPriorities.MEDIUM),
    startDate: z.string().trim().optional(),
    dueDate: z.string().trim().optional(),
    estimatedHours: z.number().positive().max(1000).nullable().optional(),
    assigneeIds: z.array(z.string().uuid()).optional(),
    dependsOnTaskIds: z.array(z.string().uuid()).optional(),
  })
  .refine(
    (data) => {
      if (data.startDate && data.dueDate) {
        return new Date(data.startDate) <= new Date(data.dueDate);
      }
      return true;
    },
    { message: 'Task dueDate cannot be before startDate', path: ['dueDate'] },
  );

export type CreateTaskDto = z.infer<typeof CreateTaskSchema>;

export const CreateSubtaskSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, 'Subtask title is required')
    .max(255, 'Subtask title must be 255 characters or fewer'),
  description: z.string().trim().max(5000).optional(),
  priority: z
    .enum(ALL_TASK_PRIORITIES as readonly [TaskPriority, ...TaskPriority[]])
    .default(TaskPriorities.MEDIUM),
  startDate: z.string().trim().optional(),
  dueDate: z.string().trim().optional(),
  estimatedHours: z.number().positive().max(1000).nullable().optional(),
  assigneeIds: z.array(z.string().uuid()).optional(),
});

export type CreateSubtaskDto = z.infer<typeof CreateSubtaskSchema>;

export const UpdateTaskSchema = z
  .object({
    title: z.string().trim().min(1).max(255).optional(),
    description: z.string().trim().max(5000).nullable().optional(),
    milestoneId: z.string().uuid().nullable().optional(),
    priority: z
      .enum(ALL_TASK_PRIORITIES as readonly [TaskPriority, ...TaskPriority[]])
      .optional(),
    startDate: z.string().trim().nullable().optional(),
    dueDate: z.string().trim().nullable().optional(),
    estimatedHours: z.number().positive().max(1000).nullable().optional(),
  })
  .strict()
  .refine(
    (data) => {
      if (data.startDate && data.dueDate) {
        return new Date(data.startDate) <= new Date(data.dueDate);
      }
      return true;
    },
    { message: 'Task dueDate cannot be before startDate', path: ['dueDate'] },
  );

export type UpdateTaskDto = z.infer<typeof UpdateTaskSchema>;

export const UpdateTaskStatusSchema = z.object({
  status: z.enum(ALL_TASK_STATUSES as readonly [TaskStatus, ...TaskStatus[]]),
  notes: z.string().trim().max(1000).optional(),
});

export type UpdateTaskStatusDto = z.infer<typeof UpdateTaskStatusSchema>;

export const AssignTaskUsersSchema = z.object({
  developerIds: z
    .array(z.string().uuid())
    .min(1, 'At least one developerId must be provided'),
});

export type AssignTaskUsersDto = z.infer<typeof AssignTaskUsersSchema>;

export const AddTaskDependencySchema = z.object({
  dependsOnTaskId: z.string().uuid({ message: 'dependsOnTaskId must be a valid UUID' }),
});

export type AddTaskDependencyDto = z.infer<typeof AddTaskDependencySchema>;

export const SubmitTaskWorkSchema = z.object({
  comment: z.string().trim().max(2000).optional(),
  fileReference: z.string().trim().max(1000).optional(),
});

export type SubmitTaskWorkDto = z.infer<typeof SubmitTaskWorkSchema>;

export const ReviewTaskSubmissionSchema = z.object({
  submissionId: z.string().uuid().optional(),
  decision: z.enum(ALL_REVIEW_DECISIONS as readonly [ReviewDecision, ...ReviewDecision[]]),
  feedback: z
    .string()
    .trim()
    .min(1, 'Review feedback is required')
    .max(2000, 'Feedback must be 2000 characters or fewer'),
});

export type ReviewTaskSubmissionDto = z.infer<typeof ReviewTaskSubmissionSchema>;

export const AddTaskCommentSchema = z.object({
  content: z
    .string()
    .trim()
    .min(1, 'Comment content is required')
    .max(3000, 'Comment must be 3000 characters or fewer'),
});

export type AddTaskCommentDto = z.infer<typeof AddTaskCommentSchema>;

export const ListTasksQuerySchema = z.object({
  search: z.string().trim().optional(),
  projectId: z.string().uuid().optional(),
  milestoneId: z.string().uuid().optional(),
  parentTaskId: z.string().uuid().nullable().optional(), // if 'null', root tasks only
  assigneeId: z.string().uuid().optional(),
  status: z.enum(ALL_TASK_STATUSES as readonly [TaskStatus, ...TaskStatus[]]).optional(),
  priority: z.enum(ALL_TASK_PRIORITIES as readonly [TaskPriority, ...TaskPriority[]]).optional(),
  sortBy: z
    .enum(['title', 'createdAt', 'updatedAt', 'startDate', 'dueDate', 'priority', 'status'])
    .default('createdAt'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
});

export type ListTasksQueryDto = z.infer<typeof ListTasksQuerySchema>;

