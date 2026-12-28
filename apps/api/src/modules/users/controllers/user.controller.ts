import type { Request, Response, NextFunction } from 'express';
import type { UserService } from '../services/user.service.js';
import {
  CreateUserSchema,
  UpdateProfileSchema,
  AdminUpdateUserSchema,
  UpdateAccountStatusSchema,
  AdminResetPasswordSchema,
  ListUsersQuerySchema,
} from '../dto/user.schemas.js';
import { AppError } from '../../../utils/app-error.js';
import { Roles } from '../../../common/auth/roles.js';
import { parseMembersFromUploadedFile } from '../utils/member-file-parser.js';

export class UserController {
  constructor(private readonly userService: UserService) {}

  /**
   * GET /api/v1/users
   * List users with search, filters, pagination.
   */
  public listUsers = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const parsedQuery = ListUsersQuerySchema.safeParse(req.query);
      if (!parsedQuery.success) {
        throw new AppError(400, `Invalid query parameters: ${parsedQuery.error.message}`);
      }

      const result = await this.userService.listUsers(parsedQuery.data);

      res.status(200).json({
        success: true,
        data: result.data,
        meta: result.meta,
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * POST /api/v1/users
   * Admin creates/invites user.
   */
  public createUser = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const parsed = CreateUserSchema.safeParse(req.body);
      if (!parsed.success) {
        throw new AppError(400, `Validation failed: ${parsed.error.message}`);
      }

      const user = await this.userService.createUser(parsed.data);

      res.status(201).json({
        success: true,
        data: user,
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * POST /api/v1/users/bulk
   * Admin bulk-creates/invites multiple members (Developer / Mentor).
   */
  public bulkCreateUsers = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      let members: unknown[] = Array.isArray(req.body?.members) ? req.body.members : [];

      if (members.length === 0 && typeof req.body?.fileBase64 === 'string' && typeof req.body?.fileName === 'string') {
        members = await parseMembersFromUploadedFile(req.body.fileName, req.body.fileBase64);
      }

      if (members.length === 0) {
        throw new AppError(400, 'Either members array or a valid uploaded file (CSV, XLSX, PDF, DOCX, TXT, JSON) is required');
      }

      const created: any[] = [];
      const skipped: Array<{ email: string; reason: string }> = [];

      for (const item of members) {
        const parsed = CreateUserSchema.safeParse(item);
        if (!parsed.success) {
          const email = typeof (item as any)?.email === 'string' ? (item as any).email : 'unknown';
          skipped.push({ email, reason: parsed.error.issues[0]?.message || 'Validation failed' });
          continue;
        }
        try {
          const user = await this.userService.createUser(parsed.data);
          created.push(user);
        } catch (err: any) {
          skipped.push({
            email: parsed.data.email,
            reason: err?.message || 'Could not create user',
          });
        }
      }

      res.status(201).json({
        success: true,
        data: {
          totalRequested: members.length,
          createdCount: created.length,
          skippedCount: skipped.length,
          created,
          skipped,
        },
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * GET /api/v1/users/me
   * Get current authenticated user's profile.
   */
  public getMe = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.user) {
        throw new AppError(401, 'Authentication required');
      }

      const user = await this.userService.getUserById(req.user.id);

      res.status(200).json({
        success: true,
        data: user,
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * PATCH /api/v1/users/me
   * Update own profile.
   */
  public updateMe = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.user) {
        throw new AppError(401, 'Authentication required');
      }

      const parsed = UpdateProfileSchema.safeParse(req.body);
      if (!parsed.success) {
        throw new AppError(400, `Validation failed: ${parsed.error.message}`);
      }

      const updated = await this.userService.updateUser(req.user.id, parsed.data, req.user);

      res.status(200).json({
        success: true,
        data: updated,
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * GET /api/v1/users/:userId
   * Get user details.
   */
  public getUserById = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = Array.isArray(req.params.userId) ? req.params.userId[0] : req.params.userId;
      if (!userId) {
        throw new AppError(400, 'User ID is required');
      }

      const user = await this.userService.getUserById(userId);

      res.status(200).json({
        success: true,
        data: user,
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * PATCH /api/v1/users/:userId
   * Update user details (Self or Admin).
   */
  public updateUser = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.user) {
        throw new AppError(401, 'Authentication required');
      }

      const userId = Array.isArray(req.params.userId) ? req.params.userId[0] : req.params.userId;
      if (!userId) {
        throw new AppError(400, 'User ID is required');
      }

      const schema = req.user.role === Roles.ADMIN ? AdminUpdateUserSchema : UpdateProfileSchema;
      const parsed = schema.safeParse(req.body);
      if (!parsed.success) {
        throw new AppError(400, `Validation failed: ${parsed.error.message}`);
      }

      const updated = await this.userService.updateUser(userId, parsed.data, req.user);

      res.status(200).json({
        success: true,
        data: updated,
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * PATCH /api/v1/users/:userId/status
   * Activate, Suspend, or Deactivate account (Admin only).
   */
  public updateAccountStatus = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      if (!req.user) {
        throw new AppError(401, 'Authentication required');
      }

      const userId = Array.isArray(req.params.userId) ? req.params.userId[0] : req.params.userId;
      if (!userId) {
        throw new AppError(400, 'User ID is required');
      }

      const parsed = UpdateAccountStatusSchema.safeParse(req.body);
      if (!parsed.success) {
        throw new AppError(400, `Validation failed: ${parsed.error.message}`);
      }

      const updated = await this.userService.updateAccountStatus(userId, parsed.data, req.user);

      res.status(200).json({
        success: true,
        data: updated,
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * POST /api/v1/users/:userId/reset-password
   * Admin resets a user's password.
   */
  public resetPassword = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      if (!req.user) {
        throw new AppError(401, 'Authentication required');
      }

      const userId = Array.isArray(req.params.userId) ? req.params.userId[0] : req.params.userId;
      if (!userId) {
        throw new AppError(400, 'User ID is required');
      }

      const parsed = AdminResetPasswordSchema.safeParse(req.body ?? {});
      if (!parsed.success) {
        throw new AppError(400, `Validation failed: ${parsed.error.issues[0]?.message || 'Invalid password'}`);
      }

      const result = await this.userService.resetUserPassword(userId, parsed.data, req.user);

      res.status(200).json({
        success: true,
        data: result,
      });
    } catch (error) {
      next(error);
    }
  };
}
