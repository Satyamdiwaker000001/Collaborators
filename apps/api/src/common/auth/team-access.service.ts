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

/** Returns active team IDs where the actor is currently the assigned Team Lead. */
export async function getLedTeamIds(actor: TeamAccessActor): Promise<string[]> {
  if (!actor || !actor.isActive) return [];

  const assignments = await prisma.team_leader_assignments.findMany({
    where: { leader_user_id: actor.id, revoked_at: null },
    select: { team_id: true },
  });
  return [...new Set(assignments.map((a) => a.team_id))];
}

/** Returns active project IDs assigned to teams currently led by the actor. */
export async function getLedProjectIds(actor: TeamAccessActor): Promise<string[]> {
  const ledTeamIds = await getLedTeamIds(actor);
  if (ledTeamIds.length === 0) return [];

  const assignments = await prisma.project_team_assignments.findMany({
    where: {
      team_id: { in: ledTeamIds },
      ended_at: null,
    },
    select: { project_id: true },
  });
  return [...new Set(assignments.map((a) => a.project_id))];
}

/** Asserts the actor is the active Team Lead for the team assigned to the given project. */
export async function assertTeamLeadForProject(
  actor: TeamAccessActor,
  projectId: string,
): Promise<string> {
  if (!actor || !actor.isActive) {
    throw new AppError(403, 'Account is inactive or suspended');
  }

  const projectAssignment = await prisma.project_team_assignments.findFirst({
    where: { project_id: projectId, ended_at: null },
    select: { team_id: true },
  });
  if (!projectAssignment) {
    throw new AppError(403, 'Only the assigned Team Lead can manage tasks for this project');
  }

  const leaderAssignment = await prisma.team_leader_assignments.findFirst({
    where: {
      team_id: projectAssignment.team_id,
      leader_user_id: actor.id,
      revoked_at: null,
    },
    select: { team_id: true },
  });
  if (!leaderAssignment) {
    throw new AppError(
      403,
      'Access forbidden: only the assigned Team Lead can create, update, delete, or assign tasks',
    );
  }

  return leaderAssignment.team_id;
}

/** Asserts targetUserId is the Team Lead themselves or an active member of the specified team. */
export async function assertUserInTeam(teamId: string, leaderUserId: string, targetUserId: string): Promise<void> {
  if (targetUserId === leaderUserId) {
    return;
  }

  const membership = await prisma.team_members.findFirst({
    where: {
      team_id: teamId,
      user_id: targetUserId,
      left_at: null,
    },
    select: { id: true },
  });

  if (!membership) {
    throw new AppError(
      403,
      'Access forbidden: tasks can only be assigned to yourself or active members of your team',
    );
  }
}
