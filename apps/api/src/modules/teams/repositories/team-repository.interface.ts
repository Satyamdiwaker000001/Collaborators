import type { Team, TeamMembership, MentorAssignment } from '../domain/team.types.js';
import type { ListTeamsQueryDto } from '../dto/team.schemas.js';
import type { PaginatedResult } from '../../users/repositories/user-repository.interface.js';

export interface ITeamRepository {
  // Team CRUD
  findById(id: string): Promise<Team | null>;
  findByCode(code: string): Promise<Team | null>;
  findMany(
    query: ListTeamsQueryDto,
    scopedTeamIds?: ReadonlySet<string> | undefined,
  ): Promise<PaginatedResult<Team>>;
  create(team: Omit<Team, 'createdAt' | 'updatedAt' | 'deletedAt'>): Promise<Team>;
  update(id: string, updates: Partial<Omit<Team, 'id' | 'createdAt' | 'updatedAt'>>): Promise<Team | null>;
  softDelete(id: string): Promise<boolean>;

  // Memberships (Developers)
  findActiveMembership(teamId: string, userId: string): Promise<TeamMembership | null>;
  findMembershipsByTeam(teamId: string, activeOnly?: boolean | undefined): Promise<TeamMembership[]>;
  findMembershipsByUser(userId: string, activeOnly?: boolean | undefined): Promise<TeamMembership[]>;
  createMembership(membership: Omit<TeamMembership, 'createdAt'>): Promise<TeamMembership>;
  endMembership(teamId: string, userId: string): Promise<TeamMembership | null>;

  // Mentor Assignments
  findActiveMentorAssignment(teamId: string, mentorId: string): Promise<MentorAssignment | null>;
  findMentorAssignmentsByTeam(teamId: string, activeOnly?: boolean | undefined): Promise<MentorAssignment[]>;
  findMentorAssignmentsByMentor(mentorId: string, activeOnly?: boolean | undefined): Promise<MentorAssignment[]>;
  createMentorAssignment(assignment: Omit<MentorAssignment, 'id'>): Promise<MentorAssignment>;
  endMentorAssignment(teamId: string, mentorId: string): Promise<MentorAssignment | null>;

  // Counts & Statistics
  count(): Promise<number>;
  countActiveMembers(teamId: string): Promise<number>;
  countActiveMentors(teamId: string): Promise<number>;
}

