import { prisma } from '../../infrastructure/database/prisma.service.js';
import { AppError } from '../../utils/app-error.js';
import { Roles, type Role } from './roles.js';

export interface TeamAccessActor {
  id: string;
  role: Role;
  isActive: boolean;
}

/** Returns accessible team IDs for an actor, or null for unrestricted access. */
export async function getAccessibleTeamIds(actor: TeamAccessActor): Promise<string[] | null> {
  if (!actor || !actor.isActive) return [];

  if (actor.role === Roles.ADMIN) {
    return null;
  }

  if (actor.role === Roles.MENTOR) {
    const assignments = await prisma.mentor_assignments.findMany({
      where: { mentor_user_id: actor.id, ended_at: null },
      select: { team_id: true },
    });
    return [...new Set(assignments.map((a) => a.team_id))];
  }

  const memberships = await prisma.team_members.findMany({
    where: { user_id: actor.id, left_at: null },
    select: { team_id: true },
  });
  return [...new Set(memberships.map((m) => m.team_id))];
}

/** Returns accessible project IDs for an actor, or null for unrestricted access. */
export async function getAccessibleProjectIds(actor: TeamAccessActor): Promise<string[] | null> {
  const teamIds = await getAccessibleTeamIds(actor);
  if (teamIds === null) return null;
  if (teamIds.length === 0) return [];

  const assignments = await prisma.project_team_assignments.findMany({
    where: {
      team_id: { in: teamIds },
      ended_at: null,
    },
    select: { project_id: true },
  });
  return [...new Set(assignments.map((a) => a.project_id))];
}

export async function canAccessTeam(actor: TeamAccessActor, teamId: string): Promise<boolean> {
  const teamIds = await getAccessibleTeamIds(actor);
  if (teamIds === null) return true;
  return teamIds.includes(teamId);
}

export async function assertTeamAccess(actor: TeamAccessActor, teamId: string): Promise<void> {
  if (!actor || !actor.isActive) {
    throw new AppError(403, 'Account is inactive or suspended');
  }
  const allowed = await canAccessTeam(actor, teamId);
  if (!allowed) {
    throw new AppError(
      403,
      'Access forbidden: only members of this team, its assigned mentor, or an admin can access this data',
    );
  }
}

export async function canAccessProject(actor: TeamAccessActor, projectId: string): Promise<boolean> {
  const projectIds = await getAccessibleProjectIds(actor);
  if (projectIds === null) return true;
  return projectIds.includes(projectId);
}

export async function assertProjectAccess(actor: TeamAccessActor, projectId: string): Promise<void> {
  if (!actor || !actor.isActive) {
    throw new AppError(403, 'Account is inactive or suspended');
  }
  const allowed = await canAccessProject(actor, projectId);
  if (!allowed) {
    throw new AppError(
      403,
      'Access forbidden: only the assigned team, its assigned mentor, or an admin can access this project data',
    );
  }
}
