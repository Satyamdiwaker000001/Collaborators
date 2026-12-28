import { Router } from 'express';
import type { Request, Response, NextFunction } from 'express';
import { postgresProjectRepository } from '../repositories/postgres-project.repository.js';
import { postgresProjectDocumentRepository } from '../repositories/postgres-project-document.repository.js';
import { requireAuth, requirePermission, requireRoles } from '../../../common/auth/authorize.middleware.js';
import { Permissions } from '../../../common/auth/permissions.js';
import { Roles } from '../../../common/auth/roles.js';
import { assertProjectAccess, getAccessibleProjectIds } from '../../../common/auth/team-access.service.js';
import { z } from 'zod';

const createProjectSchema = z.object({
  name: z.string().min(2).max(100),
  slug: z.string().min(2).max(100),
  description: z.string().optional(),
  githubRepositoryUrl: z.string().url().optional(),
});

const assignTeamSchema = z.object({
  teamId: z.string().uuid(),
});

const updateProjectSchema = z.object({
  name: z.string().min(2).max(100).optional(),
  description: z.string().optional().nullable(),
  githubRepositoryUrl: z.string().url().optional().nullable(),
  status: z.enum(['PLANNING', 'ACTIVE', 'ON_HOLD', 'COMPLETED', 'ARCHIVED']).optional(),
  startDate: z.string().datetime().or(z.string().regex(/^\d{4}-\d{2}-\d{2}$/)).optional().nullable(),
  targetEndDate: z.string().datetime().or(z.string().regex(/^\d{4}-\d{2}-\d{2}$/)).optional().nullable(),
});

export function createProjectRouter(): Router {
  const router = Router();
  router.use(requireAuth());

  // Common Progress Tracker — visible to ALL authenticated active users.
  // Contains ONLY high-level progress percentages and status (no docs, no task details).
  router.get('/tracker', async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const tracker = await postgresProjectRepository.getProgressTracker();
      return res.status(200).json({ success: true, data: tracker });
    } catch (err) {
      return next(err);
    }
  });

  // Shared Leaderboard derived from live tracker teams and verified tasks
  router.get('/leaderboard', async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const leaderboard = await postgresProjectRepository.getLeaderboard();
      return res.status(200).json({ success: true, data: leaderboard });
    } catch (err) {
      return next(err);
    }
  });

  // Executive Performance Diagnostics (Admin & Mentor only)
  router.get('/analytics', requireRoles(Roles.ADMIN, Roles.MENTOR), async (req: Request, res: Response, next: NextFunction) => {
    try {
      const windowParam = typeof req.query.window === 'string' ? req.query.window : 'ALL';
      const teamIdParam = typeof req.query.teamId === 'string' ? req.query.teamId : undefined;
      const analytics = await postgresProjectRepository.getAnalytics({
        window: windowParam,
        teamId: teamIdParam,
      });
      return res.status(200).json({ success: true, data: analytics });
    } catch (err) {
      return next(err);
    }
  });

  // Unassigned projects only (Admin only)
  router.get('/unassigned', requireRoles(Roles.ADMIN), async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const items = await postgresProjectRepository.listUnassignedProjects();
      return res.status(200).json({ success: true, data: items });
    } catch (err) {
      return next(err);
    }
  });

  // Current user's accessible projects
  router.get('/my', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const allowedProjectIds = await getAccessibleProjectIds(req.user!);
      const result = await postgresProjectRepository.list(1, 100, allowedProjectIds);
      return res.status(200).json({ success: true, data: result.data });
    } catch (err) {
      return next(err);
    }
  });

  // List projects (Admin: all, Mentor/Developer: only assigned team's projects)
  router.get('/', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const page = parseInt(req.query.page as string, 10) || 1;
      const limit = parseInt(req.query.limit as string, 10) || 20;
      const allowedProjectIds = await getAccessibleProjectIds(req.user!);
      const result = await postgresProjectRepository.list(page, limit, allowedProjectIds);
      return res.status(200).json({ success: true, data: result });
    } catch (err) {
      return next(err);
    }
  });

  // Get project by ID (strictly assigned team + its mentor + admin only)
  router.get('/:id', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const projectId = req.params.id as string;
      await assertProjectAccess(req.user!, projectId);
      const project = await postgresProjectRepository.findById(projectId);
      if (!project) return res.status(404).json({ success: false, error: { message: 'Project not found' } });
      return res.status(200).json({ success: true, data: project });
    } catch (err) {
      return next(err);
    }
  });

  // Create project (ADMIN only)
  router.post('/', requireRoles(Roles.ADMIN), async (req: Request, res: Response, next: NextFunction) => {
    try {
      const parsed = createProjectSchema.parse(req.body);
      const project = await postgresProjectRepository.create({
        name: parsed.name,
        slug: parsed.slug,
        description: parsed.description,
        githubRepositoryUrl: parsed.githubRepositoryUrl,
        createdBy: req.user!.id,
      });
      return res.status(201).json({ success: true, data: project });
    } catch (err) {
      return next(err);
    }
  });

  // Assign Team to Project (ADMIN only)
  router.post('/:id/teams', requireRoles(Roles.ADMIN), async (req: Request, res: Response, next: NextFunction) => {
    try {
      const parsed = assignTeamSchema.parse(req.body);
      const assignment = await postgresProjectRepository.assignTeam({
        projectId: req.params.id as string,
        teamId: parsed.teamId,
        assignedBy: req.user!.id,
      });
      return res.status(201).json({ success: true, data: assignment });
    } catch (err) {
      return next(err);
    }
  });

  // Update project (Admin or assigned Mentor)
  router.patch('/:id', requireRoles(Roles.ADMIN, Roles.MENTOR), async (req: Request, res: Response, next: NextFunction) => {
    try {
      const projectId = req.params.id as string;
      await assertProjectAccess(req.user!, projectId);
      const parsed = updateProjectSchema.parse(req.body);
      const updated = await postgresProjectRepository.update(projectId, {
        name: parsed.name,
        description: parsed.description,
        githubRepositoryUrl: parsed.githubRepositoryUrl,
        status: parsed.status,
        startDate: parsed.startDate === undefined ? undefined : parsed.startDate ? new Date(parsed.startDate) : null,
        targetEndDate:
          parsed.targetEndDate === undefined ? undefined : parsed.targetEndDate ? new Date(parsed.targetEndDate) : null,
      });
      return res.status(200).json({ success: true, data: updated });
    } catch (err) {
      return next(err);
    }
  });

  // Archive project (ADMIN only)
  router.post('/:id/archive', requireRoles(Roles.ADMIN), async (req: Request, res: Response, next: NextFunction) => {
    try {
      const archived = await postgresProjectRepository.archive(req.params.id as string);
      return res.status(200).json({ success: true, data: archived });
    } catch (err) {
      return next(err);
    }
  });

  // Delete project (ADMIN only)
  router.delete('/:id', requireRoles(Roles.ADMIN), async (req: Request, res: Response, next: NextFunction) => {
    try {
      await postgresProjectRepository.delete(req.params.id as string);
      return res.status(200).json({ success: true, data: { success: true } });
    } catch (err) {
      return next(err);
    }
  });

  // Upload Project Document (strictly assigned team's mentor or admin)
  router.post(
    '/:id/documents',
    requirePermission({ permission: Permissions.DOCUMENTS_PROJECT_UPLOAD }),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const projectId = req.params.id as string;
        await assertProjectAccess(req.user!, projectId);
        const { category, title, filename, contentBase64, contentType } = req.body;
        if (!category || !title || !filename || !contentBase64) {
          return res.status(400).json({ success: false, error: { message: 'Missing required document fields' } });
        }
        const buffer = Buffer.from(contentBase64, 'base64');
        const doc = await postgresProjectDocumentRepository.uploadAndRecordDocument({
          projectId,
          category,
          title,
          filename,
          content: buffer,
          contentType: contentType || 'application/octet-stream',
          uploadedBy: req.user!.id,
        });
        return res.status(201).json({ success: true, data: doc });
      } catch (err) {
        return next(err);
      }
    },
  );

  // List Project Documents (strictly assigned team + its mentor + admin)
  router.get(
    '/:id/documents',
    requirePermission({ permission: Permissions.DOCUMENTS_PROJECT_VIEW }),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const projectId = req.params.id as string;
        await assertProjectAccess(req.user!, projectId);
        const docs = await postgresProjectDocumentRepository.findByProject(projectId);
        return res.status(200).json({ success: true, data: docs });
      } catch (err) {
        return next(err);
      }
    },
  );

  // Download Project Document (strictly assigned team + its mentor + admin; decrypted on read)
  router.get(
    '/:id/documents/:documentId/download',
    requirePermission({ permission: Permissions.DOCUMENTS_PROJECT_VIEW }),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const projectId = req.params.id as string;
        await assertProjectAccess(req.user!, projectId);
        const result = await postgresProjectDocumentRepository.getDocumentContentForUser(
          projectId,
          req.params.documentId as string,
          req.user!,
        );
        if (!result) {
          return res.status(404).json({ success: false, error: { message: 'Document not found' } });
        }
        const { file } = result;
        const safeName = file.metadata.originalFilename.replace(/["\r\n]/g, '_');
        res.setHeader('Content-Type', file.metadata.mimeType || 'application/octet-stream');
        res.setHeader('Content-Disposition', `attachment; filename="${safeName}"`);
        res.setHeader('X-Content-Type-Options', 'nosniff');
        res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
        return res.send(file.buffer);
      } catch (err) {
        return next(err);
      }
    },
  );

  return router;
}

export const defaultProjectRouter = createProjectRouter();
