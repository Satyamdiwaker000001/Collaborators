import { Router, type Request, type Response, type NextFunction } from 'express';
import { prisma } from '../../../infrastructure/database/prisma.service.js';

export interface PublicProjectTeamMember {
  name: string;
}

export interface PublicProjectItem {
  id: string;
  name: string;
  description: string | null;
  completedAt: string | null;
  liveUrl: string | null;
  teams: Array<{
    name: string;
    description: string | null;
    mentors: string[];
    teamLeader: string | null;
    developers: string[];
  }>;
}

/**
 * Public read-only endpoint exposing ONLY COMPLETED projects for the landing page.
 * Strict security rules:
 *   - Only status === 'COMPLETED'
 *   - NEVER exposes github_repository_url, emails, phones, user IDs, docs, or tasks
 *   - Includes team name, description, mentor name(s), team leader name, and developer name(s)
 */
export function createPublicProjectsRouter(): Router {
  const router = Router();

  router.get('/', async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const rows = await prisma.projects.findMany({
        where: {
          status: 'COMPLETED',
        },
        select: {
          id: true,
          name: true,
          description: true,
          live_url: true,
          completed_at: true,
          project_team_assignments: {
            select: {
              teams: {
                select: {
                  name: true,
                  description: true,
                  mentor_assignments: {
                    select: {
                      users_mentor_assignments_mentor_user_idTousers: {
                        select: { full_name: true },
                      },
                    },
                  },
                  team_leader_assignments: {
                    where: { revoked_at: null },
                    select: {
                      team_members: {
                        select: {
                          users_team_members_user_idTousers: {
                            select: { full_name: true },
                          },
                        },
                      },
                    },
                  },
                  team_members: {
                    select: {
                      users_team_members_user_idTousers: {
                        select: { full_name: true },
                      },
                    },
                  },
                },
              },
            },
          },
        },
        orderBy: [{ completed_at: 'desc' }, { updated_at: 'desc' }],
      });

      const projects: PublicProjectItem[] = rows.map((p: any) => ({
        id: p.id,
        name: p.name,
        description: p.description || null,
        completedAt: p.completed_at ? new Date(p.completed_at).toISOString() : null,
        liveUrl: p.live_url || null, // Public live deployment URL only (never GitHub repo URL)
        teams: (p.project_team_assignments || [])
          .map((a: any) => a.teams)
          .filter(Boolean)
          .map((t: any) => {
            const mentors: string[] = Array.from(
              new Set(
                (t.mentor_assignments || [])
                  .map((m: any) => m.users_mentor_assignments_mentor_user_idTousers?.full_name)
                  .filter(Boolean),
              ),
            );
            const teamLeader: string | null =
              t.team_leader_assignments?.[0]?.team_members?.users_team_members_user_idTousers?.full_name ||
              null;
            const developers: string[] = Array.from(
              new Set(
                (t.team_members || [])
                  .map((m: any) => m.users_team_members_user_idTousers?.full_name)
                  .filter(Boolean),
              ),
            );

            return {
              name: t.name,
              description: t.description || null,
              mentors,
              teamLeader,
              developers,
            };
          }),
      }));

      res.status(200).json({
        success: true,
        data: projects,
      });
    } catch (error) {
      next(error);
    }
  });

  return router;
}

export const defaultPublicProjectsRouter = createPublicProjectsRouter();
