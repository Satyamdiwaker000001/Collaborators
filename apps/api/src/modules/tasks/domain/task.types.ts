/**
 * Milestone Statuses
 */
export const MilestoneStatuses = {
  PLANNING: 'PLANNING',
  ACTIVE: 'ACTIVE',
  COMPLETED: 'COMPLETED',
  CANCELLED: 'CANCELLED',
} as const;

export type MilestoneStatus = (typeof MilestoneStatuses)[keyof typeof MilestoneStatuses];

export const ALL_MILESTONE_STATUSES: readonly MilestoneStatus[] = Object.freeze(
  Object.values(MilestoneStatuses),
);

/**
 * Task Priorities
 */
export const TaskPriorities = {
  LOW: 'LOW',
  MEDIUM: 'MEDIUM',
  HIGH: 'HIGH',
  URGENT: 'URGENT',
} as const;

export type TaskPriority = (typeof TaskPriorities)[keyof typeof TaskPriorities];

export const ALL_TASK_PRIORITIES: readonly TaskPriority[] = Object.freeze(
  Object.values(TaskPriorities),
);

/**
 * Task Statuses
 */
export const TaskStatuses = {
  TODO: 'TODO',
  IN_PROGRESS: 'IN_PROGRESS',
  IN_REVIEW: 'IN_REVIEW',
  BLOCKED: 'BLOCKED',
  COMPLETED: 'COMPLETED',
  CANCELLED: 'CANCELLED',
} as const;

export type TaskStatus = (typeof TaskStatuses)[keyof typeof TaskStatuses];

export const ALL_TASK_STATUSES: readonly TaskStatus[] = Object.freeze(
  Object.values(TaskStatuses),
);

/**
 * Review Decisions
 */
export const ReviewDecisions = {
  APPROVED: 'APPROVED',
  CHANGES_REQUESTED: 'CHANGES_REQUESTED',
  REJECTED: 'REJECTED',
} as const;

export type ReviewDecision = (typeof ReviewDecisions)[keyof typeof ReviewDecisions];

export const ALL_REVIEW_DECISIONS: readonly ReviewDecision[] = Object.freeze(
  Object.values(ReviewDecisions),
);

/**
 * Domain Milestone Entity
 */
export interface Milestone {
  id: string;
  projectId: string;
  title: string;
  description: string | null;
  startDate: string | null;
  dueDate: string | null;
  status: MilestoneStatus;
  completionPercentage: number;
  createdById: string;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
}

/**
 * Domain Task Entity
 */
export interface Task {
  id: string;
  projectId: string;
  milestoneId: string | null;
  parentTaskId: string | null;
  title: string;
  description: string | null;
  priority: TaskPriority;
  status: TaskStatus;
  startDate: string | null;
  dueDate: string | null;
  estimatedHours: number | null;
  completedAt: Date | null;
  archivedAt: Date | null;
  createdById: string;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
}

/**
 * Domain Task Assignment Entity
 * Preserves assignment history (active when unassignedAt is null)
 */
export interface TaskAssignment {
  id: string;
  taskId: string;
  userId: string;
  assignedById: string;
  assignedAt: Date;
  unassignedAt: Date | null;
  createdAt: Date;
}

/**
 * Domain Task Dependency Entity
 * taskId depends on dependsOnTaskId (cannot complete taskId before dependsOnTaskId is completed)
 */
export interface TaskDependency {
  id: string;
  taskId: string;
  dependsOnTaskId: string;
  createdById: string;
  createdAt: Date;
}

/**
 * Domain Task Submission Entity
 */
export interface TaskSubmission {
  id: string;
  taskId: string;
  submittedById: string;
  comment: string | null;
  fileReference: string | null;
  submittedAt: Date;
  createdAt: Date;
}

/**
 * Domain Task Review Entity
 */
export interface TaskReview {
  id: string;
  taskId: string;
  submissionId: string | null;
  reviewerId: string;
  decision: ReviewDecision;
  feedback: string;
  reviewedAt: Date;
  createdAt: Date;
}

/**
 * Domain Task Comment Entity
 */
export interface TaskComment {
  id: string;
  taskId: string;
  authorId: string;
  content: string;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
}

/**
 * Domain Task Activity History Entity
 */
export interface TaskActivity {
  id: string;
  taskId: string;
  actorId: string;
  action: string;
  field: string | null;
  oldValue: string | null;
  newValue: string | null;
  notes: string | null;
  createdAt: Date;
}

/**
 * DTO Output Projections
 */
export interface MilestoneResponse {
  id: string;
  projectId: string;
  title: string;
  description: string | null;
  startDate: string | null;
  dueDate: string | null;
  status: MilestoneStatus;
  completionPercentage: number;
  taskCount?: number | undefined;
  completedTaskCount?: number | undefined;
  createdById: string;
  createdAt: string;
  updatedAt: string;
}

export interface TaskAssigneeResponse {
  assignmentId: string;
  userId: string;
  email: string;
  firstName: string;
  lastName: string | null;
  displayName: string | null;
  assignedAt: string;
  unassignedAt: string | null;
  isActive: boolean;
  assignedById: string;
}

export interface TaskResponse {
  id: string;
  projectId: string;
  milestoneId: string | null;
  parentTaskId: string | null;
  title: string;
  description: string | null;
  priority: TaskPriority;
  status: TaskStatus;
  startDate: string | null;
  dueDate: string | null;
  estimatedHours: number | null;
  completedAt: string | null;
  archivedAt: string | null;
  createdById: string;
  createdAt: string;
  updatedAt: string;
  assignees?: TaskAssigneeResponse[] | undefined;
  subtaskCount?: number | undefined;
  completedSubtaskCount?: number | undefined;
  dependencies?: string[] | undefined; // IDs of tasks this task depends on
}

export function toMilestoneResponse(
  m: Milestone,
  options?: { taskCount?: number | undefined; completedTaskCount?: number | undefined },
): MilestoneResponse {
  return {
    id: m.id,
    projectId: m.projectId,
    title: m.title,
    description: m.description,
    startDate: m.startDate,
    dueDate: m.dueDate,
    status: m.status,
    completionPercentage: m.completionPercentage,
    createdById: m.createdById,
    createdAt: m.createdAt.toISOString(),
    updatedAt: m.updatedAt.toISOString(),
    ...(options?.taskCount !== undefined ? { taskCount: options.taskCount } : {}),
    ...(options?.completedTaskCount !== undefined ? { completedTaskCount: options.completedTaskCount } : {}),
  };
}

export function toTaskResponse(
  t: Task,
  options?: {
    assignees?: TaskAssigneeResponse[] | undefined;
    subtaskCount?: number | undefined;
    completedSubtaskCount?: number | undefined;
    dependencies?: string[] | undefined;
  },
): TaskResponse {
  return {
    id: t.id,
    projectId: t.projectId,
    milestoneId: t.milestoneId,
    parentTaskId: t.parentTaskId,
    title: t.title,
    description: t.description,
    priority: t.priority,
    status: t.status,
    startDate: t.startDate,
    dueDate: t.dueDate,
    estimatedHours: t.estimatedHours,
    completedAt: t.completedAt ? t.completedAt.toISOString() : null,
    archivedAt: t.archivedAt ? t.archivedAt.toISOString() : null,
    createdById: t.createdById,
    createdAt: t.createdAt.toISOString(),
    updatedAt: t.updatedAt.toISOString(),
    ...(options?.assignees !== undefined ? { assignees: options.assignees } : {}),
    ...(options?.subtaskCount !== undefined ? { subtaskCount: options.subtaskCount } : {}),
    ...(options?.completedSubtaskCount !== undefined ? { completedSubtaskCount: options.completedSubtaskCount } : {}),
    ...(options?.dependencies !== undefined ? { dependencies: options.dependencies } : {}),
  };
}

