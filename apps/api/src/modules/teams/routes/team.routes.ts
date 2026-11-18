import { Router } from 'express';
import { TeamController } from '../controllers/team.controller.js';
import { requirePermission } from '../../../common/auth/authorize.middleware.js';
import { Permissions } from '../../../common/auth/permissions.js';

export function createTeamRouter(teamController: TeamController): Router {
  const router = Router();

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

