import { randomUUID } from 'node:crypto';
import type { Team, TeamMembership, MentorAssignment } from '../domain/team.types.js';
import type { ListTeamsQueryDto } from '../dto/team.schemas.js';
import type { ITeamRepository } from './team-repository.interface.js';
import type { PaginatedResult } from '../../users/repositories/user-repository.interface.js';

export class InMemoryTeamRepository implements ITeamRepository {
  private teams: Map<string, Team> = new Map();
  private memberships: Map<string, TeamMembership> = new Map();
  private mentorAssignments: Map<string, MentorAssignment> = new Map();

  constructor(
    initialTeams: Team[] = [],
    initialMemberships: TeamMembership[] = [],
    initialMentorAssignments: MentorAssignment[] = [],
  ) {
    for (const team of initialTeams) {
      this.teams.set(team.id, { ...team });
    }
    for (const mem of initialMemberships) {
      this.memberships.set(mem.id, { ...mem });
    }
    for (const mentor of initialMentorAssignments) {
      this.mentorAssignments.set(mentor.id, { ...mentor });
    }
  }

  public async findById(id: string): Promise<Team | null> {
    const team = this.teams.get(id);
    if (!team || team.deletedAt !== null) {
      return null;
    }
    return { ...team };
  }

  public async findByCode(code: string): Promise<Team | null> {
    const normalized = code.trim().toLowerCase();
    for (const team of this.teams.values()) {
      if (team.deletedAt === null && team.code && team.code.toLowerCase() === normalized) {
        return { ...team };
      }
    }
    return null;
  }

  public async findMany(
    query: ListTeamsQueryDto,
    scopedTeamIds?: ReadonlySet<string> | undefined,
  ): Promise<PaginatedResult<Team>> {
    let result = Array.from(this.teams.values()).filter((t) => t.deletedAt === null);

    // If scoped team IDs are enforced (e.g., mentor or developer non-admin view)
    if (scopedTeamIds !== undefined) {
      result = result.filter((t) => scopedTeamIds.has(t.id));
    }

    // Status filter
    if (query.status) {
      result = result.filter((t) => t.status === query.status);
    }

    // Mentor filter
    if (query.mentorId) {
      const activeMentorTeamIds = new Set(
        Array.from(this.mentorAssignments.values())
          .filter((a) => a.mentorId === query.mentorId && a.isActive)
          .map((a) => a.teamId),
      );
      result = result.filter((t) => activeMentorTeamIds.has(t.id));
    }

    // Member filter
    if (query.memberId) {
      const activeMemberTeamIds = new Set(
        Array.from(this.memberships.values())
          .filter((m) => m.userId === query.memberId && m.leftAt === null)
          .map((m) => m.teamId),
      );
      result = result.filter((t) => activeMemberTeamIds.has(t.id));
    }

    // Search filter
    if (query.search) {
      const search = query.search.toLowerCase();
      result = result.filter(
        (t) =>
          t.name.toLowerCase().includes(search) ||
          (t.code && t.code.toLowerCase().includes(search)) ||
          (t.description && t.description.toLowerCase().includes(search)),
      );
    }

    // Sorting
    const sortBy = query.sortBy;
    const sortOrder = query.sortOrder;

    result.sort((a, b) => {
      let valA: unknown = a[sortBy];
      let valB: unknown = b[sortBy];

      if (valA instanceof Date) valA = valA.getTime();
      if (valB instanceof Date) valB = valB.getTime();

      if (typeof valA === 'string' && typeof valB === 'string') {
        const cmp = valA.localeCompare(valB);
        return sortOrder === 'asc' ? cmp : -cmp;
      }

      if ((valA as number) < (valB as number)) return sortOrder === 'asc' ? -1 : 1;
      if ((valA as number) > (valB as number)) return sortOrder === 'asc' ? 1 : -1;
      return 0;
    });

    const total = result.length;
    const page = query.page;
    const limit = query.limit;
    const totalPages = Math.ceil(total / limit) || 1;

    const startIndex = (page - 1) * limit;
    const paginatedItems = result.slice(startIndex, startIndex + limit).map((t) => ({ ...t }));

    return {
      data: paginatedItems,
      meta: {
        total,
        page,
        limit,
        totalPages,
      },
    };
  }

  public async create(team: Omit<Team, 'createdAt' | 'updatedAt' | 'deletedAt'>): Promise<Team> {
    const now = new Date();
    const newTeam: Team = {
      ...team,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    };
    this.teams.set(newTeam.id, { ...newTeam });
    return { ...newTeam };
  }

  public async update(
    id: string,
    updates: Partial<Omit<Team, 'id' | 'createdAt' | 'updatedAt'>>,
  ): Promise<Team | null> {
    const existing = this.teams.get(id);
    if (!existing || existing.deletedAt !== null) {
      return null;
    }

    const updatedTeam: Team = {
      ...existing,
      ...updates,
      updatedAt: new Date(),
    };

    this.teams.set(id, { ...updatedTeam });
    return { ...updatedTeam };
  }

  public async softDelete(id: string): Promise<boolean> {
    const existing = this.teams.get(id);
    if (!existing || existing.deletedAt !== null) {
      return false;
    }

    const now = new Date();
    this.teams.set(id, {
      ...existing,
      deletedAt: now,
      status: 'INACTIVE',
      updatedAt: now,
    });
    return true;
  }

  // Memberships
  public async findActiveMembership(teamId: string, userId: string): Promise<TeamMembership | null> {
    for (const mem of this.memberships.values()) {
      if (mem.teamId === teamId && mem.userId === userId && mem.leftAt === null) {
        return { ...mem };
      }
    }
    return null;
  }

  public async findMembershipsByTeam(
    teamId: string,
    activeOnly: boolean = false,
  ): Promise<TeamMembership[]> {
    return Array.from(this.memberships.values())
      .filter((m) => m.teamId === teamId && (!activeOnly || m.leftAt === null))
      .sort((a, b) => b.joinedAt.getTime() - a.joinedAt.getTime())
      .map((m) => ({ ...m }));
  }

  public async findMembershipsByUser(
    userId: string,
    activeOnly: boolean = false,
  ): Promise<TeamMembership[]> {
    return Array.from(this.memberships.values())
      .filter((m) => m.userId === userId && (!activeOnly || m.leftAt === null))
      .sort((a, b) => b.joinedAt.getTime() - a.joinedAt.getTime())
      .map((m) => ({ ...m }));
  }

  public async createMembership(
    membership: Omit<TeamMembership, 'createdAt'>,
  ): Promise<TeamMembership> {
    const newMembership: TeamMembership = {
      ...membership,
      createdAt: new Date(),
    };
    this.memberships.set(newMembership.id, { ...newMembership });
    return { ...newMembership };
  }

  public async endMembership(teamId: string, userId: string): Promise<TeamMembership | null> {
    for (const [id, mem] of this.memberships.entries()) {
      if (mem.teamId === teamId && mem.userId === userId && mem.leftAt === null) {
        const updated: TeamMembership = {
          ...mem,
          leftAt: new Date(),
        };
        this.memberships.set(id, updated);
        return { ...updated };
      }
    }
    return null;
  }

  // Mentor Assignments
  public async findActiveMentorAssignment(
    teamId: string,
    mentorId: string,
  ): Promise<MentorAssignment | null> {
    for (const assignment of this.mentorAssignments.values()) {
      if (assignment.teamId === teamId && assignment.mentorId === mentorId && assignment.isActive) {
        return { ...assignment };
      }
    }
    return null;
  }

  public async findMentorAssignmentsByTeam(
    teamId: string,
    activeOnly: boolean = false,
  ): Promise<MentorAssignment[]> {
    return Array.from(this.mentorAssignments.values())
      .filter((a) => a.teamId === teamId && (!activeOnly || a.isActive))
      .sort((a, b) => b.assignedAt.getTime() - a.assignedAt.getTime())
      .map((a) => ({ ...a }));
  }

  public async findMentorAssignmentsByMentor(
    mentorId: string,
    activeOnly: boolean = false,
  ): Promise<MentorAssignment[]> {
    return Array.from(this.mentorAssignments.values())
      .filter((a) => a.mentorId === mentorId && (!activeOnly || a.isActive))
      .sort((a, b) => b.assignedAt.getTime() - a.assignedAt.getTime())
      .map((a) => ({ ...a }));
  }

  public async createMentorAssignment(
    assignment: Omit<MentorAssignment, 'id'>,
  ): Promise<MentorAssignment> {
    const newAssignment: MentorAssignment = {
      ...assignment,
      id: randomUUID(),
    };
    this.mentorAssignments.set(newAssignment.id, { ...newAssignment });
    return { ...newAssignment };
  }

  public async endMentorAssignment(
    teamId: string,
    mentorId: string,
  ): Promise<MentorAssignment | null> {
    for (const [id, assignment] of this.mentorAssignments.entries()) {
      if (assignment.teamId === teamId && assignment.mentorId === mentorId && assignment.isActive) {
        const updated: MentorAssignment = {
          ...assignment,
          isActive: false,
          endedAt: new Date(),
        };
        this.mentorAssignments.set(id, updated);
        return { ...updated };
      }
    }
    return null;
  }

  public async count(): Promise<number> {
    return Array.from(this.teams.values()).filter((t) => t.deletedAt === null).length;
  }

  public async countActiveMembers(teamId: string): Promise<number> {
    return Array.from(this.memberships.values()).filter(
      (m) => m.teamId === teamId && m.leftAt === null,
    ).length;
  }

  public async countActiveMentors(teamId: string): Promise<number> {
    return Array.from(this.mentorAssignments.values()).filter(
      (a) => a.teamId === teamId && a.isActive,
    ).length;
  }

  public clear(): void {
    this.teams.clear();
    this.memberships.clear();
    this.mentorAssignments.clear();
  }
}

