import { Router } from 'express';
import type { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { prisma } from '../../../infrastructure/database/prisma.service.js';
import { requireAuth, requireRoles } from '../../../common/auth/authorize.middleware.js';
import { Roles } from '../../../common/auth/roles.js';
import { assertProjectAccess } from '../../../common/auth/team-access.service.js';

const createMilestoneSchema = z.object({
  title: z.string().min(2).max(200),
  description: z.string().optional().nullable(),
  dueDate: z.string().datetime().or(z.string().regex(/^\d{4}-\d{2}-\d{2}$/)).optional().nullable(),
  status: z.enum(['PENDING', 'PLANNED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED']).optional(),
});

const updateMilestoneSchema = z.object({
  title: z.string().min(2).max(200).optional(),
  description: z.string().optional().nullable(),
  dueDate: z.string().datetime().or(z.string().regex(/^\d{4}-\d{2}-\d{2}$/)).optional().nullable(),
  status: z.enum(['PENDING', 'PLANNED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED']).optional(),
});

function formatMilestone(m: {
  id: string;
  project_id: string;
  title: string;
  description: string | null;
  due_date: Date | null;
  status: string;
  completed_at: Date | null;
  created_by: string;
  created_at: Date;
  updated_at: Date;
}) {
  return {
    id: m.id,
    projectId: m.project_id,
    title: m.title,
    description: m.description,
    dueDate: m.due_date,
    status: m.status,
    completedAt: m.completed_at,
    createdBy: m.created_by,
    createdAt: m.created_at,
    updatedAt: m.updated_at,
    completionPercentage: m.status === 'COMPLETED' ? 100 : m.status === 'IN_PROGRESS' ? 50 : 0,
  };
}

export function createProjectMilestonesRouter(): Router {
  const router = Router({ mergeParams: true });
  router.use(requireAuth());

  router.get('/', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const projectId = req.params.projectId as string;
      await assertProjectAccess(req.user!, projectId);

      const items = await prisma.milestones.findMany({
        where: { project_id: projectId },
        orderBy: [{ due_date: 'asc' }, { created_at: 'asc' }],
      });

      return res.status(200).json({ success: true, data: items.map(formatMilestone) });
    } catch (err) {
      return next(err);
    }
  });

  router.get('/:milestoneId', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const projectId = req.params.projectId as string;
      const milestoneId = req.params.milestoneId as string;
      await assertProjectAccess(req.user!, projectId);

      const item = await prisma.milestones.findFirst({
        where: { id: milestoneId, project_id: projectId },
      });
      if (!item) {
        return res.status(404).json({ success: false, error: { message: 'Milestone not found' } });
      }

      return res.status(200).json({ success: true, data: formatMilestone(item) });
    } catch (err) {
      return next(err);
    }
  });

  router.post(
    '/',
    requireRoles(Roles.ADMIN, Roles.MENTOR),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const projectId = req.params.projectId as string;
        await assertProjectAccess(req.user!, projectId);
        const parsed = createMilestoneSchema.parse(req.body);

        const created = await prisma.milestones.create({
          data: {
            project_id: projectId,
            title: parsed.title,
            description: parsed.description ?? null,
            due_date: parsed.dueDate ? new Date(parsed.dueDate) : null,
            status: parsed.status ?? 'PENDING',
            completed_at: parsed.status === 'COMPLETED' ? new Date() : null,
            created_by: req.user!.id,
          },
        });

        return res.status(201).json({ success: true, data: formatMilestone(created) });
      } catch (err) {
        return next(err);
      }
    },
  );

  router.patch(
    '/:milestoneId',
    requireRoles(Roles.ADMIN, Roles.MENTOR),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const projectId = req.params.projectId as string;
        const milestoneId = req.params.milestoneId as string;
        await assertProjectAccess(req.user!, projectId);

        const existing = await prisma.milestones.findFirst({
          where: { id: milestoneId, project_id: projectId },
        });
        if (!existing) {
          return res.status(404).json({ success: false, error: { message: 'Milestone not found' } });
        }

        const parsed = updateMilestoneSchema.parse(req.body);
        const nextStatus = parsed.status ?? existing.status;

        const updated = await prisma.milestones.update({
          where: { id: milestoneId },
          data: {
            ...(parsed.title !== undefined ? { title: parsed.title } : {}),
            ...(parsed.description !== undefined ? { description: parsed.description } : {}),
            ...(parsed.dueDate !== undefined
              ? { due_date: parsed.dueDate ? new Date(parsed.dueDate) : null }
              : {}),
            ...(parsed.status !== undefined ? { status: parsed.status } : {}),
            completed_at:
              nextStatus === 'COMPLETED' ? existing.completed_at ?? new Date() : null,
            updated_at: new Date(),
          },
        });

        return res.status(200).json({ success: true, data: formatMilestone(updated) });
      } catch (err) {
        return next(err);
      }
    },
  );

  router.delete(
    '/:milestoneId',
    requireRoles(Roles.ADMIN, Roles.MENTOR),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const projectId = req.params.projectId as string;
        const milestoneId = req.params.milestoneId as string;
        await assertProjectAccess(req.user!, projectId);

        const existing = await prisma.milestones.findFirst({
          where: { id: milestoneId, project_id: projectId },
        });
        if (!existing) {
          return res.status(404).json({ success: false, error: { message: 'Milestone not found' } });
        }

        await prisma.milestones.delete({ where: { id: milestoneId } });
        return res.status(200).json({ success: true, data: { success: true } });
      } catch (err) {
        return next(err);
      }
    },
  );

  return router;
}

export const defaultProjectMilestonesRouter = createProjectMilestonesRouter();
