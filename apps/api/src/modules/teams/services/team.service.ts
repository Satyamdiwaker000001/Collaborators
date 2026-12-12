import { randomUUID } from 'node:crypto';
import type { ITeamRepository } from '../repositories/team-repository.interface.js';
import type { IUserRepository } from '../../users/repositories/user-repository.interface.js';
import type {
  CreateTeamDto,
  UpdateTeamDto,
  AssignMentorDto,
  AddTeamMemberDto,
  ListTeamsQueryDto,
} from '../dto/team.schemas.js';
import {
  type Team,
  type TeamResponse,
  type TeamMemberResponse,
  type TeamMentorResponse,
  toTeamResponse,
  TeamStatuses,
} from '../domain/team.types.js';
import { Roles } from '../../../common/auth/roles.js';
import { AppError } from '../../../utils/app-error.js';
import type { AuthenticatedUser } from '../../../common/auth/principal.js';
import type { PaginatedResult } from '../../users/repositories/user-repository.interface.js';

export class TeamService {
  constructor(
    private readonly teamRepository: ITeamRepository,
    private readonly userRepository: IUserRepository,
  ) {}

  /**
   * Create a new team (Admin only).
   * Supports optional initial mentor assignments.
   */
  public async createTeam(dto: CreateTeamDto, currentUser: AuthenticatedUser): Promise<TeamResponse> {
    if (currentUser.role !== Roles.ADMIN) {
      throw new AppError(403, 'Only administrators can create teams');
    }

    if (dto.code) {
      const existingCode = await this.teamRepository.findByCode(dto.code);
      if (existingCode) {
        throw new AppError(409, `Team with code '${dto.code}' already exists`);
      }
    }

    // Verify all specified mentors exist and have the MENTOR role
    if (dto.mentorIds && dto.mentorIds.length > 0) {
      for (const mentorId of dto.mentorIds) {
        const user = await this.userRepository.findById(mentorId);
        if (!user) {
          throw new AppError(404, `User not found for mentor assignment: ${mentorId}`);
        }
        if (user.role !== Roles.MENTOR) {
          throw new AppError(400, `User ${mentorId} does not have the MENTOR role`);
        }
        if (user.accountStatus !== 'ACTIVE') {
          throw new AppError(400, `Cannot assign inactive or suspended mentor: ${mentorId}`);
        }
      }
    }

    // Verify all specified developers exist and have the DEVELOPER role
    for (const developerId of dto.memberIds) {
      const user = await this.userRepository.findById(developerId);
      if (!user) {
        throw new AppError(404, `User not found for team member: ${developerId}`);
      }
      if (user.role !== Roles.DEVELOPER) {
        throw new AppError(400, `User ${developerId} does not have the DEVELOPER role`);
      }
      if (user.accountStatus !== 'ACTIVE') {
        throw new AppError(400, `Cannot add inactive or suspended developer: ${developerId}`);
      }
    }

    const teamId = randomUUID();
    const createdTeam = await this.teamRepository.create({
      id: teamId,
      name: dto.name,
      code: dto.code ?? null,
      description: dto.description ?? null,
      status: TeamStatuses.ACTIVE,
      createdBy: currentUser.id,
    });

    // Assign initial mentors if specified
    if (dto.mentorIds && dto.mentorIds.length > 0) {
      for (const mentorId of dto.mentorIds) {
        await this.teamRepository.createMentorAssignment({
          mentorId,
          teamId,
          assignedBy: currentUser.id,
          assignedAt: new Date(),
          endedAt: null,
          isActive: true,
        });
      }
    }

    // Assign initial developers
    for (const developerId of dto.memberIds) {
      await this.teamRepository.createMembership({
        id: randomUUID(),
        userId: developerId,
        teamId,
        assignedBy: currentUser.id,
        joinedAt: new Date(),
        leftAt: null,
      });
    }

    return this.getTeamById(teamId, currentUser);
  }

  /**
   * Get team details with active member & mentor rosters.
   * Enforces server-side boundary checks:
   * - ADMIN: all teams
   * - MENTOR: assigned teams only
   * - DEVELOPER: assigned teams only
   */
  public async getTeamById(teamId: string, currentUser: AuthenticatedUser): Promise<TeamResponse> {
    const team = await this.teamRepository.findById(teamId);
    if (!team) {
      throw new AppError(404, `Team not found: ${teamId}`);
    }

    // Role-specific boundary check
    if (currentUser.role === Roles.MENTOR) {
      if (!currentUser.assignments.teamIds.has(teamId)) {
        throw new AppError(403, 'Mentors can only access teams assigned to them');
      }
    } else if (currentUser.role === Roles.DEVELOPER) {
      if (!currentUser.assignments.teamIds.has(teamId)) {
        throw new AppError(403, 'Developers can only access teams they belong to');
      }
    } else {
      throw new AppError(403, 'Unauthorized access to team details');
    }

    const activeMemberCount = await this.teamRepository.countActiveMembers(teamId);
    const activeMentorCount = await this.teamRepository.countActiveMentors(teamId);

    const memberships = await this.teamRepository.findMembershipsByTeam(teamId, true);
    const mentorAssignments = await this.teamRepository.findMentorAssignmentsByTeam(teamId, true);

    const members: TeamMemberResponse[] = [];
    for (const mem of memberships) {
      const u = await this.userRepository.findById(mem.userId);
      if (u) {
        members.push({
          membershipId: mem.id,
          userId: u.id,
          email: u.email,
          firstName: u.firstName,
          lastName: u.lastName,
          displayName: u.displayName,
          joinedAt: mem.joinedAt.toISOString(),
          leftAt: mem.leftAt ? mem.leftAt.toISOString() : null,
          isActive: mem.leftAt === null,
          assignedBy: mem.assignedBy,
        });
      }
    }

    const mentors: TeamMentorResponse[] = [];
    for (const assignment of mentorAssignments) {
      const u = await this.userRepository.findById(assignment.mentorId);
      if (u) {
        mentors.push({
          assignmentId: assignment.id,
          mentorId: u.id,
          email: u.email,
          firstName: u.firstName,
          lastName: u.lastName,
          displayName: u.displayName,
          assignedAt: assignment.assignedAt.toISOString(),
          endedAt: assignment.endedAt ? assignment.endedAt.toISOString() : null,
          isActive: assignment.isActive,
          assignedBy: assignment.assignedBy,
        });
      }
    }

    return toTeamResponse(team, {
      activeMemberCount,
      activeMentorCount,
      members,
      mentors,
    });
  }

  /**
   * List teams with search, filter, pagination.
   * Non-admins are scoped automatically:
   * - ADMIN: all teams
   * - MENTOR: only assigned teams
   * - DEVELOPER: only assigned teams
   */
  public async listTeams(
    query: ListTeamsQueryDto,
    currentUser: AuthenticatedUser,
  ): Promise<PaginatedResult<TeamResponse>> {
    let scopedTeamIds: ReadonlySet<string> | undefined;

    if (currentUser.role === Roles.MENTOR || currentUser.role === Roles.DEVELOPER) {
      scopedTeamIds = currentUser.assignments.teamIds;
    }

    const result = await this.teamRepository.findMany(query, scopedTeamIds);

    const data: TeamResponse[] = [];
    for (const team of result.data) {
      const activeMemberCount = await this.teamRepository.countActiveMembers(team.id);
      const activeMentorCount = await this.teamRepository.countActiveMentors(team.id);
      data.push(toTeamResponse(team, { activeMemberCount, activeMentorCount }));
    }

    return {
      data,
      meta: result.meta,
    };
  }

  /**
   * Update team metadata (Admin only).
   */
  public async updateTeam(
    teamId: string,
    dto: UpdateTeamDto,
    currentUser: AuthenticatedUser,
  ): Promise<TeamResponse> {
    if (currentUser.role !== Roles.ADMIN) {
      throw new AppError(403, 'Only administrators can update teams');
    }

    const team = await this.teamRepository.findById(teamId);
    if (!team) {
      throw new AppError(404, `Team not found: ${teamId}`);
    }

    if (dto.code && dto.code !== team.code) {
      const existing = await this.teamRepository.findByCode(dto.code);
      if (existing && existing.id !== teamId) {
        throw new AppError(409, `Team with code '${dto.code}' already exists`);
      }
    }

    const updates: Partial<Omit<Team, 'id' | 'createdAt' | 'updatedAt'>> = {};
    if (dto.name !== undefined) updates.name = dto.name;
    if (dto.code !== undefined) updates.code = dto.code;
    if (dto.description !== undefined) updates.description = dto.description;
    if (dto.status !== undefined) updates.status = dto.status;

    await this.teamRepository.update(teamId, updates);
    return this.getTeamById(teamId, currentUser);
  }

  /**
   * Archive team (Admin only).
   */
  public async archiveTeam(teamId: string, currentUser: AuthenticatedUser): Promise<TeamResponse> {
    if (currentUser.role !== Roles.ADMIN) {
      throw new AppError(403, 'Only administrators can archive teams');
    }

    const team = await this.teamRepository.findById(teamId);
    if (!team) {
      throw new AppError(404, `Team not found: ${teamId}`);
    }

    await this.teamRepository.update(teamId, { status: TeamStatuses.ARCHIVED });
    return this.getTeamById(teamId, currentUser);
  }

  /**
   * Soft-delete team (Admin only).
   */
  public async deleteTeam(teamId: string, currentUser: AuthenticatedUser): Promise<boolean> {
    if (currentUser.role !== Roles.ADMIN) {
      throw new AppError(403, 'Only administrators can delete teams');
    }

    const team = await this.teamRepository.findById(teamId);
    if (!team) {
      throw new AppError(404, `Team not found: ${teamId}`);
    }

    return this.teamRepository.softDelete(teamId);
  }

  /**
   * Assign a Mentor to a team (Admin only).
   * Validates:
   * 1. Team exists and is active.
   * 2. Target user exists and has MENTOR role.
   * 3. Mentor is not already actively assigned to this team (no duplicates).
   */
  public async assignMentor(
    teamId: string,
    dto: AssignMentorDto,
    currentUser: AuthenticatedUser,
  ): Promise<TeamMentorResponse> {
    if (currentUser.role !== Roles.ADMIN) {
      throw new AppError(403, 'Only administrators can assign mentors to teams');
    }

    const team = await this.teamRepository.findById(teamId);
    if (!team) {
      throw new AppError(404, `Team not found: ${teamId}`);
    }
    if (team.status === TeamStatuses.ARCHIVED) {
      throw new AppError(400, 'Cannot assign mentor to an archived team');
    }

    const mentor = await this.userRepository.findById(dto.mentorId);
    if (!mentor) {
      throw new AppError(404, `User not found: ${dto.mentorId}`);
    }
    if (mentor.role !== Roles.MENTOR) {
      throw new AppError(400, `User ${dto.mentorId} cannot be assigned as mentor (Role: ${mentor.role})`);
    }
    if (mentor.accountStatus !== 'ACTIVE') {
      throw new AppError(400, `Cannot assign mentor with account status: ${mentor.accountStatus}`);
    }

    const existingAssignment = await this.teamRepository.findActiveMentorAssignment(teamId, dto.mentorId);
    if (existingAssignment) {
      throw new AppError(409, `Mentor ${dto.mentorId} is already actively assigned to team ${teamId}`);
    }

    const newAssignment = await this.teamRepository.createMentorAssignment({
      mentorId: dto.mentorId,
      teamId,
      assignedBy: currentUser.id,
      assignedAt: new Date(),
      endedAt: null,
      isActive: true,
    });

    return {
      assignmentId: newAssignment.id,
      mentorId: mentor.id,
      email: mentor.email,
      firstName: mentor.firstName,
      lastName: mentor.lastName,
      displayName: mentor.displayName,
      assignedAt: newAssignment.assignedAt.toISOString(),
      endedAt: null,
      isActive: true,
      assignedBy: currentUser.id,
    };
  }

  /**
   * Remove a mentor assignment from a team (Admin only).
   */
  public async removeMentor(
    teamId: string,
    mentorId: string,
    currentUser: AuthenticatedUser,
  ): Promise<boolean> {
    if (currentUser.role !== Roles.ADMIN) {
      throw new AppError(403, 'Only administrators can remove mentors from teams');
    }

    const team = await this.teamRepository.findById(teamId);
    if (!team) {
      throw new AppError(404, `Team not found: ${teamId}`);
    }

    const activeAssignment = await this.teamRepository.findActiveMentorAssignment(teamId, mentorId);
    if (!activeAssignment) {
      throw new AppError(404, `No active mentor assignment found for mentor ${mentorId} in team ${teamId}`);
    }

    const result = await this.teamRepository.endMentorAssignment(teamId, mentorId);
    return result !== null;
  }

  /**
   * Add a Developer to a team (Admin only).
   * Validates:
   * 1. Team exists and is active.
   * 2. Target user exists and has DEVELOPER role.
   * 3. Developer is not already an active member of this team (no duplicates).
   * Note: Multi-team membership is supported across different teams.
   */
  public async addMember(
    teamId: string,
    dto: AddTeamMemberDto,
    currentUser: AuthenticatedUser,
  ): Promise<TeamMemberResponse> {
    if (currentUser.role !== Roles.ADMIN) {
      throw new AppError(403, 'Only administrators can add members to teams');
    }

    const team = await this.teamRepository.findById(teamId);
    if (!team) {
      throw new AppError(404, `Team not found: ${teamId}`);
    }
    if (team.status === TeamStatuses.ARCHIVED) {
      throw new AppError(400, 'Cannot add member to an archived team');
    }

    const developer = await this.userRepository.findById(dto.developerId);
    if (!developer) {
      throw new AppError(404, `User not found: ${dto.developerId}`);
    }
    if (developer.role !== Roles.DEVELOPER) {
      throw new AppError(
        400,
        `User ${dto.developerId} is not a developer (Role: ${developer.role}). Only DEVELOPER can be added as member`,
      );
    }
    if (developer.accountStatus !== 'ACTIVE') {
      throw new AppError(400, `Cannot add member with account status: ${developer.accountStatus}`);
    }

    const activeMembership = await this.teamRepository.findActiveMembership(teamId, dto.developerId);
    if (activeMembership) {
      throw new AppError(409, `User ${dto.developerId} is already an active member of team ${teamId}`);
    }

    const now = new Date();
    const newMembership = await this.teamRepository.createMembership({
      id: randomUUID(),
      teamId,
      userId: dto.developerId,
      joinedAt: now,
      leftAt: null,
      assignedBy: currentUser.id,
    });

    return {
      membershipId: newMembership.id,
      userId: developer.id,
      email: developer.email,
      firstName: developer.firstName,
      lastName: developer.lastName,
      displayName: developer.displayName,
      joinedAt: newMembership.joinedAt.toISOString(),
      leftAt: null,
      isActive: true,
      assignedBy: currentUser.id,
    };
  }

  /**
   * Remove a Developer from a team (Admin only).
   * Marks leftAt timestamp without destroying historical record.
   */
  public async removeMember(
    teamId: string,
    userId: string,
    currentUser: AuthenticatedUser,
  ): Promise<boolean> {
    if (currentUser.role !== Roles.ADMIN) {
      throw new AppError(403, 'Only administrators can remove members from teams');
    }

    const team = await this.teamRepository.findById(teamId);
    if (!team) {
      throw new AppError(404, `Team not found: ${teamId}`);
    }

    const activeMembership = await this.teamRepository.findActiveMembership(teamId, userId);
    if (!activeMembership) {
      throw new AppError(404, `User ${userId} is not an active member of team ${teamId}`);
    }

    const result = await this.teamRepository.endMembership(teamId, userId);
    return result !== null;
  }

  /**
   * Get team membership history (all past and current members).
   */
  public async getMembershipHistory(
    teamId: string,
    currentUser: AuthenticatedUser,
  ): Promise<TeamMemberResponse[]> {
    // Check access to team
    await this.getTeamById(teamId, currentUser);

    const allMemberships = await this.teamRepository.findMembershipsByTeam(teamId, false);
    const history: TeamMemberResponse[] = [];

    for (const mem of allMemberships) {
      const u = await this.userRepository.findById(mem.userId);
      if (u) {
        history.push({
          membershipId: mem.id,
          userId: u.id,
          email: u.email,
          firstName: u.firstName,
          lastName: u.lastName,
          displayName: u.displayName,
          joinedAt: mem.joinedAt.toISOString(),
          leftAt: mem.leftAt ? mem.leftAt.toISOString() : null,
          isActive: mem.leftAt === null,
          assignedBy: mem.assignedBy,
        });
      }
    }

    return history;
  }

  /**
   * Get teams a specific developer belongs to.
   */
  public async getDeveloperTeams(
    developerId: string,
    currentUser: AuthenticatedUser,
  ): Promise<TeamResponse[]> {
    // Developers can view their own teams. Admins can view any developer's teams.
    if (currentUser.role === Roles.DEVELOPER && currentUser.id !== developerId) {
      throw new AppError(403, 'Developers can only view their own team memberships');
    } else if (currentUser.role === Roles.MENTOR) {
      if (!currentUser.assignments.assignedDeveloperIds.has(developerId)) {
        throw new AppError(403, 'Mentors can only view teams of assigned developers');
      }
    }

    const memberships = await this.teamRepository.findMembershipsByUser(developerId, true);
    const teams: TeamResponse[] = [];

    for (const mem of memberships) {
      const team = await this.teamRepository.findById(mem.teamId);
      if (team) {
        const activeMemberCount = await this.teamRepository.countActiveMembers(team.id);
        const activeMentorCount = await this.teamRepository.countActiveMentors(team.id);
        teams.push(toTeamResponse(team, { activeMemberCount, activeMentorCount }));
      }
    }

    return teams;
  }
}
