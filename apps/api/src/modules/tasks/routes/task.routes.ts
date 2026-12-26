import { Router } from 'express';
import type { Request, Response, NextFunction } from 'express';
import { postgresTaskRepository } from '../repositories/postgres-task.repository.js';
import { prisma } from '../../../infrastructure/database/prisma.service.js';
import { requireAuth, requireRoles } from '../../../common/auth/authorize.middleware.js';
import { Roles } from '../../../common/auth/roles.js';
import {
  assertProjectAccess,
  getAccessibleProjectIds,
} from '../../../common/auth/team-access.service.js';
import { z } from 'zod';

const createTaskSchema = z.object({
  projectId: z.string().uuid(),
  phaseId: z.string().uuid(),
  title: z.string().min(2).max(200),
  description: z.string().optional(),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']).optional(),
  dueAt: z.string().datetime().optional(),
});

const assignTaskSchema = z.object({
  developerUserId: z.string().uuid(),
});

const updateTaskStatusSchema = z.object({
  status: z.enum(['PENDING', 'IN_PROGRESS', 'SUBMITTED', 'REJECTED', 'VERIFIED', 'CANCELLED']),
});

export function createTaskRouter(): Router {
  const router = Router();
  router.use(requireAuth());

  // List Tasks (Admin: all, Mentor/Developer: ONLY their assigned team's project tasks)
  router.get('/', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const projectId = req.query.projectId as string | undefined;
      const page = parseInt(req.query.page as string, 10) || 1;
      const limit = parseInt(req.query.limit as string, 10) || 30;

      if (projectId) {
        await assertProjectAccess(req.user!, projectId);
        const result = await postgresTaskRepository.listByProject(projectId, page, limit);
        return res.status(200).json({ success: true, data: result });
      }

      const allowedProjectIds = await getAccessibleProjectIds(req.user!);
      const where =
        allowedProjectIds === null
          ? {}
          : { project_id: { in: allowedProjectIds } };

      const skip = (page - 1) * limit;
      const [total, items] = await Promise.all([
        prisma.tasks.count({ where }),
        prisma.tasks.findMany({
          where,
          skip,
          take: limit,
          orderBy: { created_at: 'desc' },
          include: {
            projects: { select: { id: true, name: true, slug: true } },
            project_phases: { select: { id: true, phase_key: true, name: true } },
            task_assignments: {
              where: { ended_at: null },
              include: {
                users_task_assignments_developer_user_idTousers: {
                  select: { id: true, full_name: true, email: true },
                },
              },
            },
          },
        }),
      ]);

      return res.status(200).json({
        success: true,
        data: {
          data: items,
          meta: { total, page, limit, totalPages: Math.ceil(total / limit) || 1 },
        },
      });
    } catch (err) {
      return next(err);
    }
  });

  // Get Task Details (strictly assigned team + its mentor + admin only)
  router.get('/:id', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const task = await postgresTaskRepository.findById(req.params.id as string);
      if (!task) return res.status(404).json({ success: false, error: { message: 'Task not found' } });
      await assertProjectAccess(req.user!, task.project_id);
      return res.status(200).json({ success: true, data: task });
    } catch (err) {
      return next(err);
    }
  });

  // Create Task (ADMIN or that project's assigned MENTOR only)
  router.post('/', requireRoles(Roles.ADMIN, Roles.MENTOR), async (req: Request, res: Response, next: NextFunction) => {
    try {
      const parsed = createTaskSchema.parse(req.body);
      await assertProjectAccess(req.user!, parsed.projectId);
      const task = await postgresTaskRepository.create({
        projectId: parsed.projectId,
        phaseId: parsed.phaseId,
        title: parsed.title,
        description: parsed.description,
        priority: parsed.priority,
        dueAt: parsed.dueAt ? new Date(parsed.dueAt) : undefined,
        createdBy: req.user!.id,
      });
      return res.status(201).json({ success: true, data: task });
    } catch (err) {
      return next(err);
    }
  });

  // Assign Task to Developer (ADMIN or that project's assigned MENTOR only)
  router.post('/:id/assign', requireRoles(Roles.ADMIN, Roles.MENTOR), async (req: Request, res: Response, next: NextFunction) => {
    try {
      const parsed = assignTaskSchema.parse(req.body);
      const existing = await postgresTaskRepository.findById(req.params.id as string);
      if (!existing) return res.status(404).json({ success: false, error: { message: 'Task not found' } });
      await assertProjectAccess(req.user!, existing.project_id);
      const assignment = await postgresTaskRepository.assign({
        taskId: req.params.id as string,
        developerUserId: parsed.developerUserId,
        assignedBy: req.user!.id,
      });
      return res.status(201).json({ success: true, data: assignment });
    } catch (err) {
      return next(err);
    }
  });

  // Update Task Status (strictly assigned team + its mentor + admin only)
  router.patch('/:id/status', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const parsed = updateTaskStatusSchema.parse(req.body);
      const existing = await postgresTaskRepository.findById(req.params.id as string);
      if (!existing) return res.status(404).json({ success: false, error: { message: 'Task not found' } });
      await assertProjectAccess(req.user!, existing.project_id);
      const updated = await postgresTaskRepository.updateStatus(req.params.id as string, parsed.status);
      return res.status(200).json({ success: true, data: updated });
    } catch (err) {
      return next(err);
    }
  });

  return router;
}

export const defaultTaskRouter = createTaskRouter();
export const defaultProjectMilestonesRouter = Router();
