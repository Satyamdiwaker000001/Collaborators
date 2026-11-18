export const ProjectStatuses = {
  PLANNING: 'PLANNING',
  ACTIVE: 'ACTIVE',
  ON_HOLD: 'ON_HOLD',
  COMPLETED: 'COMPLETED',
  CANCELLED: 'CANCELLED',
  ARCHIVED: 'ARCHIVED',
} as const;

export type ProjectStatus = (typeof ProjectStatuses)[keyof typeof ProjectStatuses];

export const ALL_PROJECT_STATUSES: readonly ProjectStatus[] = Object.freeze(
  Object.values(ProjectStatuses),
);

export function isProjectStatus(value: unknown): value is ProjectStatus {
  return typeof value === 'string' && (ALL_PROJECT_STATUSES as readonly string[]).includes(value);
}

export const ProjectPriorities = {
  LOW: 'LOW',
  MEDIUM: 'MEDIUM',
  HIGH: 'HIGH',
  CRITICAL: 'CRITICAL',
} as const;

export type ProjectPriority = (typeof ProjectPriorities)[keyof typeof ProjectPriorities];

export const ALL_PROJECT_PRIORITIES: readonly ProjectPriority[] = Object.freeze(
  Object.values(ProjectPriorities),
);

export const ProjectTypes = {
  INTERNAL: 'INTERNAL',
  CLIENT: 'CLIENT',
  ASSESSMENT: 'ASSESSMENT',
  RESEARCH: 'RESEARCH',
} as const;

export type ProjectType = (typeof ProjectTypes)[keyof typeof ProjectTypes];

export const ALL_PROJECT_TYPES: readonly ProjectType[] = Object.freeze(
  Object.values(ProjectTypes),
);

/**
 * Domain Project Entity
 */
export interface Project {
  id: string;
  teamId: string;
  name: string;
  code: string | null;
  description: string | null;
  objectives: string | null;
  projectType: ProjectType;
  priority: ProjectPriority;
  status: ProjectStatus;
  startDate: string | null; // ISO YYYY-MM-DD or date string
  targetEndDate: string | null;
  actualEndDate: string | null;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
  archivedAt: Date | null;
  deletedAt: Date | null;
}

/**
 * Project Member Entity (developer assignment history)
 * Active when leftAt is null.
 */
export interface ProjectMember {
  id: string;
  projectId: string;
  userId: string;
  joinedAt: Date;
  leftAt: Date | null;
  addedBy: string;
  createdAt: Date;
}

/**
 * Project Member details projected for API responses
 */
export interface ProjectMemberResponse {
  membershipId: string;
  userId: string;
  email: string;
  firstName: string;
  lastName: string | null;
  displayName: string | null;
  joinedAt: string;
  leftAt: string | null;
  isActive: boolean;
  addedBy: string;
}

/**
 * Public/Safe Project Response DTO
 */
export interface ProjectResponse {
  id: string;
  teamId: string;
  name: string;
  code: string | null;
  description: string | null;
  objectives: string | null;
  projectType: ProjectType;
  priority: ProjectPriority;
  status: ProjectStatus;
  startDate: string | null;
  targetEndDate: string | null;
  actualEndDate: string | null;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  archivedAt: string | null;
  activeMemberCount?: number | undefined;
  members?: ProjectMemberResponse[] | undefined;
}

export function toProjectResponse(
  project: Project,
  options?: {
    activeMemberCount?: number | undefined;
    members?: ProjectMemberResponse[] | undefined;
  },
): ProjectResponse {
  return {
    id: project.id,
    teamId: project.teamId,
    name: project.name,
    code: project.code,
    description: project.description,
    objectives: project.objectives,
    projectType: project.projectType,
    priority: project.priority,
    status: project.status,
    startDate: project.startDate,
    targetEndDate: project.targetEndDate,
    actualEndDate: project.actualEndDate,
    createdBy: project.createdBy,
    createdAt: project.createdAt.toISOString(),
    updatedAt: project.updatedAt.toISOString(),
    archivedAt: project.archivedAt ? project.archivedAt.toISOString() : null,
    ...(options?.activeMemberCount !== undefined ? { activeMemberCount: options.activeMemberCount } : {}),
    ...(options?.members !== undefined ? { members: options.members } : {}),
  };
}

