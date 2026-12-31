import type { Request, Response, NextFunction } from 'express';
import { AppError } from '../../utils/app-error.js';
import { defaultSupabaseAuthService, SupabaseAuthService } from './supabase-auth.service.js';
import { defaultAuthSessionService, AuthSessionService } from './auth-session.service.js';
import type { IUserRepository } from '../../modules/users/repositories/user-repository.interface.js';
import { defaultUserRepository } from '../../modules/users/index.js';
import { createAuthenticatedUser } from './principal.js';
import { Roles } from './roles.js';

export function createAuthMiddleware(
  authService: SupabaseAuthService = defaultSupabaseAuthService,
  userRepository: IUserRepository = defaultUserRepository,
  sessionService: AuthSessionService = defaultAuthSessionService,
) {
  return async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
    // If request already has an authenticated principal (e.g. from test harness), proceed
    if (req.user) {
      return next();
    }

    // Extract token from Bearer Authorization header OR HttpOnly cookie
    let token: string | null = null;
    const authHeader = req.headers.authorization;
    if (authHeader) {
      const [scheme, credentials] = authHeader.split(' ');
      if (scheme === 'Bearer' && credentials) {
        token = credentials;
      }
    }

    if (!token && req.headers.cookie) {
      const cookies = Object.fromEntries(
        req.headers.cookie
          .split(';')
          .map((c) => c.trim().split('='))
          .filter(([k, v]) => k && v),
      );
      if (cookies['auth_token']) {
        token = decodeURIComponent(cookies['auth_token']);
      }
    }

    if (!token) {
      // Unauthenticated request; routes with requireRoles or requirePermission will handle authorization checks
      return next();
    }

    // 1. Try resolving via internal AuthSessionService (Redis-backed when configured)
    const sessionResult = await sessionService.verifySessionAsync(token);
    if (sessionResult.valid && sessionResult.payload) {
      const user = await userRepository.findById(sessionResult.payload.userId);
      if (!user || user.accountStatus !== 'ACTIVE') {
        return next(new AppError(401, 'User account is inactive or not found'));
      }
      req.user = createAuthenticatedUser({
        id: user.id,
        email: user.email,
        role: user.role,
        isActive: true,
      });
      req.sessionId = sessionResult.payload.sessionId;
      req.sessionExpiresAt = sessionResult.payload.expiresAt;
      return next();
    }

    // 2. Try resolving via Supabase Auth JWT
    try {
      const tokenResult = authService.verifyAccessToken(token);
      let user = await userRepository.findBySupabaseAuthId(tokenResult.userId);
      if (!user) {
        user = await userRepository.findById(tokenResult.userId);
      }
      if (!user && tokenResult.email) {
        user = await userRepository.findByEmail(tokenResult.email);
      }

      const principal = authService.constructPrincipal(tokenResult, user);
      req.user = principal;

      return next();
    } catch {
      // If token is invalid or expired, continue as anonymous request
      // Protected routes will enforce authentication via requireAuth or requireRoles guards
      return next();
    }
  };
}

export const defaultAuthMiddleware = createAuthMiddleware();
