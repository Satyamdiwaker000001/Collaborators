import { Router } from 'express';
import type { Request, Response } from 'express';
import { prisma } from '../../../infrastructure/database/prisma.service.js';
import { requireAuth } from '../../../common/auth/authorize.middleware.js';

export function createNotificationRouter(): Router {
  const router = Router();

  // All endpoints require valid JWT authentication
  router.use(requireAuth());

  // GET /api/v1/notifications - List user's notifications with pagination and filtering
  router.get('/', async (req: Request, res: Response) => {
    try {
      const userId = req.user?.id;
      if (!userId) {
        return res.status(401).json({ success: false, error: { message: 'Unauthorized' } });
      }

      const {
        status, // 'ALL', 'UNREAD', 'READ'
        category, // 'TASKS', 'PROJECTS', 'REVIEWS', 'TEAMS', 'SYSTEM', 'ALL'
        sort = 'desc', // 'desc' | 'asc'
        limit = '20',
        offset = '0',
      } = req.query as Record<string, string>;

      const take = Math.min(Math.max(parseInt(limit, 10) || 20, 1), 100);
      const skip = Math.max(parseInt(offset, 10) || 0, 0);

      // Build where condition
      const where: any = {
        recipient_user_id: userId,
      };

      if (status === 'UNREAD') {
        where.read_at = null;
      } else if (status === 'READ') {
        where.read_at = { not: null };
      }

      if (category && category !== 'ALL' && category !== 'ALL_TYPES') {
        const catUpper = category.toUpperCase();
        if (catUpper === 'TASKS') {
          where.event_type = { in: ['TASK_ASSIGNMENT', 'TASK_OVERDUE', 'TASK_SUBMISSION'] };
        } else if (catUpper === 'PROJECTS') {
          where.event_type = { in: ['PROJECT_UPDATE', 'PROJECT_BLOCKER'] };
        } else if (catUpper === 'REVIEWS') {
          where.event_type = { in: ['REVIEW_FEEDBACK', 'REVIEW_REQUEST'] };
        } else if (catUpper === 'TEAMS') {
          where.event_type = { in: ['TEAM_MEMBERSHIP', 'TEAM_ASSIGNMENT'] };
        } else if (catUpper === 'SYSTEM') {
          where.event_type = { in: ['SYSTEM_NOTIFICATION', 'SECURITY_ALERT'] };
        } else {
          where.resource_type = catUpper;
        }
      }

      const [items, total, unreadCount, readCount] = await Promise.all([
        prisma.notifications.findMany({
          where,
          take,
          skip,
          orderBy: { created_at: sort === 'asc' ? 'asc' : 'desc' },
        }),
        prisma.notifications.count({ where }),
        prisma.notifications.count({ where: { recipient_user_id: userId, read_at: null } }),
        prisma.notifications.count({ where: { recipient_user_id: userId, read_at: { not: null } } }),
      ]);

      return res.status(200).json({
        success: true,
        data: {
          items,
          meta: {
            total,
            unreadCount,
            readCount,
            limit: take,
            offset: skip,
            hasMore: skip + items.length < total,
          },
        },
      });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: { message: err.message } });
    }
  });

  // GET /api/v1/notifications/unread-count - Lightweight unread count endpoint
  router.get('/unread-count', async (req: Request, res: Response) => {
    try {
      const userId = req.user?.id;
      if (!userId) {
        return res.status(401).json({ success: false, error: { message: 'Unauthorized' } });
      }

      const unreadCount = await prisma.notifications.count({
        where: { recipient_user_id: userId, read_at: null },
      });

      return res.status(200).json({
        success: true,
        data: { unreadCount },
      });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: { message: err.message } });
    }
  });

  // PATCH /api/v1/notifications/mark-all-read - Mark all notifications as read for current user
  router.patch('/mark-all-read', async (req: Request, res: Response) => {
    try {
      const userId = req.user?.id;
      if (!userId) {
        return res.status(401).json({ success: false, error: { message: 'Unauthorized' } });
      }

      const result = await prisma.notifications.updateMany({
        where: { recipient_user_id: userId, read_at: null },
        data: { read_at: new Date() },
      });

      return res.status(200).json({
        success: true,
        data: { updatedCount: result.count },
      });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: { message: err.message } });
    }
  });

  // PATCH /api/v1/notifications/:id/read - Mark single notification as read
  router.patch('/:id/read', async (req: Request, res: Response) => {
    try {
      const userId = req.user?.id;
      const id = String(req.params.id);

      if (!userId) {
        return res.status(401).json({ success: false, error: { message: 'Unauthorized' } });
      }

      const existing = await prisma.notifications.findFirst({
        where: { id, recipient_user_id: userId },
      });

      if (!existing) {
        return res.status(404).json({ success: false, error: { message: 'Notification not found' } });
      }

      const updated = await prisma.notifications.update({
        where: { id },
        data: { read_at: existing.read_at ? existing.read_at : new Date() },
      });

      return res.status(200).json({
        success: true,
        data: updated,
      });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: { message: err.message } });
    }
  });

  return router;
}

export const defaultNotificationRouter = createNotificationRouter();
