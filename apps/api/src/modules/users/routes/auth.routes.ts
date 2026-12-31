import { Router, type Request, type Response, type NextFunction } from 'express';
import { z } from 'zod';
import { defaultSupabaseAuthService } from '../../../common/auth/supabase-auth.service.js';
import { defaultAuthSessionService, AuthSessionService } from '../../../common/auth/auth-session.service.js';
import { defaultLoginLockoutService } from '../../../common/security/login-lockout.service.js';
import { PasswordService } from '../../../common/auth/password.service.js';
import { SupabaseAdminAuthAdapter } from '../../../common/auth/supabase-admin.adapter.js';
import type { IUserRepository } from '../repositories/user-repository.interface.js';
import { InMemoryUserRepository } from '../repositories/in-memory-user.repository.js';
import { Roles } from '../../../common/auth/roles.js';
import { AppError } from '../../../utils/app-error.js';
import { toUserResponse } from '../domain/user.types.js';
import { requireAuth } from '../../../common/auth/authorize.middleware.js';
import { prisma } from '../../../infrastructure/database/prisma.service.js';
import { createRateLimitMiddleware } from '../../../common/security/rate-limit.middleware.js';
import { RateLimitConfig } from '../../../infrastructure/rate-limiter/rate-limit.config.js';

const loginSchema = z.object({
  email: z.string().trim().email('Invalid email address format'),
  password: z.string().min(1, 'Password is required'),
  rememberMe: z.boolean().optional(),
});

export function createAuthRouter(
  getUserRepository: () => IUserRepository,
  sessionService: AuthSessionService = defaultAuthSessionService,
): Router {
  const router = Router();

  const loginRateLimiter = createRateLimitMiddleware(
    'auth-login',
    RateLimitConfig.authLogin.limit,
    RateLimitConfig.authLogin.windowSeconds,
  );
  const sensitiveAuthLimiter = createRateLimitMiddleware(
    'auth-sensitive',
    RateLimitConfig.adminSensitive.limit,
    RateLimitConfig.adminSensitive.windowSeconds,
  );

  /**
   * POST /api/v1/auth/login
   * Authenticates user via email and password.
   * Issues HttpOnly session cookie and returns authenticated profile and bearer token.
   */
  router.post('/login', loginRateLimiter, async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userRepository = getUserRepository();
      const parseResult = loginSchema.safeParse(req.body);
      if (!parseResult.success) {
        throw new AppError(400, 'Invalid login credentials payload');
      }

      const { email, password, rememberMe } = parseResult.data;
      const clientIp = req.ip || req.socket.remoteAddress || 'Unknown IP';

      // Redis-backed brute-force lockout check (5 failed attempts -> 15 min block)
      const lockout = await defaultLoginLockoutService.checkLockout(email, clientIp);
      if (lockout.locked) {
        res.setHeader('Retry-After', lockout.retryAfterSec);
        throw new AppError(
          429,
          `Too many failed login attempts. Please try again in ${Math.ceil(lockout.retryAfterSec / 60)} minute(s).`,
        );
      }

      const user = await userRepository.findByEmail(email);

      let isValidPassword = false;
      if (user) {
        // Optional env-configured admin bootstrap password (never hardcoded in source)
        const envAdminPassword = process.env.ADMIN_PASSWORD?.trim();
        if (
          envAdminPassword &&
          (user.email.toLowerCase() === 'admin@collaborators.org' ||
            user.email.toLowerCase() === 'admin@collaborators.com') &&
          password === envAdminPassword
        ) {
          isValidPassword = true;
        }

        // Verify password hash against Supabase auth.users using single query
        if (!isValidPassword && user.supabaseAuthId) {
          const match = await prisma.$queryRaw<Array<{ valid: boolean }>>`
            SELECT (encrypted_password = crypt(${password}, encrypted_password)) as valid
            FROM auth.users
            WHERE id = ${user.supabaseAuthId}::uuid
              AND encrypted_password IS NOT NULL
          `;
          if (match && match[0]?.valid) {
            isValidPassword = true;
          }
        }

        if (!isValidPassword && userRepository instanceof InMemoryUserRepository) {
          const storedHash = userRepository.getPasswordHash(user.email);
          if (storedHash) {
            isValidPassword = PasswordService.verifyPassword(password, storedHash);
          }
        }
      }

      if (!user || !isValidPassword) {
        const failState = await defaultLoginLockoutService.recordFailure(email, clientIp);
        if (failState.locked) {
          res.setHeader('Retry-After', failState.retryAfterSec);
          throw new AppError(
            429,
            `Too many failed login attempts. Please try again in ${Math.ceil(failState.retryAfterSec / 60)} minute(s).`,
          );
        }
        // Uniform error response to prevent user enumeration
        throw new AppError(401, 'Invalid email or password');
      }

      await defaultLoginLockoutService.clearFailures(email, clientIp);

      if (user.accountStatus !== 'ACTIVE') {
        throw new AppError(403, `Account status is ${user.accountStatus}. Access denied.`);
      }

      // TTL: 7 days if rememberMe, otherwise 24 hours
      const ttlMs = rememberMe ? 7 * 24 * 60 * 60 * 1000 : 24 * 60 * 60 * 1000;
      const userAgent = req.get('user-agent') || 'Unknown device';
      const ipAddress = req.ip || req.socket.remoteAddress || 'Unknown IP';
      const { token, payload } = await sessionService.createSessionAsync(
        { id: user.id, email: user.email, role: user.role },
        ttlMs,
        { userAgent, ipAddress, rememberMe: Boolean(rememberMe) },
      );

      // Set secure HttpOnly cookie
      const isProduction = process.env.NODE_ENV === 'production';
      res.cookie('auth_token', token, {
        httpOnly: true,
        secure: isProduction,
        sameSite: 'lax',
        maxAge: ttlMs,
        path: '/',
      });

      res.status(200).json({
        success: true,
        data: {
          token,
          user: toUserResponse(user),
          principal: {
            id: user.id,
            email: user.email,
            role: user.role,
            firstName: user.firstName,
            lastName: user.lastName,
            displayName: user.displayName,
            isActive: true,
          },
          session: {
            id: payload.sessionId,
            issuedAt: new Date(payload.issuedAt).toISOString(),
            expiresAt: new Date(payload.expiresAt).toISOString(),
          },
          expiresAt: new Date(payload.expiresAt).toISOString(),
        },
      });
    } catch (err) {
      next(err);
    }
  });

  /**
   * GET /api/v1/auth/me
   * Validates active session and returns authenticated user profile.
   */
  router.get('/me', requireAuth(), async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userRepository = getUserRepository();
      const principal = req.user!;
      const user = await userRepository.findById(principal.id);
      if (!user || user.accountStatus !== 'ACTIVE') {
        throw new AppError(401, 'User account is inactive or not found');
      }

      res.status(200).json({
        success: true,
        data: {
          user: toUserResponse(user),
          principal: {
            id: user.id,
            email: user.email,
            role: user.role,
            firstName: user.firstName,
            lastName: user.lastName,
            displayName: user.displayName,
            isActive: true,
          },
          session: req.sessionId
            ? {
                id: req.sessionId,
                expiresAt: req.sessionExpiresAt ? new Date(req.sessionExpiresAt).toISOString() : null,
              }
            : null,
        },
      });
    } catch (err) {
      next(err);
    }
  });

  /**
   * POST /api/v1/auth/logout
   * Session termination endpoint.
   * Revokes the active session token and clears the HttpOnly cookie.
   */
  router.post('/logout', async (req: Request, res: Response) => {
    // Extract token to revoke
    let tokenToRevoke: string | null = null;
    const authHeader = req.headers.authorization;
    if (authHeader) {
      const [scheme, credentials] = authHeader.split(' ');
      if (scheme === 'Bearer' && credentials) {
        tokenToRevoke = credentials;
      }
    }

    if (!tokenToRevoke && req.headers.cookie) {
      const cookies = Object.fromEntries(
        req.headers.cookie
          .split(';')
          .map((c) => c.trim().split('='))
          .filter(([k, v]) => k && v),
      );
      if (cookies['auth_token']) {
        tokenToRevoke = decodeURIComponent(cookies['auth_token']);
      }
    }

    if (tokenToRevoke) {
      await sessionService.revokeTokenAsync(tokenToRevoke);
    }

    const isProduction = process.env.NODE_ENV === 'production';
    res.clearCookie('auth_token', {
      httpOnly: true,
      secure: isProduction,
      sameSite: 'lax',
      path: '/',
    });

    res.status(200).json({
      success: true,
      message: 'Successfully logged out',
    });
  });

  /**
   * POST /api/v1/auth/refresh
   * Rotates and extends the current active session token and HttpOnly cookie.
   */
  router.post('/refresh', sensitiveAuthLimiter, requireAuth(), async (req: Request, res: Response, next: NextFunction) => {
    try {
      let currentToken: string | null = null;
      const authHeader = req.headers.authorization;
      if (authHeader) {
        const [scheme, credentials] = authHeader.split(' ');
        if (scheme === 'Bearer' && credentials) {
          currentToken = credentials;
        }
      }

      if (!currentToken && req.headers.cookie) {
        const cookies = Object.fromEntries(
          req.headers.cookie
            .split(';')
            .map((c) => c.trim().split('='))
            .filter(([k, v]) => k && v),
        );
        if (cookies['auth_token']) {
          currentToken = decodeURIComponent(cookies['auth_token']);
        }
      }

      if (!currentToken) {
        throw new AppError(401, 'No active session token to refresh');
      }

      const { token, payload, ttlMs } = await sessionService.refreshSessionAsync(currentToken, {
        userAgent: req.get('user-agent') || 'Unknown device',
        ipAddress: req.ip || req.socket.remoteAddress || 'Unknown IP',
      });

      const isProduction = process.env.NODE_ENV === 'production';
      res.cookie('auth_token', token, {
        httpOnly: true,
        secure: isProduction,
        sameSite: 'lax',
        maxAge: ttlMs,
        path: '/',
      });

      res.status(200).json({
        success: true,
        data: {
          token,
          session: {
            id: payload.sessionId,
            issuedAt: new Date(payload.issuedAt).toISOString(),
            expiresAt: new Date(payload.expiresAt).toISOString(),
          },
          expiresAt: new Date(payload.expiresAt).toISOString(),
        },
      });
    } catch (err) {
      next(err);
    }
  });

  /**
   * GET /api/v1/auth/sessions
   * Lists all active sessions for the currently authenticated user.
   */
  router.get('/sessions', requireAuth(), async (req: Request, res: Response) => {
    const userId = req.user!.id;
    const sessions = (await sessionService.listUserSessionsAsync(userId)).map((s) => ({
      sessionId: s.sessionId,
      userAgent: s.userAgent,
      ipAddress: s.ipAddress,
      rememberMe: s.rememberMe,
      issuedAt: new Date(s.issuedAt).toISOString(),
      lastActiveAt: new Date(s.lastActiveAt).toISOString(),
      expiresAt: new Date(s.expiresAt).toISOString(),
      isCurrent: s.sessionId === req.sessionId,
    }));

    res.status(200).json({
      success: true,
      data: sessions,
    });
  });

  /**
   * POST /api/v1/auth/sessions/revoke-others
   * Signs out all other active sessions for the authenticated user except the current one.
   */
  router.post('/sessions/revoke-others', sensitiveAuthLimiter, requireAuth(), async (req: Request, res: Response) => {
    const userId = req.user!.id;
    const revokedCount = await sessionService.revokeAllUserSessionsAsync(userId, req.sessionId);

    res.status(200).json({
      success: true,
      data: { revokedCount },
    });
  });

  /**
   * DELETE /api/v1/auth/sessions/:sessionId
   * Revokes a specific active session belonging to the authenticated user.
   */
  router.delete('/sessions/:sessionId', requireAuth(), async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.user!.id;
      const targetSessionId = String(req.params.sessionId || '');
      const revoked = await sessionService.revokeSessionAsync(targetSessionId, userId);

      res.status(200).json({
        success: true,
        data: { revoked, sessionId: targetSessionId },
      });
    } catch (err) {
      next(err);
    }
  });

  /**
   * POST /api/v1/auth/change-password
   * Allows any authenticated user to change their own password after verifying the current password.
   */
  const changePasswordSchema = z.object({
    currentPassword: z.string().min(1, 'Current password is required'),
    newPassword: z.string().min(8, 'New password must be at least 8 characters').max(128),
  });

  router.post('/change-password', requireAuth(), sensitiveAuthLimiter, async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userRepository = getUserRepository();
      const parsed = changePasswordSchema.safeParse(req.body);
      if (!parsed.success) {
        throw new AppError(400, parsed.error.issues[0]?.message || 'Invalid password payload');
      }

      const { currentPassword, newPassword } = parsed.data;
      if (currentPassword === newPassword) {
        throw new AppError(400, 'New password must be different from the current password');
      }

      const user = await userRepository.findById(req.user!.id);
      if (!user || !user.supabaseAuthId) {
        throw new AppError(404, 'User account not found');
      }

      let isCurrentValid = false;
      const envAdminPassword = process.env.ADMIN_PASSWORD?.trim();
      if (
        envAdminPassword &&
        (user.email.toLowerCase() === 'admin@collaborators.org' ||
          user.email.toLowerCase() === 'admin@collaborators.com') &&
        currentPassword === envAdminPassword
      ) {
        isCurrentValid = true;
      }

      if (!isCurrentValid) {
        const match = await prisma.$queryRaw<Array<{ valid: boolean }>>`
          SELECT (encrypted_password = crypt(${currentPassword}, encrypted_password)) as valid
          FROM auth.users
          WHERE id = ${user.supabaseAuthId}::uuid
            AND encrypted_password IS NOT NULL
        `;
        if (match && match[0]?.valid) {
          isCurrentValid = true;
        }
      }

      if (!isCurrentValid) {
        throw new AppError(400, 'Current password is incorrect');
      }

      const supabaseAdmin = new SupabaseAdminAuthAdapter();
      await supabaseAdmin.updateUserPassword(user.supabaseAuthId, newPassword);

      res.status(200).json({
        success: true,
        data: { changed: true },
      });
    } catch (err) {
      next(err);
    }
  });

  /**
   * GET /api/v1/auth/status
   * Reports Supabase Auth configuration status and available providers.
   */
  router.get('/status', (_req: Request, res: Response) => {
    res.status(200).json({
      success: true,
      data: {
        provider: 'supabase',
        isConfigured: defaultSupabaseAuthService.isExternalConfigured(),
        requiredEnvVars: [
          'SUPABASE_URL',
          'SUPABASE_ANON_KEY',
          'SUPABASE_SERVICE_ROLE_KEY',
          'SUPABASE_JWT_SECRET',
        ],
        supportedRoles: [Roles.ADMIN, Roles.MENTOR, Roles.DEVELOPER],
      },
    });
  });

  /**
   * POST /api/v1/auth/session
   * Exchange verified external Supabase access token.
   */
  router.post('/session', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userRepository = getUserRepository();
      const { accessToken } = req.body;
      if (!accessToken) {
        throw new AppError(400, 'accessToken is required');
      }

      const tokenResult = defaultSupabaseAuthService.verifyAccessToken(accessToken);
      let user = await userRepository.findBySupabaseAuthId(tokenResult.userId);
      if (!user) {
        user = await userRepository.findById(tokenResult.userId);
      }
      if (!user && tokenResult.email) {
        user = await userRepository.findByEmail(tokenResult.email);
      }

      const principal = defaultSupabaseAuthService.constructPrincipal(tokenResult, user);

      res.status(200).json({
        success: true,
        data: {
          user: toUserResponse(user!),
          principal: {
            id: principal.id,
            email: principal.email,
            role: principal.role,
            isActive: principal.isActive,
          },
        },
      });
    } catch (err) {
      next(err);
    }
  });

  return router;
}

let _defaultAuthRouter: Router | null = null;
export function getDefaultAuthRouter(getUserRepo: () => IUserRepository): Router {
  if (!_defaultAuthRouter) {
    _defaultAuthRouter = createAuthRouter(getUserRepo);
  }
  return _defaultAuthRouter;
}
