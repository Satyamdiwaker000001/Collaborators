// Module Types
// ==========================================
// TEAMS
// ==========================================
export const TeamStatuses = {
  ACTIVE: 'ACTIVE',
  INACTIVE: 'INACTIVE',
  ARCHIVED: 'ARCHIVED',
} as const;
export type TeamStatus = (typeof TeamStatuses)[keyof typeof TeamStatuses];

export interface TeamItem {
  id: string;
  name: string;
  code: string | null;
  description: string | null;
  status: TeamStatus;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  activeMemberCount?: number;
  activeMentorCount?: number;
}

export interface TeamMemberItem {
  membershipId: string;
  userId: string;
  email: string;
  firstName: string;
  lastName: string | null;
  displayName: string | null;
  joinedAt: string;
  leftAt: string | null;
  isActive: boolean;
  assignedBy: string;
}

export interface TeamMentorItem {
  assignmentId: string;
  mentorId: string;
  email: string;
  firstName: string;
  lastName: string | null;
  displayName: string | null;
  assignedAt: string;
  endedAt: string | null;
  isActive: boolean;
  assignedBy: string;
}

export interface TeamDetailResponse {
  team: TeamItem;
  members: TeamMemberItem[];
  mentors: TeamMentorItem[];
}

export interface ListTeamsParams {
  search?: string;
  status?: TeamStatus;
  sortBy?: 'name' | 'createdAt' | 'updatedAt' | 'code' | 'status';
  sortOrder?: 'asc' | 'desc';
  page?: number;
  limit?: number;
}

export interface CreateTeamInput {
  name: string;
  code: string;
  description?: string;
}

export interface UpdateTeamInput {
  name?: string;
  code?: string;
  description?: string;
  status?: TeamStatus;
}

// ==========================================
// PROJECTS
// ==========================================
export const ProjectStatuses = {
  PLANNING: 'PLANNING',
  ACTIVE: 'ACTIVE',
  ON_HOLD: 'ON_HOLD',
  COMPLETED: 'COMPLETED',
  ARCHIVED: 'ARCHIVED',
} as const;
export type ProjectStatus = (typeof ProjectStatuses)[keyof typeof ProjectStatuses];

export const ProjectPriorities = {
  LOW: 'LOW',
  MEDIUM: 'MEDIUM',
  HIGH: 'HIGH',
  CRITICAL: 'CRITICAL',
} as const;
export type ProjectPriority = (typeof ProjectPriorities)[keyof typeof ProjectPriorities];

export const ProjectTypes = {
  CLIENT: 'CLIENT',
  INTERNAL: 'INTERNAL',
  ASSESSMENT: 'ASSESSMENT',
  EXPERIMENT: 'EXPERIMENT',
} as const;
export type ProjectType = (typeof ProjectTypes)[keyof typeof ProjectTypes];

export interface ProjectItem {
  id: string;
  teamId: string;
  name: string;
  code: string;
  description: string | null;
  status: ProjectStatus;
  priority: ProjectPriority;
  projectType: ProjectType;
  startDate: string | null;
  targetEndDate: string | null;
  actualEndDate: string | null;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  archivedAt: string | null;
}

export interface ProjectMemberItem {
  id: string;
  projectId: string;
  userId: string;
  addedBy: string;
  joinedAt: string;
  leftAt: string | null;
  isActive: boolean;
  createdAt: string;
  user?: {
    email: string;
    firstName: string;
    lastName: string | null;
    displayName: string | null;
  };
}

export interface ListProjectsParams {
  search?: string;
  teamId?: string;
  status?: ProjectStatus;
  priority?: ProjectPriority;
  projectType?: ProjectType;
  developerId?: string;
  sortBy?: 'name' | 'createdAt' | 'updatedAt' | 'startDate' | 'targetEndDate' | 'priority' | 'status';
  sortOrder?: 'asc' | 'desc';
  page?: number;
  limit?: number;
}

export interface CreateProjectInput {
  teamId: string;
  name: string;
  code: string;
  description?: string;
  priority?: ProjectPriority;
  projectType?: ProjectType;
  startDate?: string;
  targetEndDate?: string;
}

export interface UpdateProjectInput {
  name?: string;
  description?: string;
  status?: ProjectStatus;
  priority?: ProjectPriority;
  projectType?: ProjectType;
  startDate?: string | null;
  targetEndDate?: string | null;
  actualEndDate?: string | null;
}

// ==========================================
// MILESTONES
// ==========================================
export const MilestoneStatuses = {
  PLANNED: 'PLANNED',
  IN_PROGRESS: 'IN_PROGRESS',
  COMPLETED: 'COMPLETED',
  CANCELLED: 'CANCELLED',
} as const;
export type MilestoneStatus = (typeof MilestoneStatuses)[keyof typeof MilestoneStatuses];

export interface MilestoneItem {
  id: string;
  projectId: string;
  title: string;
  description: string | null;
  status: MilestoneStatus;
  completionPercentage: number;
  startDate: string | null;
  dueDate: string | null;
  completedAt: string | null;
  createdById: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateMilestoneInput {
  title: string;
  description?: string;
  status?: MilestoneStatus;
  startDate?: string;
  dueDate?: string;
}

export interface UpdateMilestoneInput {
  title?: string;
  description?: string;
  status?: MilestoneStatus;
  startDate?: string | null;
  dueDate?: string | null;
}

// ==========================================
// TASKS
// ==========================================
export const TaskStatuses = {
  BACKLOG: 'BACKLOG',
  TODO: 'TODO',
  IN_PROGRESS: 'IN_PROGRESS',
  IN_REVIEW: 'IN_REVIEW',
  CHANGES_REQUESTED: 'CHANGES_REQUESTED',
  COMPLETED: 'COMPLETED',
  BLOCKED: 'BLOCKED',
  CANCELLED: 'CANCELLED',
} as const;
export type TaskStatus = (typeof TaskStatuses)[keyof typeof TaskStatuses];

export const TaskPriorities = {
  LOW: 'LOW',
  MEDIUM: 'MEDIUM',
  HIGH: 'HIGH',
  CRITICAL: 'CRITICAL',
} as const;
export type TaskPriority = (typeof TaskPriorities)[keyof typeof TaskPriorities];

export interface TaskAssignmentItem {
  id: string;
  taskId: string;
  userId: string;
  assignedById: string;
  assignedAt: string;
  endedAt: string | null;
  isActive: boolean;
}

export interface TaskSubmissionItem {
  id: string;
  taskId: string;
  submittedById: string;
  content: string;
  artifactsUrl?: string | null;
  submittedAt: string;
  status: 'PENDING' | 'APPROVED' | 'CHANGES_REQUESTED' | 'REJECTED';
}

export interface TaskReviewItem {
  id: string;
  submissionId: string;
  reviewerId: string;
  feedback: string;
  verdict: 'APPROVED' | 'CHANGES_REQUESTED' | 'REJECTED';
  reviewedAt: string;
}

export interface TaskCommentItem {
  id: string;
  taskId: string;
  authorId: string;
  content: string;
  createdAt: string;
  updatedAt?: string;
}

export interface TaskItem {
  id: string;
  projectId: string;
  milestoneId: string | null;
  parentTaskId: string | null;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  estimatedHours: number | null;
  actualHours: number | null;
  startDate: string | null;
  dueDate: string | null;
  completedAt: string | null;
  archivedAt: string | null;
  createdById: string;
  createdAt: string;
  updatedAt: string;
  assigneeId?: string | null;
  teamId?: string | null;
}

export interface TaskDetailResponse {
  task: TaskItem;
  assignments: TaskAssignmentItem[];
  subtasks: TaskItem[];
  dependencies: { id: string; taskId: string; dependsOnTaskId: string; createdById: string; createdAt: string }[];
  submissions: TaskSubmissionItem[];
  reviews: TaskReviewItem[];
  comments: TaskCommentItem[];
}

export interface ListTasksParams {
  search?: string;
  projectId?: string;
  milestoneId?: string;
  parentTaskId?: string | null;
  assigneeId?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  sortBy?: 'title' | 'createdAt' | 'updatedAt' | 'startDate' | 'dueDate' | 'priority' | 'status';
  sortOrder?: 'asc' | 'desc';
  page?: number;
  limit?: number;
}

export interface CreateTaskInput {
  projectId: string;
  milestoneId?: string;
  parentTaskId?: string;
  title: string;
  description?: string;
  priority?: TaskPriority;
  estimatedHours?: number;
  startDate?: string;
  dueDate?: string;
}

export interface UpdateTaskInput {
  title?: string;
  description?: string;
  milestoneId?: string | null;
  priority?: TaskPriority;
  estimatedHours?: number | null;
  actualHours?: number | null;
  startDate?: string | null;
  dueDate?: string | null;
}
