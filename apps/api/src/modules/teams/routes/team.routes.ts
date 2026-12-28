import { Router } from 'express';
import { z } from 'zod';
import { TeamController } from '../controllers/team.controller.js';
import { requirePermission, requireRoles } from '../../../common/auth/authorize.middleware.js';
import { Permissions } from '../../../common/auth/permissions.js';
import { Roles } from '../../../common/auth/roles.js';
import { assertTeamAccess } from '../../../common/auth/team-access.service.js';
import { prisma } from '../../../infrastructure/database/prisma.service.js';
import { postgresProjectRepository } from '../../projects/repositories/postgres-project.repository.js';

const assignProjectToTeamSchema = z.object({
  projectId: z.string().uuid(),
});

const assignLeaderSchema = z.object({
  userId: z.string().uuid(),
});

export function createTeamRouter(teamController: TeamController): Router {
  const router = Router();

  /**
   * GET /api/v1/teams/unassigned
   * List teams that do not currently have an active project assigned (Admin only).
   */
  router.get('/unassigned', requireRoles(Roles.ADMIN), async (_req, res, next) => {
    try {
      const items = await postgresProjectRepository.listUnassignedTeams();
      return res.status(200).json({ success: true, data: items });
    } catch (err) {
      return next(err);
    }
  });

  /**
   * GET /api/v1/teams/my
   * Get teams the current authenticated developer belongs to.
   */
  router.get(
    '/my',
    requirePermission({
      permission: Permissions.TEAMS_VIEW_ASSIGNED,
    }),
    teamController.getMyTeams,
  );

  /**
   * GET /api/v1/teams
   * List accessible teams (Admin: all, Mentor/Developer: assigned only).
   */
  router.get(
    '/',
    requirePermission({
      permission: Permissions.TEAMS_VIEW_ASSIGNED,
    }),
    teamController.listTeams,
  );

  /**
   * POST /api/v1/teams
   * Create team (Admin only).
   */
  router.post(
    '/',
    requirePermission({
      permission: Permissions.TEAMS_CREATE,
    }),
    teamController.createTeam,
  );

  /**
   * GET /api/v1/teams/:teamId
   * Get team details with active rosters.
   */
  router.get(
    '/:teamId',
    requirePermission({
      permission: Permissions.TEAMS_VIEW_ASSIGNED,
      resource: (req) => {
        const teamId = Array.isArray(req.params.teamId) ? req.params.teamId[0] : req.params.teamId;
        return { teamId };
      },
    }),
    teamController.getTeamById,
  );

  /**
   * PATCH /api/v1/teams/:teamId
   * Update team metadata (Admin only).
   */
  router.patch(
    '/:teamId',
    requirePermission({
      permission: Permissions.TEAMS_UPDATE,
      resource: (req) => {
        const teamId = Array.isArray(req.params.teamId) ? req.params.teamId[0] : req.params.teamId;
        return { teamId };
      },
    }),
    teamController.updateTeam,
  );

  /**
   * POST /api/v1/teams/:teamId/archive
   * Archive team (Admin only).
   */
  router.post(
    '/:teamId/archive',
    requirePermission({
      permission: Permissions.TEAMS_ARCHIVE,
      resource: (req) => {
        const teamId = Array.isArray(req.params.teamId) ? req.params.teamId[0] : req.params.teamId;
        return { teamId };
      },
    }),
    teamController.archiveTeam,
  );

  /**
   * DELETE /api/v1/teams/:teamId
   * Soft-delete team (Admin only).
   */
  router.delete(
    '/:teamId',
    requirePermission({
      permission: Permissions.TEAMS_DELETE,
      resource: (req) => {
        const teamId = Array.isArray(req.params.teamId) ? req.params.teamId[0] : req.params.teamId;
        return { teamId };
      },
    }),
    teamController.deleteTeam,
  );

  /**
   * POST /api/v1/teams/:teamId/mentors
   * Assign a mentor to the team (Admin only).
   */
  router.post(
    '/:teamId/mentors',
    requirePermission({
      permission: Permissions.TEAMS_MENTOR_ASSIGN,
      resource: (req) => {
        const teamId = Array.isArray(req.params.teamId) ? req.params.teamId[0] : req.params.teamId;
        return { teamId };
      },
    }),
    teamController.assignMentor,
  );

  /**
   * DELETE /api/v1/teams/:teamId/mentors/:mentorId
   * Remove a mentor from the team (Admin only).
   */
  router.delete(
    '/:teamId/mentors/:mentorId',
    requirePermission({
      permission: Permissions.TEAMS_MENTOR_ASSIGN,
      resource: (req) => {
        const teamId = Array.isArray(req.params.teamId) ? req.params.teamId[0] : req.params.teamId;
        return { teamId };
      },
    }),
    teamController.removeMentor,
  );

  /**
   * POST /api/v1/teams/:teamId/members
   * Add a developer to the team (Admin only).
   */
  router.post(
    '/:teamId/members',
    requirePermission({
      permission: Permissions.TEAMS_MEMBERS_ADD,
      resource: (req) => {
        const teamId = Array.isArray(req.params.teamId) ? req.params.teamId[0] : req.params.teamId;
        return { teamId };
      },
    }),
    teamController.addMember,
  );

  /**
   * DELETE /api/v1/teams/:teamId/members/:userId
   * Remove a developer from the team (Admin only).
   */
  router.delete(
    '/:teamId/members/:userId',
    requirePermission({
      permission: Permissions.TEAMS_MEMBERS_REMOVE,
      resource: (req) => {
        const teamId = Array.isArray(req.params.teamId) ? req.params.teamId[0] : req.params.teamId;
        return { teamId };
      },
    }),
    teamController.removeMember,
  );

  /**
   * POST /api/v1/teams/:teamId/project
   * Assign an unassigned project to an unassigned team (Admin only, strict 1-to-1).
   */
  router.post('/:teamId/project', requireRoles(Roles.ADMIN), async (req, res, next) => {
    try {
      const teamId = Array.isArray(req.params.teamId) ? req.params.teamId[0] : req.params.teamId;
      if (!teamId) {
        return res.status(400).json({ success: false, error: { message: 'Team ID is required' } });
      }
      const parsed = assignProjectToTeamSchema.parse(req.body);
      const assignment = await postgresProjectRepository.assignTeam({
        projectId: parsed.projectId,
        teamId,
        assignedBy: req.user!.id,
      });
      return res.status(201).json({ success: true, data: assignment });
    } catch (err) {
      return next(err);
    }
  });

  /**
   * POST /api/v1/teams/:teamId/leader
   * Assign or change team leader (assigned Mentor only).
   */
  router.post('/:teamId/leader', requireRoles(Roles.MENTOR), async (req, res, next) => {
    try {
      const teamId = Array.isArray(req.params.teamId) ? req.params.teamId[0] : req.params.teamId;
      if (!teamId) {
        return res.status(400).json({ success: false, error: { message: 'Team ID is required' } });
      }
      await assertTeamAccess(req.user!, teamId);
      const parsed = assignLeaderSchema.parse(req.body);

      const member = await prisma.team_members.findFirst({
        where: { team_id: teamId, user_id: parsed.userId, left_at: null },
      });
      if (!member) {
        return res.status(400).json({
          success: false,
          error: { message: 'Selected user is not an active member of this team' },
        });
      }

      await prisma.team_leader_assignments.updateMany({
        where: { team_id: teamId, revoked_at: null },
        data: { revoked_at: new Date(), revoked_by: req.user!.id, revocation_reason: 'Leader changed' },
      });

      const created = await prisma.team_leader_assignments.create({
        data: {
          team_id: teamId,
          team_member_id: member.id,
          assigned_by: req.user!.id,
        },
      });

      return res.status(201).json({ success: true, data: created });
    } catch (err) {
      return next(err);
    }
  });

  /**
   * GET /api/v1/teams/:teamId/history
   * Get team membership history (Admin, assigned Mentor/Developer).
   */
  router.get(
    '/:teamId/history',
    requirePermission({
      permission: Permissions.TEAMS_MEMBERSHIP_HISTORY_VIEW,
      resource: (req) => {
        const teamId = Array.isArray(req.params.teamId) ? req.params.teamId[0] : req.params.teamId;
        return { teamId };
      },
    }),
    teamController.getMembershipHistory,
  );

  return router;
}

