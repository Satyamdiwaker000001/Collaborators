import { prisma } from '../../../infrastructure/database/prisma.service.js';
import type { ITeamRepository } from './team-repository.interface.js';
import type { Team, TeamMembership, MentorAssignment } from '../domain/team.types.js';
import type { ListTeamsQueryDto } from '../dto/team.schemas.js';
import type { PaginatedResult } from '../../users/repositories/user-repository.interface.js';

export class PostgresTeamRepository implements ITeamRepository {
  private mapPrismaTeamToDomain(t: any): Team {
    return {
      id: t.id,
      name: t.name,
      code: t.slug,
      description: t.description || null,
      status: t.status === 'ARCHIVED' ? 'ARCHIVED' : t.status === 'PAUSED' ? 'INACTIVE' : 'ACTIVE',
      createdBy: t.created_by,
      createdAt: t.created_at,
      updatedAt: t.updated_at,
      deletedAt: t.archived_at || null,
    };
  }

  private mapPrismaMembershipToDomain(m: any): TeamMembership {
    return {
      id: m.id,
      teamId: m.team_id,
      userId: m.user_id,
      joinedAt: m.joined_at,
      leftAt: m.left_at,
      assignedBy: m.added_by,
      createdAt: m.created_at,
    };
  }

  private mapPrismaMentorAssignmentToDomain(ma: any): MentorAssignment {
    return {
      id: ma.id,
      teamId: ma.team_id,
      mentorId: ma.mentor_user_id,
      assignedBy: ma.assigned_by,
      assignedAt: ma.assigned_at,
      endedAt: ma.ended_at,
      isActive: ma.ended_at === null,
    };
  }

  async findById(id: string): Promise<Team | null> {
    const t = await prisma.teams.findUnique({ where: { id } });
    return t ? this.mapPrismaTeamToDomain(t) : null;
  }

  async findByCode(code: string): Promise<Team | null> {
    const t = await prisma.teams.findUnique({ where: { slug: code.toLowerCase().trim() } });
    return t ? this.mapPrismaTeamToDomain(t) : null;
  }

  async findMany(query: ListTeamsQueryDto, scopedTeamIds?: ReadonlySet<string>): Promise<PaginatedResult<Team>> {
    const page = query.page || 1;
    const limit = query.limit || 20;
    const skip = (page - 1) * limit;

    const where: any = {};
    if (scopedTeamIds) {
      where.id = { in: Array.from(scopedTeamIds) };
    }
    if (query.status) {
      where.status = query.status === 'ARCHIVED' ? 'ARCHIVED' : query.status === 'INACTIVE' ? 'PAUSED' : 'ACTIVE';
    }
    if (query.search) {
      where.OR = [
        { name: { contains: query.search, mode: 'insensitive' } },
        { slug: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    const [total, items] = await Promise.all([
      prisma.teams.count({ where }),
      prisma.teams.findMany({
        where,
        skip,
        take: limit,
        orderBy: { created_at: query.sortOrder || 'desc' },
      }),
    ]);

    return {
      data: items.map((i) => this.mapPrismaTeamToDomain(i)),
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit) || 1,
      },
    };
  }

  async create(team: Omit<Team, 'createdAt' | 'updatedAt' | 'deletedAt'>): Promise<Team> {
    const created = await prisma.teams.create({
      data: {
        id: team.id,
        name: team.name,
        slug: (team.code || team.name.toLowerCase().replace(/[^a-z0-9]/g, '-')).toLowerCase(),
        description: team.description || null,
        status: team.status === 'ARCHIVED' ? 'ARCHIVED' : team.status === 'INACTIVE' ? 'PAUSED' : 'ACTIVE',
        created_by: team.createdBy,
      },
    });
    return this.mapPrismaTeamToDomain(created);
  }

  async update(id: string, updates: Partial<Omit<Team, 'id' | 'createdAt' | 'updatedAt'>>): Promise<Team | null> {
    const data: any = {};
    if (updates.name) data.name = updates.name;
    if (updates.code) data.slug = updates.code.toLowerCase();
    if (updates.description !== undefined) data.description = updates.description;
    if (updates.status) {
      data.status = updates.status === 'ARCHIVED' ? 'ARCHIVED' : updates.status === 'INACTIVE' ? 'PAUSED' : 'ACTIVE';
    }

    const updated = await prisma.teams.update({ where: { id }, data });
    return this.mapPrismaTeamToDomain(updated);
  }

  async softDelete(id: string): Promise<boolean> {
    await prisma.teams.update({
      where: { id },
      data: { status: 'ARCHIVED', archived_at: new Date() },
    });
    return true;
  }

  async findActiveMembership(teamId: string, userId: string): Promise<TeamMembership | null> {
    const m = await prisma.team_members.findFirst({
      where: { team_id: teamId, user_id: userId, left_at: null },
    });
    return m ? this.mapPrismaMembershipToDomain(m) : null;
  }

  async findMembershipsByTeam(teamId: string, activeOnly = true): Promise<TeamMembership[]> {
    const where: any = { team_id: teamId };
    if (activeOnly) where.left_at = null;
    const list = await prisma.team_members.findMany({ where, orderBy: { joined_at: 'desc' } });
    return list.map((m) => this.mapPrismaMembershipToDomain(m));
  }

  async findMembershipsByUser(userId: string, activeOnly = true): Promise<TeamMembership[]> {
    const where: any = { user_id: userId };
    if (activeOnly) where.left_at = null;
    const list = await prisma.team_members.findMany({ where, orderBy: { joined_at: 'desc' } });
    return list.map((m) => this.mapPrismaMembershipToDomain(m));
  }

  async createMembership(membership: Omit<TeamMembership, 'createdAt'>): Promise<TeamMembership> {
    const created = await prisma.team_members.create({
      data: {
        id: membership.id,
        team_id: membership.teamId,
        user_id: membership.userId,
        added_by: membership.assignedBy,
        joined_at: membership.joinedAt,
        left_at: membership.leftAt,
      },
    });
    return this.mapPrismaMembershipToDomain(created);
  }

  async endMembership(teamId: string, userId: string): Promise<TeamMembership | null> {
    const active = await prisma.team_members.findFirst({
      where: { team_id: teamId, user_id: userId, left_at: null },
    });
    if (!active) return null;

    const updated = await prisma.team_members.update({
      where: { id: active.id },
      data: { left_at: new Date() },
    });
    return this.mapPrismaMembershipToDomain(updated);
  }

  async findActiveMentorAssignment(teamId: string, mentorId: string): Promise<MentorAssignment | null> {
    const ma = await prisma.mentor_assignments.findFirst({
      where: { team_id: teamId, mentor_user_id: mentorId, ended_at: null },
    });
    return ma ? this.mapPrismaMentorAssignmentToDomain(ma) : null;
  }

  async findMentorAssignmentsByTeam(teamId: string, activeOnly = true): Promise<MentorAssignment[]> {
    const where: any = { team_id: teamId };
    if (activeOnly) where.ended_at = null;
    const list = await prisma.mentor_assignments.findMany({ where, orderBy: { assigned_at: 'desc' } });
    return list.map((ma) => this.mapPrismaMentorAssignmentToDomain(ma));
  }

  async findMentorAssignmentsByMentor(mentorId: string, activeOnly = true): Promise<MentorAssignment[]> {
    const where: any = { mentor_user_id: mentorId };
    if (activeOnly) where.ended_at = null;
    const list = await prisma.mentor_assignments.findMany({ where, orderBy: { assigned_at: 'desc' } });
    return list.map((ma) => this.mapPrismaMentorAssignmentToDomain(ma));
  }

  async createMentorAssignment(assignment: Omit<MentorAssignment, 'id'>): Promise<MentorAssignment> {
    const created = await prisma.mentor_assignments.create({
      data: {
        team_id: assignment.teamId,
        mentor_user_id: assignment.mentorId,
        assigned_by: assignment.assignedBy,
        assigned_at: assignment.assignedAt,
        ended_at: assignment.endedAt,
      },
    });
    return this.mapPrismaMentorAssignmentToDomain(created);
  }

  async endMentorAssignment(teamId: string, mentorId: string): Promise<MentorAssignment | null> {
    const active = await prisma.mentor_assignments.findFirst({
      where: { team_id: teamId, mentor_user_id: mentorId, ended_at: null },
    });
    if (!active) return null;

    const updated = await prisma.mentor_assignments.update({
      where: { id: active.id },
      data: { ended_at: new Date() },
    });
    return this.mapPrismaMentorAssignmentToDomain(updated);
  }

  async count(): Promise<number> {
    return prisma.teams.count();
  }

  async countActiveMembers(teamId: string): Promise<number> {
    return prisma.team_members.count({ where: { team_id: teamId, left_at: null } });
  }

  async countActiveMentors(teamId: string): Promise<number> {
    return prisma.mentor_assignments.count({ where: { team_id: teamId, ended_at: null } });
  }
}

export const postgresTeamRepository = new PostgresTeamRepository();
