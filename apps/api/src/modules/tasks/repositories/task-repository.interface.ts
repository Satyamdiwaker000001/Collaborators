import type {
  Milestone,
  MilestoneStatus,
  Task,
  TaskActivity,
  TaskAssignment,
  TaskComment,
  TaskDependency,
  TaskPriority,
  TaskReview,
  TaskStatus,
  TaskSubmission,
} from '../domain/task.types.js';

export interface TaskFilterCriteria {
  search?: string | undefined;
  projectId?: string | undefined;
  milestoneId?: string | undefined;
  parentTaskId?: string | null | undefined;
  assigneeId?: string | undefined;
  status?: TaskStatus | undefined;
  priority?: TaskPriority | undefined;
  sortBy?: 'title' | 'createdAt' | 'updatedAt' | 'startDate' | 'dueDate' | 'priority' | 'status' | undefined;
  sortOrder?: 'asc' | 'desc' | undefined;
  page?: number | undefined;
  limit?: number | undefined;
}

export interface PaginatedResult<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface IMilestoneRepository {
  findById(id: string): Promise<Milestone | null>;
  findByProject(projectId: string): Promise<Milestone[]>;
  create(data: Omit<Milestone, 'id' | 'completionPercentage' | 'createdAt' | 'updatedAt' | 'deletedAt'>): Promise<Milestone>;
  update(id: string, patch: Partial<Omit<Milestone, 'id' | 'projectId' | 'createdById' | 'createdAt'>>): Promise<Milestone | null>;
  softDelete(id: string): Promise<boolean>;
}

export interface ITaskRepository {
  // Task core
  findById(id: string): Promise<Task | null>;
  findMany(
    criteria: TaskFilterCriteria,
    scope?: {
      projectIds?: string[] | undefined;
      assignedTaskIds?: string[] | undefined;
    },
  ): Promise<PaginatedResult<Task>>;
  create(data: Omit<Task, 'id' | 'completedAt' | 'archivedAt' | 'createdAt' | 'updatedAt' | 'deletedAt'>): Promise<Task>;
  update(
    id: string,
    patch: Partial<Omit<Task, 'id' | 'projectId' | 'createdById' | 'createdAt'>>,
    allowDeleted?: boolean,
  ): Promise<Task | null>;
  softDelete(id: string): Promise<boolean>;
  findSubtasks(parentTaskId: string): Promise<Task[]>;
  findByMilestone(milestoneId: string, includeArchivedAndDeleted?: boolean): Promise<Task[]>;

  // Task assignments
  findActiveAssignment(taskId: string, userId: string): Promise<TaskAssignment | null>;
  findAssignmentsByTask(taskId: string, activeOnly?: boolean): Promise<TaskAssignment[]>;
  findAssignmentsByUser(userId: string, activeOnly?: boolean): Promise<TaskAssignment[]>;
  createAssignment(taskId: string, userId: string, assignedById: string): Promise<TaskAssignment>;
  endAssignment(taskId: string, userId: string): Promise<TaskAssignment | null>;

  // Task dependencies
  addDependency(taskId: string, dependsOnTaskId: string, createdById: string): Promise<TaskDependency>;
  removeDependency(taskId: string, dependsOnTaskId: string): Promise<boolean>;
  getDependencies(taskId: string): Promise<TaskDependency[]>;
  getDependents(taskId: string): Promise<TaskDependency[]>;

  // Submissions & Reviews
  createSubmission(data: Omit<TaskSubmission, 'id' | 'submittedAt' | 'createdAt'>): Promise<TaskSubmission>;
  findSubmissionById(submissionId: string): Promise<TaskSubmission | null>;
  findSubmissionsByTask(taskId: string): Promise<TaskSubmission[]>;
  findLatestSubmission(taskId: string): Promise<TaskSubmission | null>;
  createReview(data: Omit<TaskReview, 'id' | 'reviewedAt' | 'createdAt'>): Promise<TaskReview>;
  findReviewsByTask(taskId: string): Promise<TaskReview[]>;
  findReviewsBySubmission(submissionId: string): Promise<TaskReview[]>;

  // Comments
  createComment(data: Omit<TaskComment, 'id' | 'createdAt' | 'updatedAt' | 'deletedAt'>): Promise<TaskComment>;
  findCommentsByTask(taskId: string): Promise<TaskComment[]>;

  // Activity History
  logActivity(data: Omit<TaskActivity, 'id' | 'createdAt'>): Promise<TaskActivity>;
  findActivityByTask(taskId: string): Promise<TaskActivity[]>;
}

