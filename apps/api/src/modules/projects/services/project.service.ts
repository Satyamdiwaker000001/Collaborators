import type { AuthenticatedUser } from '../../../common/auth/index.js';
import { Roles } from '../../../common/auth/roles.js';
import type { ITeamRepository } from '../../teams/repositories/team-repository.interface.js';
import type { IUserRepository } from '../../users/repositories/user-repository.interface.js';
import {
  type Project,
  type ProjectMemberResponse,
  type ProjectPriority,
  type ProjectResponse,
  type ProjectStatus,
  type ProjectType,
  ProjectStatuses,
  toProjectResponse,
} from '../domain/project.types.js';
import type {
  AssignProjectMemberDto,
  CreateProjectDto,
  ListProjectsQueryDto,
  UpdateProjectDto,
} from '../dto/project.schemas.js';
import type {
  IProjectRepository,
  PaginatedResult,
} from '../repositories/project-repository.interface.js';

export interface ProjectOperationError {
  status: number;
  message: string;
  code: string;
}

export class ProjectServiceError extends Error implements ProjectOperationError {
  constructor(
    public readonly status: number,
    message: string,
    public readonly code: string,
  ) {
    super(message);
    this.name = 'ProjectServiceError';
  }
}

export class ProjectService {
  constructor(
    private readonly projectRepository: IProjectRepository,
    private readonly teamRepository: ITeamRepository,
    private readonly userRepository: IUserRepository,
  ) {}

  /**
   * Create a project. Admin only.
   */
  async createProject(
    dto: CreateProjectDto,
    currentUser: AuthenticatedUser,
  ): Promise<ProjectResponse> {
    if (currentUser.role !== Roles.ADMIN) {
      throw new ProjectServiceError(403, 'Only Admins can create projects', 'FORBIDDEN');
    }

    // 1. Verify parent team exists and is not archived or deleted
    const team = await this.teamRepository.findById(dto.teamId);
    if (!team) {
      throw new ProjectServiceError(404, `Parent team '${dto.teamId}' not found`, 'TEAM_NOT_FOUND');
    }
    if (team.status === 'ARCHIVED' || team.deletedAt !== null) {
      throw new ProjectServiceError(400, 'Cannot create project in an archived or deleted team', 'TEAM_ARCHIVED');
    }

    // 2. If code is provided, verify uniqueness
    if (dto.code) {
      const existing = await this.projectRepository.findByCode(dto.code);
      if (existing) {
        throw new ProjectServiceError(
          409,
          `Project code '${dto.code}' is already in use`,
          'PROJECT_CODE_EXISTS',
        );
      }
    }

    // 3. Create project
    const project = await this.projectRepository.create({
      teamId: dto.teamId,
      name: dto.name,
      code: dto.code ?? null,
      description: dto.description ?? null,
      objectives: dto.objectives ?? null,
      projectType: dto.projectType,
      priority: dto.priority,
      status: ProjectStatuses.PLANNING,
      startDate: dto.startDate ?? null,
      targetEndDate: dto.targetEndDate ?? null,
      actualEndDate: null,
      createdBy: currentUser.id,
    });

    return toProjectResponse(project, { activeMemberCount: 0, members: [] });
  }

  /**
   * Get project by ID, enforcing resource-level access.
   */
  async getProjectById(
    projectId: string,
    currentUser: AuthenticatedUser,
  ): Promise<ProjectResponse> {
    const project = await this.projectRepository.findById(projectId);
    if (!project) {
      throw new ProjectServiceError(404, 'Project not found', 'NOT_FOUND');
    }

    // Access checks:
    // ADMIN: unrestricted
    // MENTOR: must be assigned to parent team
    // DEVELOPER: must belong to parent team AND be assigned to this project
    // CANDIDATE: forbidden
    if (currentUser.role === Roles.ADMIN) {
      // Allowed
    } else if (currentUser.role === Roles.MENTOR) {
      const isAssigned = currentUser.assignments?.teamIds?.has(project.teamId) ?? false;
      if (!isAssigned) {
        throw new ProjectServiceError(
          403,
          'Mentors can only access projects of assigned teams',
          'FORBIDDEN',
        );
      }
    } else if (currentUser.role === Roles.DEVELOPER) {
      const belongsToTeam = currentUser.assignments?.teamIds?.has(project.teamId) ?? false;
      const isAssignedToProject =
        (currentUser.assignments?.projectIds?.has(project.id) ?? false) ||
        (await this.projectRepository.findActiveMember(project.id, currentUser.id)) !== null;

      if (!belongsToTeam || !isAssignedToProject) {
        throw new ProjectServiceError(
          403,
          'Developers can only access assigned projects within their teams',
          'FORBIDDEN',
        );
      }
    } else {
      throw new ProjectServiceError(
        403,
        'Candidates cannot access internal projects',
        'FORBIDDEN',
      );
    }

    // Build member responses
    const activeMembers = await this.projectRepository.findMembersByProject(project.id, true);
    const memberResponses: ProjectMemberResponse[] = [];

    for (const m of activeMembers) {
      const user = await this.userRepository.findById(m.userId);
      if (user) {
        memberResponses.push({
          membershipId: m.id,
          userId: user.id,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
          displayName: user.displayName,
          joinedAt: m.joinedAt.toISOString(),
          leftAt: null,
          isActive: true,
          addedBy: m.addedBy,
        });
      }
    }

    return toProjectResponse(project, {
      activeMemberCount: activeMembers.length,
      members: memberResponses,
    });
  }

  /**
   * List projects with filtering, pagination, and role-based scoping.
   */
  async listProjects(
    query: ListProjectsQueryDto,
    currentUser: AuthenticatedUser,
  ): Promise<PaginatedResult<ProjectResponse>> {
    let scope: { projectIds?: string[]; teamIds?: string[] } | undefined;

    if (currentUser.role === Roles.ADMIN) {
      // Unscoped
      scope = undefined;
    } else if (currentUser.role === Roles.MENTOR) {
      // Mentors see all projects in teams they are assigned to
      const teamIds = currentUser.assignments?.teamIds ? Array.from(currentUser.assignments.teamIds) : [];
      scope = { teamIds };
    } else if (currentUser.role === Roles.DEVELOPER) {
      // Developers see only projects they are assigned to AND within their teams
      const teamIds = currentUser.assignments?.teamIds ? Array.from(currentUser.assignments.teamIds) : [];
      const userMemberships = await this.projectRepository.findMembersByUser(currentUser.id, true);
      const assignedProjectIds = new Set([
        ...(currentUser.assignments?.projectIds ? Array.from(currentUser.assignments.projectIds) : []),
        ...userMemberships.map((m) => m.projectId),
      ]);
      scope = {
        teamIds,
        projectIds: Array.from(assignedProjectIds),
      };
    } else {
      // Candidates have no project access
      return {
        data: [],
        total: 0,
        page: query.page,
        limit: query.limit,
        totalPages: 0,
      };
    }

    const result = await this.projectRepository.findMany(
      {
        search: query.search,
        teamId: query.teamId,
        status: query.status,
        priority: query.priority,
        projectType: query.projectType,
        developerId: query.developerId,
        sortBy: query.sortBy,
        sortOrder: query.sortOrder,
        page: query.page,
        limit: query.limit,
      },
      scope,
    );

    const data: ProjectResponse[] = [];
    for (const proj of result.data) {
      const count = await this.projectRepository.countActiveMembers(proj.id);
      data.push(toProjectResponse(proj, { activeMemberCount: count }));
    }

    return {
      data,
      total: result.total,
      page: result.page,
      limit: result.limit,
      totalPages: result.totalPages,
    };
  }

  /**
   * Update project. Admin only.
   */
  async updateProject(
    projectId: string,
    dto: UpdateProjectDto,
    currentUser: AuthenticatedUser,
  ): Promise<ProjectResponse> {
    if (currentUser.role !== Roles.ADMIN) {
      throw new ProjectServiceError(403, 'Only Admins can update projects', 'FORBIDDEN');
    }

    const project = await this.projectRepository.findById(projectId);
    if (!project) {
      throw new ProjectServiceError(404, 'Project not found', 'NOT_FOUND');
    }

    if (dto.code && dto.code !== project.code) {
      const existing = await this.projectRepository.findByCode(dto.code);
      if (existing && existing.id !== projectId) {
        throw new ProjectServiceError(
          409,
          `Project code '${dto.code}' is already in use`,
          'PROJECT_CODE_EXISTS',
        );
      }
    }

    const patch: Partial<Omit<Project, 'id' | 'teamId' | 'createdAt' | 'createdBy'>> = {};
    if (dto.name !== undefined) patch.name = dto.name;
    if (dto.code !== undefined) patch.code = dto.code;
    if (dto.description !== undefined) patch.description = dto.description;
    if (dto.objectives !== undefined) patch.objectives = dto.objectives;
    if (dto.projectType !== undefined) patch.projectType = dto.projectType;
    if (dto.priority !== undefined) patch.priority = dto.priority;
    if (dto.status !== undefined) patch.status = dto.status;
    if (dto.startDate !== undefined) patch.startDate = dto.startDate;
    if (dto.targetEndDate !== undefined) patch.targetEndDate = dto.targetEndDate;
    if (dto.actualEndDate !== undefined) patch.actualEndDate = dto.actualEndDate;

    // If status is updated to ARCHIVED, record archivedAt
    if (dto.status === ProjectStatuses.ARCHIVED && project.status !== ProjectStatuses.ARCHIVED) {
      patch.archivedAt = new Date();
    } else if (dto.status && dto.status !== ProjectStatuses.ARCHIVED && project.status === ProjectStatuses.ARCHIVED) {
      patch.archivedAt = null;
    }

    const updated = await this.projectRepository.update(projectId, patch);
    if (!updated) {
      throw new ProjectServiceError(404, 'Project not found', 'NOT_FOUND');
    }

    const activeCount = await this.projectRepository.countActiveMembers(projectId);
    return toProjectResponse(updated, { activeMemberCount: activeCount });
  }

  /**
   * Archive project. Admin only.
   */
  async archiveProject(
    projectId: string,
    currentUser: AuthenticatedUser,
  ): Promise<ProjectResponse> {
    if (currentUser.role !== Roles.ADMIN) {
      throw new ProjectServiceError(403, 'Only Admins can archive projects', 'FORBIDDEN');
    }

    const project = await this.projectRepository.findById(projectId);
    if (!project) {
      throw new ProjectServiceError(404, 'Project not found', 'NOT_FOUND');
    }

    if (project.status === ProjectStatuses.ARCHIVED) {
      return toProjectResponse(project);
    }

    const updated = await this.projectRepository.update(projectId, {
      status: ProjectStatuses.ARCHIVED,
      archivedAt: new Date(),
    });

    if (!updated) {
      throw new ProjectServiceError(404, 'Project not found', 'NOT_FOUND');
    }

    const activeCount = await this.projectRepository.countActiveMembers(projectId);
    return toProjectResponse(updated, { activeMemberCount: activeCount });
  }

  /**
   * Soft delete project. Admin only.
   */
  async deleteProject(
    projectId: string,
    currentUser: AuthenticatedUser,
  ): Promise<boolean> {
    if (currentUser.role !== Roles.ADMIN) {
      throw new ProjectServiceError(403, 'Only Admins can delete projects', 'FORBIDDEN');
    }

    const project = await this.projectRepository.findById(projectId);
    if (!project) {
      throw new ProjectServiceError(404, 'Project not found', 'NOT_FOUND');
    }

    return await this.projectRepository.softDelete(projectId);
  }

  /**
   * Assign developer to project. Admin only.
   * Business rules:
   * 1. Project must exist and not be archived or deleted.
   * 2. User must exist, be ACTIVE, and have role DEVELOPER.
   * 3. Developer must belong to the parent team (active membership).
   * 4. Developer must not already be an active member of this project.
   */
  async assignMember(
    projectId: string,
    dto: AssignProjectMemberDto,
    currentUser: AuthenticatedUser,
  ): Promise<ProjectMemberResponse> {
    if (currentUser.role !== Roles.ADMIN) {
      throw new ProjectServiceError(403, 'Only Admins can assign developers to projects', 'FORBIDDEN');
    }

    // 1. Project validation
    const project = await this.projectRepository.findById(projectId);
    if (!project) {
      throw new ProjectServiceError(404, 'Project not found', 'PROJECT_NOT_FOUND');
    }
    if (project.status === ProjectStatuses.ARCHIVED || project.archivedAt !== null) {
      throw new ProjectServiceError(
        400,
        'Cannot assign developers to an archived project',
        'PROJECT_ARCHIVED',
      );
    }

    // 2. User validation
    const user = await this.userRepository.findById(dto.developerId);
    if (!user) {
      throw new ProjectServiceError(404, 'User not found', 'USER_NOT_FOUND');
    }
    if (user.role !== Roles.DEVELOPER) {
      throw new ProjectServiceError(
        400,
        'Only users with role DEVELOPER can be assigned to projects',
        'INVALID_ROLE',
      );
    }
    if (user.accountStatus !== 'ACTIVE') {
      throw new ProjectServiceError(
        400,
        'Only ACTIVE developers can be assigned to projects',
        'USER_NOT_ACTIVE',
      );
    }

    // 3. Parent team membership validation
    const teamMembership = await this.teamRepository.findActiveMembership(
      project.teamId,
      dto.developerId,
    );
    if (!teamMembership) {
      throw new ProjectServiceError(
        400,
        'Developer must be an active member of the project parent team before being assigned',
        'DEVELOPER_NOT_IN_TEAM',
      );
    }

    // 4. Duplicate assignment check
    const existing = await this.projectRepository.findActiveMember(projectId, dto.developerId);
    if (existing) {
      throw new ProjectServiceError(
        409,
        'Developer is already assigned to this project',
        'ALREADY_ASSIGNED',
      );
    }

    // 5. Create membership
    const member = await this.projectRepository.createMember(
      projectId,
      dto.developerId,
      currentUser.id,
    );

    return {
      membershipId: member.id,
      userId: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      displayName: user.displayName,
      joinedAt: member.joinedAt.toISOString(),
      leftAt: null,
      isActive: true,
      addedBy: member.addedBy,
    };
  }

  /**
   * Remove developer from project. Admin only.
   */
  async removeMember(
    projectId: string,
    userId: string,
    currentUser: AuthenticatedUser,
  ): Promise<ProjectMemberResponse> {
    if (currentUser.role !== Roles.ADMIN) {
      throw new ProjectServiceError(403, 'Only Admins can remove developers from projects', 'FORBIDDEN');
    }

    const project = await this.projectRepository.findById(projectId);
    if (!project) {
      throw new ProjectServiceError(404, 'Project not found', 'PROJECT_NOT_FOUND');
    }

    const activeMember = await this.projectRepository.findActiveMember(projectId, userId);
    if (!activeMember) {
      throw new ProjectServiceError(
        404,
        'Active project membership not found for this user',
        'MEMBERSHIP_NOT_FOUND',
      );
    }

    const endedMember = await this.projectRepository.endMember(projectId, userId);
    if (!endedMember) {
      throw new ProjectServiceError(
        500,
        'Failed to terminate project membership',
        'INTERNAL_ERROR',
      );
    }

    const user = await this.userRepository.findById(userId);

    return {
      membershipId: endedMember.id,
      userId,
      email: user?.email ?? '',
      firstName: user?.firstName ?? '',
      lastName: user?.lastName ?? null,
      displayName: user?.displayName ?? null,
      joinedAt: endedMember.joinedAt.toISOString(),
      leftAt: endedMember.leftAt ? endedMember.leftAt.toISOString() : null,
      isActive: false,
      addedBy: endedMember.addedBy,
    };
  }

  /**
   * View full membership history for a project.
   * Permitted for:
   * - ADMIN
   * - Assigned MENTOR (of parent team)
   * - Assigned DEVELOPER (of this project)
   */
  async getProjectMemberHistory(
    projectId: string,
    currentUser: AuthenticatedUser,
  ): Promise<ProjectMemberResponse[]> {
    const project = await this.projectRepository.findById(projectId);
    if (!project) {
      throw new ProjectServiceError(404, 'Project not found', 'NOT_FOUND');
    }

    if (currentUser.role === Roles.ADMIN) {
      // Allowed
    } else if (currentUser.role === Roles.MENTOR) {
      if (!currentUser.assignments?.teamIds?.has(project.teamId)) {
        throw new ProjectServiceError(403, 'Forbidden', 'FORBIDDEN');
      }
    } else if (currentUser.role === Roles.DEVELOPER) {
      const isAssigned =
        (currentUser.assignments?.projectIds?.has(project.id) ?? false) ||
        (await this.projectRepository.findActiveMember(project.id, currentUser.id)) !== null;
      if (!isAssigned) {
        throw new ProjectServiceError(403, 'Forbidden', 'FORBIDDEN');
      }
    } else {
      throw new ProjectServiceError(403, 'Forbidden', 'FORBIDDEN');
    }

    const allMembers = await this.projectRepository.findMembersByProject(projectId, false);
    const result: ProjectMemberResponse[] = [];

    for (const m of allMembers) {
      const user = await this.userRepository.findById(m.userId);
      result.push({
        membershipId: m.id,
        userId: m.userId,
        email: user?.email ?? '',
        firstName: user?.firstName ?? '',
        lastName: user?.lastName ?? null,
        displayName: user?.displayName ?? null,
        joinedAt: m.joinedAt.toISOString(),
        leftAt: m.leftAt ? m.leftAt.toISOString() : null,
        isActive: m.leftAt === null,
        addedBy: m.addedBy,
      });
    }

    return result;
  }

  /**
   * Get all active projects for the current authenticated user (developer or mentor).
   */
  async getMyProjects(currentUser: AuthenticatedUser): Promise<ProjectResponse[]> {
    if ((currentUser.role as string) === "CANDIDATE") {
      return [];
    }

    if (currentUser.role === Roles.ADMIN) {
      const all = await this.projectRepository.findMany({ limit: 100 });
      const responses: ProjectResponse[] = [];
      for (const p of all.data) {
        const count = await this.projectRepository.countActiveMembers(p.id);
        responses.push(toProjectResponse(p, { activeMemberCount: count }));
      }
      return responses;
    }

    if (currentUser.role === Roles.MENTOR) {
      const teamIds = currentUser.assignments?.teamIds ? Array.from(currentUser.assignments.teamIds) : [];
      if (teamIds.length === 0) return [];

      const result = await this.projectRepository.findMany({ limit: 100 }, { teamIds });
      const responses: ProjectResponse[] = [];
      for (const p of result.data) {
        const count = await this.projectRepository.countActiveMembers(p.id);
        responses.push(toProjectResponse(p, { activeMemberCount: count }));
      }
      return responses;
    }

    if (currentUser.role === Roles.DEVELOPER) {
      const userMemberships = await this.projectRepository.findMembersByUser(currentUser.id, true);
      const projectIds = Array.from(
        new Set([
          ...(currentUser.assignments?.projectIds ? Array.from(currentUser.assignments.projectIds) : []),
          ...userMemberships.map((m) => m.projectId),
        ]),
      );

      if (projectIds.length === 0) return [];

      const teamIds = currentUser.assignments?.teamIds ? Array.from(currentUser.assignments.teamIds) : undefined;
      const result = await this.projectRepository.findMany(
        { limit: 100 },
        { projectIds, ...(teamIds ? { teamIds } : {}) },
      );
      const responses: ProjectResponse[] = [];
      for (const p of result.data) {
        const count = await this.projectRepository.countActiveMembers(p.id);
        responses.push(toProjectResponse(p, { activeMemberCount: count }));
      }
      return responses;
    }

    return [];
  }
}
