import { Router } from 'express';
import type { Request, Response } from 'express';
import { prisma } from '../../../infrastructure/database/prisma.service.js';
import { requireAuth, requireRoles } from '../../../common/auth/authorize.middleware.js';

export function createNoticeRouter(): Router {
  const router = Router();

  // Authentication required for all notice operations
  router.use(requireAuth());

  // GET /api/v1/notices - Fetch notice broadcasts
  // Admins see drafts, published, and archived
  // Mentors and Developers see published active notices targeted to their role, squad, or ALL
  router.get('/', async (req: Request, res: Response) => {
    try {
      const user = req.user;
      if (!user) {
        return res.status(401).json({ success: false, error: { message: 'Unauthorized' } });
      }

      const {
        tab = 'PUBLISHED', // 'PUBLISHED' | 'DRAFTS' | 'ARCHIVED' | 'ALL'
        category,
        search,
      } = req.query as Record<string, string>;

      const isAdmin = user.role === 'ADMIN';

      const where: any = {};

      if (!isAdmin) {
        // Non-admin can only see published and not yet archived notices
        where.published_at = { not: null };
        where.archived_at = null;
      } else {
        // Admin tab filter
        if (tab === 'DRAFTS') {
          where.published_at = null;
          where.archived_at = null;
        } else if (tab === 'ARCHIVED') {
          where.archived_at = { not: null };
        } else if (tab === 'PUBLISHED') {
          where.published_at = { not: null };
          where.archived_at = null;
        }
      }

      if (category && category !== 'ALL') {
        where.category = category;
      }

      if (search && search.trim()) {
        const q = search.trim();
        where.OR = [
          { title: { contains: q, mode: 'insensitive' } },
          { body: { contains: q, mode: 'insensitive' } },
        ];
      }

      const items = await prisma.notices.findMany({
        where,
        include: {
          users: {
            select: {
              id: true,
              full_name: true,
              email: true,
              role: true,
              avatar_url: true,
            },
          },
          notice_targets: {
            include: {
              teams: {
                select: {
                  id: true,
                  name: true,
                },
              },
            },
          },
        },
        orderBy: {
          created_at: 'desc',
        },
      });

      return res.status(200).json({
        success: true,
        data: {
          items,
          meta: {
            total: items.length,
            publishedCount: items.filter((n) => n.published_at && !n.archived_at).length,
            draftCount: items.filter((n) => !n.published_at && !n.archived_at).length,
            archivedCount: items.filter((n) => n.archived_at).length,
          },
        },
      });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: { message: err.message } });
    }
  });

  // GET /api/v1/notices/:id - Detailed view of a notice
  router.get('/:id', async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const notice = await prisma.notices.findUnique({
        where: { id: String(id) },
        include: {
          users: {
            select: {
              id: true,
              full_name: true,
              email: true,
              role: true,
              avatar_url: true,
            },
          },
          notice_targets: {
            include: {
              teams: {
                select: {
                  id: true,
                  name: true,
                },
              },
            },
          },
        },
      });

      if (!notice) {
        return res.status(404).json({ success: false, error: { message: 'Notice not found' } });
      }

      return res.status(200).json({
        success: true,
        data: notice,
      });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: { message: err.message } });
    }
  });

  // POST /api/v1/notices - Create a notice broadcast (Admin only)
  router.post('/', requireRoles('ADMIN'), async (req: Request, res: Response) => {
    try {
      const user = req.user;
      const { title, body, category = 'SYSTEM', targetType = 'ALL', targetRole, targetTeamId, publishImmediately = false } = req.body;

      if (!title || !body) {
        return res.status(400).json({ success: false, error: { message: 'Title and content body are required' } });
      }

      const published_at = publishImmediately ? new Date() : null;

      const notice = await prisma.notices.create({
        data: {
          title: title.trim(),
          body: body.trim(),
          category: category.toUpperCase(),
          published_by: user!.id,
          published_at,
          notice_targets: {
            create: {
              target_type: targetType,
              role: targetRole || null,
              team_id: targetTeamId || null,
            },
          },
        },
        include: {
          users: {
            select: {
              id: true,
              full_name: true,
              email: true,
              role: true,
            },
          },
          notice_targets: {
            include: {
              teams: {
                select: {
                  id: true,
                  name: true,
                },
              },
            },
          },
        },
      });

      return res.status(201).json({
        success: true,
        data: notice,
      });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: { message: err.message } });
    }
  });

  // PATCH /api/v1/notices/:id - Update draft notice (Admin only)
  router.patch('/:id', requireRoles('ADMIN'), async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const { title, body, category, targetType, targetRole, targetTeamId } = req.body;

      const updateData: any = {};
      if (title) updateData.title = title.trim();
      if (body) updateData.body = body.trim();
      if (category) updateData.category = category.toUpperCase();

      const notice = await prisma.notices.update({
        where: { id: String(id) },
        data: updateData,
        include: {
          users: true,
          notice_targets: true,
        },
      });

      // Update target if provided
      if (targetType) {
        await prisma.notice_targets.deleteMany({
          where: { notice_id: String(id) },
        });
        await prisma.notice_targets.create({
          data: {
            notice_id: String(id),
            target_type: targetType,
            role: targetRole || null,
            team_id: targetTeamId || null,
          },
        });
      }

      return res.status(200).json({
        success: true,
        data: notice,
      });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: { message: err.message } });
    }
  });

  // POST /api/v1/notices/:id/publish - Publish draft notice (Admin only)
  router.post('/:id/publish', requireRoles('ADMIN'), async (req: Request, res: Response) => {
    try {
      const { id } = req.params;

      const notice = await prisma.notices.update({
        where: { id: String(id) },
        data: {
          published_at: new Date(),
          archived_at: null,
        },
        include: {
          users: true,
          notice_targets: true,
        },
      });

      return res.status(200).json({
        success: true,
        data: notice,
      });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: { message: err.message } });
    }
  });

  // POST /api/v1/notices/:id/archive - Archive published notice (Admin only)
  router.post('/:id/archive', requireRoles('ADMIN'), async (req: Request, res: Response) => {
    try {
      const { id } = req.params;

      const notice = await prisma.notices.update({
        where: { id: String(id) },
        data: {
          archived_at: new Date(),
        },
        include: {
          users: true,
          notice_targets: true,
        },
      });

      return res.status(200).json({
        success: true,
        data: notice,
      });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: { message: err.message } });
    }
  });

  return router;
}

export const defaultNoticeRouter = createNoticeRouter();
