import { Router } from 'express';
import type { Request, Response, NextFunction } from 'express';
import { postgresProjectRepository } from '../repositories/postgres-project.repository.js';
import { postgresProjectDocumentRepository } from '../repositories/postgres-project-document.repository.js';
import { requireAuth, requireRoles } from '../../../common/auth/authorize.middleware.js';
import { Roles } from '../../../common/auth/roles.js';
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

export function createProjectRouter(): Router {
  const router = Router();
  router.use(requireAuth());

  // List projects
  router.get('/', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const page = parseInt(req.query.page as string, 10) || 1;
      const limit = parseInt(req.query.limit as string, 10) || 20;
      const result = await postgresProjectRepository.list(page, limit);
      return res.status(200).json({ success: true, data: result });
    } catch (err) {
      return next(err);
    }
  });

  // Get project by ID with SDLC phases and milestones
  router.get('/:id', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const project = await postgresProjectRepository.findById(req.params.id as string);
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

  // Upload Project Document (PRD, BRD, SRS, ERD, etc.)
  router.post('/:id/documents', requireRoles(Roles.ADMIN, Roles.MENTOR), async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { category, title, filename, contentBase64, contentType } = req.body;
      if (!category || !title || !filename || !contentBase64) {
        return res.status(400).json({ success: false, error: { message: 'Missing required document fields' } });
      }
      const buffer = Buffer.from(contentBase64, 'base64');
      const doc = await postgresProjectDocumentRepository.uploadAndRecordDocument({
        projectId: req.params.id as string,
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
  });

  // List Project Documents
  router.get('/:id/documents', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const docs = await postgresProjectDocumentRepository.findByProject(req.params.id as string);
      return res.status(200).json({ success: true, data: docs });
    } catch (err) {
      return next(err);
    }
  });

  return router;
}

export const defaultProjectRouter = createProjectRouter();
