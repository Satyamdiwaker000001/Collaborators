import type { Request, Response, NextFunction, RequestHandler } from 'express';
import { AppError } from '../../utils/app-error.js';
import type { Permission } from './permissions.js';
import type { Role } from './roles.js';
import {
  permissionService,
  type ResourceContext,
  type ResourceRule,
} from './permission.service.js';

export type ResourceContextResolver = (
  req: Request,
) => ResourceContext | Promise<ResourceContext>;

export interface AuthorizeOptions {
  permission: Permission;
  resource?: ResourceContext | ResourceContextResolver;
  rule?: ResourceRule;
}

/**
 * Express middleware requiring an authenticated user with an active account.
 * Rejects unauthenticated requests with 401.
 */
export function requireAuth(): RequestHandler {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const user = req.user;

    if (!user) {
      return next(new AppError(401, 'Authentication required'));
    }

    if (!user.isActive) {
      return next(new AppError(403, 'Account is inactive or suspended'));
    }

    return next();
  };
}

/**
 * Express middleware requiring the authenticated user to hold an allowed role.
 * Denies access with 401 if unauthenticated, or 403 if the user's role is not in the allowed list.
 */
export function requireRoles(...allowedRoles: readonly Role[]): RequestHandler {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const user = req.user;

    if (!user) {
      return next(new AppError(401, 'Authentication required'));
    }

    if (!user.isActive) {
      return next(new AppError(403, 'Account is inactive or suspended'));
    }

    if (!allowedRoles.includes(user.role)) {
      return next(
        new AppError(
          403,
          `Access forbidden: required role ${allowedRoles.join(' or ')} but user has ${user.role}`,
        ),
      );
    }

    return next();
  };
}

/**
 * Express middleware requiring a specific granular permission and optional resource-level boundary check.
 * Evaluates through PermissionService with deny-by-default behavior.
 */
export function requirePermission(options: AuthorizeOptions): RequestHandler {
  return async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
    try {
      const user = req.user;

      if (!user) {
        return next(new AppError(401, 'Authentication required'));
      }

      if (!user.isActive) {
        return next(new AppError(403, 'Account is inactive or suspended'));
      }

      let resourceContext: ResourceContext | undefined;
      if (typeof options.resource === 'function') {
        resourceContext = await options.resource(req);
      } else if (options.resource) {
        resourceContext = options.resource;
      }

      const decision = await permissionService.authorize({
        user,
        permission: options.permission,
        resource: resourceContext,
        rule: options.rule,
      });

      if (!decision.allowed) {
        return next(
          new AppError(
            403,
            decision.reason
              ? `Access forbidden: ${decision.reason}`
              : 'Access forbidden: Insufficient permissions for requested resource',
          ),
        );
      }

      return next();
    } catch (error) {
      return next(error);
    }
  };
}

