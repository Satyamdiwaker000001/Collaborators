import type { Project, ProjectMember, ProjectPriority, ProjectStatus, ProjectType } from '../domain/project.types.js';

export interface ProjectFilterCriteria {
  search?: string | undefined;
  teamId?: string | undefined;
  status?: ProjectStatus | undefined;
  priority?: ProjectPriority | undefined;
  projectType?: ProjectType | undefined;
  developerId?: string | undefined;
  sortBy?: 'name' | 'createdAt' | 'updatedAt' | 'startDate' | 'targetEndDate' | 'priority' | 'status' | undefined;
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

export interface IProjectRepository {
  // Project operations
  findById(id: string): Promise<Project | null>;
  findByCode(code: string): Promise<Project | null>;
  findMany(
    criteria: ProjectFilterCriteria,
    scope?: {
      projectIds?: string[] | undefined;
      teamIds?: string[] | undefined;
    },
  ): Promise<PaginatedResult<Project>>;
  create(project: Omit<Project, 'id' | 'createdAt' | 'updatedAt' | 'archivedAt' | 'deletedAt'>): Promise<Project>;
  update(id: string, patch: Partial<Omit<Project, 'id' | 'teamId' | 'createdAt' | 'createdBy'>>): Promise<Project | null>;
  softDelete(id: string): Promise<boolean>;

  // Project membership operations
  findActiveMember(projectId: string, userId: string): Promise<ProjectMember | null>;
  findMembersByProject(projectId: string, activeOnly?: boolean): Promise<ProjectMember[]>;
  findMembersByUser(userId: string, activeOnly?: boolean): Promise<ProjectMember[]>;
  createMember(projectId: string, userId: string, addedBy: string): Promise<ProjectMember>;
  endMember(projectId: string, userId: string): Promise<ProjectMember | null>;
  countActiveMembers(projectId: string): Promise<number>;
}

