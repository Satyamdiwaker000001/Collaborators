import { Router } from 'express';
import { UserController } from '../controllers/user.controller.js';
import { requirePermission } from '../../../common/auth/authorize.middleware.js';
import { Permissions } from '../../../common/auth/permissions.js';

export function createUserRouter(userController: UserController): Router {
  const router = Router();

  /**
   * GET /api/v1/users/me
   * Get current authenticated user profile.
   */
  router.get(
    '/me',
    requirePermission({
      permission: Permissions.USERS_PROFILE_VIEW_OWN,
    }),
    userController.getMe,
  );

  /**
   * PATCH /api/v1/users/me
   * Update own permitted profile fields.
   */
  router.patch(
    '/me',
    requirePermission({
      permission: Permissions.USERS_PROFILE_UPDATE_OWN,
    }),
    userController.updateMe,
  );

  /**
   * GET /api/v1/users
   * List, search, filter, paginate users (Admin only).
   */
  router.get(
    '/',
    requirePermission({
      permission: Permissions.USERS_VIEW_ALL,
    }),
    userController.listUsers,
  );

  /**
   * POST /api/v1/users
   * Admin create / invite a user (Mentor, Developer, Candidate).
   */
  router.post(
    '/',
    requirePermission({
      permission: Permissions.USERS_CREATE,
    }),
    userController.createUser,
  );

  /**
   * POST /api/v1/users/bulk
   * Admin bulk-creates/invites multiple members (Developer / Mentor).
   */
  router.post(
    '/bulk',
    requirePermission({
      permission: Permissions.USERS_CREATE,
    }),
    userController.bulkCreateUsers,
  );

  /**
   * GET /api/v1/users/:userId
   * View user profile.
   * Allowed for Admin (all) or Developer/Mentor (own profile or scoped assignment).
   */
  router.get(
    '/:userId',
    requirePermission({
      permission: Permissions.USERS_PROFILE_VIEW_OWN,
      resource: (req) => {
        const userId = Array.isArray(req.params.userId) ? req.params.userId[0] : req.params.userId;
        return { targetUserId: userId };
      },
    }),
    userController.getUserById,
  );

  /**
   * PATCH /api/v1/users/:userId
   * Update user profile.
   * Allowed for self (permitted fields) or Admin (unrestricted fields).
   */
  router.patch(
    '/:userId',
    requirePermission({
      permission: Permissions.USERS_UPDATE,
      resource: (req) => {
        const userId = Array.isArray(req.params.userId) ? req.params.userId[0] : req.params.userId;
        return { targetUserId: userId };
      },
    }),
    userController.updateUser,
  );

  /**
   * PATCH /api/v1/users/:userId/status
   * Activate, Suspend, Deactivate user account (Admin only).
   */
  router.patch(
    '/:userId/status',
    requirePermission({
      permission: Permissions.USERS_SUSPEND,
    }),
    userController.updateAccountStatus,
  );

  return router;
}
