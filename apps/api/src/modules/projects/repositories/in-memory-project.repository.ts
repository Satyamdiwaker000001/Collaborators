import { randomUUID } from 'node:crypto';
import type { Project, ProjectMember } from '../domain/project.types.js';
import type {
  IProjectRepository,
  PaginatedResult,
  ProjectFilterCriteria,
} from './project-repository.interface.js';

export class InMemoryProjectRepository implements IProjectRepository {
  private projects: Map<string, Project> = new Map();
  private members: Map<string, ProjectMember> = new Map();

  async findById(id: string): Promise<Project | null> {
    const project = this.projects.get(id);
    if (!project || project.deletedAt !== null) {
      return null;
    }
    return { ...project };
  }

  async findByCode(code: string): Promise<Project | null> {
    const normalized = code.trim().toLowerCase();
    for (const project of this.projects.values()) {
      if (
        project.deletedAt === null &&
        project.code &&
        project.code.trim().toLowerCase() === normalized
      ) {
        return { ...project };
      }
    }
    return null;
  }

  async findMany(
    criteria: ProjectFilterCriteria,
    scope?: {
      projectIds?: string[] | undefined;
      teamIds?: string[] | undefined;
    },
  ): Promise<PaginatedResult<Project>> {
    let result = Array.from(this.projects.values()).filter(
      (p) => p.deletedAt === null,
    );

    // Apply scoping if provided
    if (scope?.projectIds !== undefined) {
      const allowedProjectIds = new Set(scope.projectIds);
      result = result.filter((p) => allowedProjectIds.has(p.id));
    }

    if (scope?.teamIds !== undefined) {
      const allowedTeamIds = new Set(scope.teamIds);
      result = result.filter((p) => allowedTeamIds.has(p.teamId));
    }

    // Apply developerId filter if specified (find projects developer is active in)
    if (criteria.developerId) {
      const devActiveProjectIds = new Set(
        Array.from(this.members.values())
          .filter(
            (m) =>
              m.userId === criteria.developerId &&
              m.leftAt === null,
          )
          .map((m) => m.projectId),
      );
      result = result.filter((p) => devActiveProjectIds.has(p.id));
    }

    // Filter by teamId
    if (criteria.teamId) {
      result = result.filter((p) => p.teamId === criteria.teamId);
    }

    // Filter by status
    if (criteria.status) {
      result = result.filter((p) => p.status === criteria.status);
    }

    // Filter by priority
    if (criteria.priority) {
      result = result.filter((p) => p.priority === criteria.priority);
    }

    // Filter by projectType
    if (criteria.projectType) {
      result = result.filter((p) => p.projectType === criteria.projectType);
    }

    // Filter by search (name, code, description)
    if (criteria.search) {
      const term = criteria.search.toLowerCase();
      result = result.filter(
        (p) =>
          p.name.toLowerCase().includes(term) ||
          (p.code && p.code.toLowerCase().includes(term)) ||
          (p.description && p.description.toLowerCase().includes(term)),
      );
    }

    // Sort
    const sortBy = criteria.sortBy ?? 'createdAt';
    const sortOrder = criteria.sortOrder ?? 'desc';
    result.sort((a, b) => {
      let valA: string | number;
      let valB: string | number;

      if (sortBy === 'name') {
        valA = a.name.toLowerCase();
        valB = b.name.toLowerCase();
      } else if (sortBy === 'startDate') {
        valA = a.startDate ?? '';
        valB = b.startDate ?? '';
      } else if (sortBy === 'targetEndDate') {
        valA = a.targetEndDate ?? '';
        valB = b.targetEndDate ?? '';
      } else if (sortBy === 'priority') {
        valA = a.priority;
        valB = b.priority;
      } else if (sortBy === 'status') {
        valA = a.status;
        valB = b.status;
      } else if (sortBy === 'updatedAt') {
        valA = a.updatedAt.getTime();
        valB = b.updatedAt.getTime();
      } else {
        valA = a.createdAt.getTime();
        valB = b.createdAt.getTime();
      }

      if (valA < valB) return sortOrder === 'asc' ? -1 : 1;
      if (valA > valB) return sortOrder === 'asc' ? 1 : -1;
      return 0;
    });

    const total = result.length;
    const page = criteria.page ?? 1;
    const limit = criteria.limit ?? 20;
    const startIndex = (page - 1) * limit;
    const paginated = result.slice(startIndex, startIndex + limit).map((p) => ({ ...p }));

    return {
      data: paginated,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
    };
  }

  async create(
    data: Omit<Project, 'id' | 'createdAt' | 'updatedAt' | 'archivedAt' | 'deletedAt'>,
  ): Promise<Project> {
    const now = new Date();
    const project: Project = {
      ...data,
      id: randomUUID(),
      createdAt: now,
      updatedAt: now,
      archivedAt: null,
      deletedAt: null,
    };
    this.projects.set(project.id, { ...project });
    return { ...project };
  }

  async update(
    id: string,
    patch: Partial<Omit<Project, 'id' | 'teamId' | 'createdAt' | 'createdBy'>>,
  ): Promise<Project | null> {
    const project = this.projects.get(id);
    if (!project || project.deletedAt !== null) {
      return null;
    }

    const updated: Project = {
      ...project,
      ...patch,
      updatedAt: new Date(),
    };
    this.projects.set(id, { ...updated });
    return { ...updated };
  }

  async softDelete(id: string): Promise<boolean> {
    const project = this.projects.get(id);
    if (!project || project.deletedAt !== null) {
      return false;
    }

    project.deletedAt = new Date();
    project.updatedAt = new Date();
    this.projects.set(id, project);
    return true;
  }

  async findActiveMember(projectId: string, userId: string): Promise<ProjectMember | null> {
    for (const member of this.members.values()) {
      if (
        member.projectId === projectId &&
        member.userId === userId &&
        member.leftAt === null
      ) {
        return { ...member };
      }
    }
    return null;
  }

  async findMembersByProject(projectId: string, activeOnly = false): Promise<ProjectMember[]> {
    const result: ProjectMember[] = [];
    for (const member of this.members.values()) {
      if (member.projectId === projectId) {
        if (!activeOnly || member.leftAt === null) {
          result.push({ ...member });
        }
      }
    }
    result.sort((a, b) => b.joinedAt.getTime() - a.joinedAt.getTime());
    return result;
  }

  async findMembersByUser(userId: string, activeOnly = false): Promise<ProjectMember[]> {
    const result: ProjectMember[] = [];
    for (const member of this.members.values()) {
      if (member.userId === userId) {
        if (!activeOnly || member.leftAt === null) {
          result.push({ ...member });
        }
      }
    }
    result.sort((a, b) => b.joinedAt.getTime() - a.joinedAt.getTime());
    return result;
  }

  async createMember(projectId: string, userId: string, addedBy: string): Promise<ProjectMember> {
    const now = new Date();
    const member: ProjectMember = {
      id: randomUUID(),
      projectId,
      userId,
      joinedAt: now,
      leftAt: null,
      addedBy,
      createdAt: now,
    };
    this.members.set(member.id, { ...member });
    return { ...member };
  }

  async endMember(projectId: string, userId: string): Promise<ProjectMember | null> {
    for (const member of this.members.values()) {
      if (
        member.projectId === projectId &&
        member.userId === userId &&
        member.leftAt === null
      ) {
        member.leftAt = new Date();
        this.members.set(member.id, { ...member });
        return { ...member };
      }
    }
    return null;
  }

  async countActiveMembers(projectId: string): Promise<number> {
    let count = 0;
    for (const member of this.members.values()) {
      if (member.projectId === projectId && member.leftAt === null) {
        count++;
      }
    }
    return count;
  }

  /**
   * Helper for tests to clear state
   */
  clear(): void {
    this.projects.clear();
    this.members.clear();
  }
}

