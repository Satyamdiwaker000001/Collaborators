import { Router } from 'express';
import type { Request, Response, NextFunction } from 'express';
import { postgresTaskRepository } from '../repositories/postgres-task.repository.js';
import { prisma } from '../../../infrastructure/database/prisma.service.js';
import { requireAuth, requireRoles } from '../../../common/auth/authorize.middleware.js';
import { Roles } from '../../../common/auth/roles.js';
import {
  assertProjectAccess,
  assertTeamLeadForProject,
  assertUserInTeam,
  getAccessibleProjectIds,
  getLedProjectIds,
  getLedTeamIds,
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

const updateTaskSchema = z.object({
  title: z.string().min(2).max(200).optional(),
  description: z.string().optional().nullable(),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']).optional(),
  dueAt: z.string().datetime().or(z.string().regex(/^\d{4}-\d{2}-\d{2}$/)).optional().nullable(),
});

const submitWorkSchema = z.object({
  content: z.string().min(1).optional(),
  description: z.string().min(1).optional(),
  artifactsUrl: z.string().url().optional().nullable(),
  repositoryUrl: z.string().url().optional().nullable(),
  commitSha: z.string().max(64).optional().nullable(),
});

const reviewSubmissionSchema = z.object({
  submissionId: z.string().uuid(),
  verdict: z.enum(['APPROVED', 'CHANGES_REQUESTED', 'REJECTED']),
  feedback: z.string().max(2000).optional().nullable(),
});

const addCommentSchema = z.object({
  content: z.string().min(1).max(2000).optional(),
  body: z.string().min(1).max(2000).optional(),
  parentCommentId: z.string().uuid().optional().nullable(),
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

  // Current user's active Team Lead scope (used by frontend to show task creation/assignment controls)
  router.get('/my-lead-scope', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const [ledTeamIds, ledProjectIds] = await Promise.all([
        getLedTeamIds(req.user!),
        getLedProjectIds(req.user!),
      ]);
      return res.status(200).json({
        success: true,
        data: {
          isTeamLead: ledTeamIds.length > 0,
          ledTeamIds,
          ledProjectIds,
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

  // Create Task (active Team Lead for this project only)
  router.post('/', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const parsed = createTaskSchema.parse(req.body);
      await assertTeamLeadForProject(req.user!, parsed.projectId);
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

  // Assign Task (active Team Lead only — can assign to self or active members of own team)
  router.post('/:id/assign', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const parsed = assignTaskSchema.parse(req.body);
      const existing = await postgresTaskRepository.findById(req.params.id as string);
      if (!existing) return res.status(404).json({ success: false, error: { message: 'Task not found' } });
      const teamId = await assertTeamLeadForProject(req.user!, existing.project_id);
      await assertUserInTeam(teamId, req.user!.id, parsed.developerUserId);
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

  // Update Task details (active Team Lead for this project only)
  router.patch('/:id', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const taskId = req.params.id as string;
      const existing = await postgresTaskRepository.findById(taskId);
      if (!existing) return res.status(404).json({ success: false, error: { message: 'Task not found' } });
      await assertTeamLeadForProject(req.user!, existing.project_id);

      const parsed = updateTaskSchema.parse(req.body);
      const updated = await prisma.tasks.update({
        where: { id: taskId },
        data: {
          ...(parsed.title !== undefined ? { title: parsed.title } : {}),
          ...(parsed.description !== undefined ? { description: parsed.description } : {}),
          ...(parsed.priority !== undefined ? { priority: parsed.priority } : {}),
          ...(parsed.dueAt !== undefined ? { due_at: parsed.dueAt ? new Date(parsed.dueAt) : null } : {}),
          updated_at: new Date(),
        },
      });
      return res.status(200).json({ success: true, data: updated });
    } catch (err) {
      return next(err);
    }
  });

  // Delete Task (active Team Lead for this project only)
  router.delete('/:id', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const taskId = req.params.id as string;
      const existing = await postgresTaskRepository.findById(taskId);
      if (!existing) return res.status(404).json({ success: false, error: { message: 'Task not found' } });
      await assertTeamLeadForProject(req.user!, existing.project_id);

      await prisma.tasks.delete({ where: { id: taskId } });
      return res.status(200).json({ success: true, data: { success: true } });
    } catch (err) {
      return next(err);
    }
  });

  // Submit work for a task
  router.post('/:id/submissions', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const taskId = req.params.id as string;
      const existing = await postgresTaskRepository.findById(taskId);
      if (!existing) return res.status(404).json({ success: false, error: { message: 'Task not found' } });
      await assertProjectAccess(req.user!, existing.project_id);

      const parsed = submitWorkSchema.parse(req.body);
      const prUrl = (parsed.repositoryUrl ?? parsed.artifactsUrl ?? '').trim();
      if (!prUrl) {
        return res.status(400).json({
          success: false,
          error: { message: 'Pull Request (PR) link is required' },
        });
      }
      try {
        const u = new URL(prUrl);
        if (u.protocol !== 'http:' && u.protocol !== 'https:') {
          throw new Error('Invalid protocol');
        }
      } catch {
        return res.status(400).json({
          success: false,
          error: { message: 'Pull Request (PR) link must be a valid http:// or https:// URL' },
        });
      }

      const last = await prisma.task_submissions.findFirst({
        where: { task_id: taskId },
        orderBy: { submission_no: 'desc' },
        select: { submission_no: true },
      });

      const submission = await prisma.task_submissions.create({
        data: {
          task_id: taskId,
          submitted_by: req.user!.id,
          submission_no: last ? last.submission_no + 1 : 1,
          description: parsed.description ?? parsed.content ?? null,
          repository_url: prUrl,
          commit_sha: parsed.commitSha ?? null,
        },
      });

      await postgresTaskRepository.updateStatus(taskId, 'SUBMITTED');
      return res.status(201).json({ success: true, data: submission });
    } catch (err) {
      return next(err);
    }
  });

  // Review a task submission (assigned Mentor only; Admin is observer; self-review blocked)
  router.post('/:id/reviews', requireRoles(Roles.MENTOR), async (req: Request, res: Response, next: NextFunction) => {
    try {
      const taskId = req.params.id as string;
      const existing = await postgresTaskRepository.findById(taskId);
      if (!existing) return res.status(404).json({ success: false, error: { message: 'Task not found' } });
      await assertProjectAccess(req.user!, existing.project_id);

      const parsed = reviewSubmissionSchema.parse(req.body);
      const submission = await prisma.task_submissions.findFirst({
        where: { id: parsed.submissionId, task_id: taskId },
      });
      if (!submission) {
        return res.status(404).json({ success: false, error: { message: 'Submission not found' } });
      }
      if (submission.submitted_by === req.user!.id) {
        return res.status(403).json({
          success: false,
          error: { message: 'Self-review is not allowed' },
        });
      }

      const decision = parsed.verdict === 'APPROVED' ? 'APPROVED' : 'REJECTED';
      const review = await prisma.task_reviews.create({
        data: {
          submission_id: submission.id,
          reviewer_user_id: req.user!.id,
          decision,
          feedback: parsed.feedback ?? null,
        },
      });

      await postgresTaskRepository.updateStatus(
        taskId,
        decision === 'APPROVED' ? 'VERIFIED' : 'REJECTED',
      );
      return res.status(201).json({ success: true, data: review });
    } catch (err) {
      return next(err);
    }
  });

  // List task comments
  router.get('/:id/comments', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const taskId = req.params.id as string;
      const existing = await postgresTaskRepository.findById(taskId);
      if (!existing) return res.status(404).json({ success: false, error: { message: 'Task not found' } });
      await assertProjectAccess(req.user!, existing.project_id);

      const comments = await prisma.task_comments.findMany({
        where: { task_id: taskId },
        orderBy: { created_at: 'asc' },
        include: {
          users: { select: { id: true, full_name: true, email: true, role: true } },
        },
      });
      return res.status(200).json({ success: true, data: comments });
    } catch (err) {
      return next(err);
    }
  });

  // Add a comment to a task
  router.post('/:id/comments', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const taskId = req.params.id as string;
      const existing = await postgresTaskRepository.findById(taskId);
      if (!existing) return res.status(404).json({ success: false, error: { message: 'Task not found' } });
      await assertProjectAccess(req.user!, existing.project_id);

      const parsed = addCommentSchema.parse(req.body);
      const body = (parsed.body ?? parsed.content ?? '').trim();
      if (!body) {
        return res.status(400).json({ success: false, error: { message: 'Comment body is required' } });
      }

      const comment = await prisma.task_comments.create({
        data: {
          task_id: taskId,
          author_user_id: req.user!.id,
          parent_comment_id: parsed.parentCommentId ?? null,
          body,
        },
        include: {
          users: { select: { id: true, full_name: true, email: true, role: true } },
        },
      });
      return res.status(201).json({ success: true, data: comment });
    } catch (err) {
      return next(err);
    }
  });

  return router;
}

export const defaultTaskRouter = createTaskRouter();
export { defaultProjectMilestonesRouter } from './milestone.routes.js';
