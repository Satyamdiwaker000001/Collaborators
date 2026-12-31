import { Router, type Request, type Response, type NextFunction } from 'express';
import { prisma } from '../../../infrastructure/database/prisma.service.js';

export interface PublicMemberItem {
  id: string;
  name: string;
  role: 'MENTOR' | 'DEVELOPER';
  status: 'ACTIVE' | 'INACTIVE';
  avatarUrl: string | null;
  bio: string | null;
  department: string | null;
  githubUrl: string | null;
  linkedinUrl: string | null;
  joinedAt: string | null;
}

/**
 * Public read-only router exposing SDC members (active and inactive)
 * for the landing page directory. Never exposes emails, phones, or auth IDs.
 * Link policy:
 *   - DEVELOPER: GitHub + LinkedIn
 *   - MENTOR: LinkedIn only
 */
export function createPublicMembersRouter(): Router {
  const router = Router();

  router.get('/', async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const users = await prisma.public_users.findMany({
        where: {
          role: { in: ['MENTOR', 'DEVELOPER'] },
          account_status: { in: ['ACTIVE', 'INACTIVE'] },
        },
        select: {
          id: true,
          full_name: true,
          role: true,
          account_status: true,
          membership_status: true,
          avatar_path: true,
          joined_at: true,
          user_profiles: {
            select: {
              bio: true,
              department: true,
              github_url: true,
              linkedin_url: true,
            },
          },
        },
        orderBy: [{ full_name: 'asc' }],
      });

      const members: PublicMemberItem[] = users.map((u) => {
        const isActive =
          u.account_status === 'ACTIVE' &&
          u.membership_status !== 'INACTIVE' &&
          u.membership_status !== 'ALUMNI';
        const role = u.role === 'MENTOR' ? 'MENTOR' : 'DEVELOPER';

        return {
          id: u.id,
          name: u.full_name,
          role,
          status: isActive ? 'ACTIVE' : 'INACTIVE',
          avatarUrl: u.avatar_path || null,
          bio: u.user_profiles?.bio || null,
          department: u.user_profiles?.department || null,
          // Enforce role link rule: mentors expose LinkedIn only
          githubUrl: role === 'DEVELOPER' ? u.user_profiles?.github_url || null : null,
          linkedinUrl: u.user_profiles?.linkedin_url || null,
          joinedAt: u.joined_at ? u.joined_at.toISOString() : null,
        };
      });

      // Active first, then Mentors before Developers, then alphabetical by name
      members.sort((a, b) => {
        if (a.status !== b.status) return a.status === 'ACTIVE' ? -1 : 1;
        if (a.role !== b.role) return a.role === 'MENTOR' ? -1 : 1;
        return a.name.localeCompare(b.name);
      });

      res.status(200).json({
        success: true,
        data: members,
      });
    } catch (error) {
      next(error);
    }
  });

  return router;
}

export const defaultPublicMembersRouter = createPublicMembersRouter();
