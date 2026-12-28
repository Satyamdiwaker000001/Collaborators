import crypto from 'node:crypto';
import { Router } from 'express';
import type { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { requireAuth, requireRoles } from '../../../common/auth/authorize.middleware.js';
import { Roles } from '../../../common/auth/roles.js';
import { assertTeamAccess } from '../../../common/auth/team-access.service.js';
import { prisma } from '../../../infrastructure/database/prisma.service.js';
import { defaultStorageService } from '../../../infrastructure/storage/storage.service.js';

export type TeamChangeRequestType =
  | 'FULL_TEAM_CHANGE'
  | 'SINGLE_MEMBER_CHANGE'
  | 'MULTIPLE_MEMBERS_CHANGE'
  | 'TEAM_LEADER_ASSIGN';

export type TeamChangeRequestStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface TeamChangeRequestRecord {
  id: string;
  teamId: string;
  teamName: string;
  requestedByUserId: string;
  requestedByName: string;
  requestType: TeamChangeRequestType;
  details: string;
  reason: string;
  status: TeamChangeRequestStatus;
  adminNote: string | null;
  reviewedByUserId: string | null;
  reviewedAt: string | null;
  createdAt: string;
}

const INDEX_KEY = 'system/team-change-requests.json';

const createRequestSchema = z.object({
  teamId: z.string().uuid(),
  requestType: z.enum([
    'FULL_TEAM_CHANGE',
    'SINGLE_MEMBER_CHANGE',
    'MULTIPLE_MEMBERS_CHANGE',
    'TEAM_LEADER_ASSIGN',
  ]),
  details: z.string().max(1000).optional().default(''),
  reason: z.string().min(5).max(1000),
});

const reviewRequestSchema = z.object({
  status: z.enum(['APPROVED', 'REJECTED']),
  adminNote: z.string().max(500).optional().nullable(),
});

async function readRequests(): Promise<TeamChangeRequestRecord[]> {
  const existing = await defaultStorageService.download('project-documents', INDEX_KEY);
  if (!existing) return [];
  try {
    const parsed = JSON.parse(existing.buffer.toString('utf-8'));
    return Array.isArray(parsed) ? (parsed as TeamChangeRequestRecord[]) : [];
  } catch {
    return [];
  }
}

async function writeRequests(records: TeamChangeRequestRecord[]): Promise<void> {
  const buf = Buffer.from(JSON.stringify(records), 'utf-8');
  await defaultStorageService.upload('project-documents', INDEX_KEY, buf, {
    mimeType: 'text/plain',
    sizeBytes: buf.length,
    originalFilename: 'team-change-requests.json',
    visibility: 'restricted',
  });
}

export function createTeamChangeRequestRouter(): Router {
  const router = Router();
  router.use(requireAuth());

  router.get(
    '/',
    requireRoles(Roles.ADMIN, Roles.MENTOR),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const all = await readRequests();
        const visible =
          req.user!.role === Roles.ADMIN
            ? all
            : all.filter((r) => r.requestedByUserId === req.user!.id);

        return res.status(200).json({ success: true, data: visible });
      } catch (err) {
        return next(err);
      }
    },
  );

  router.post(
    '/',
    requireRoles(Roles.MENTOR),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const parsed = createRequestSchema.parse(req.body);
        await assertTeamAccess(req.user!, parsed.teamId);

        const team = await prisma.teams.findUnique({
          where: { id: parsed.teamId },
          select: { id: true, name: true },
        });
        if (!team) {
          return res.status(404).json({ success: false, error: { message: 'Team not found' } });
        }

        const requester = await prisma.public_users.findUnique({
          where: { id: req.user!.id },
          select: { full_name: true, email: true },
        });

        const record: TeamChangeRequestRecord = {
          id: crypto.randomUUID(),
          teamId: team.id,
          teamName: team.name,
          requestedByUserId: req.user!.id,
          requestedByName: requester?.full_name || requester?.email || 'Mentor',
          requestType: parsed.requestType,
          details: parsed.details.trim(),
          reason: parsed.reason.trim(),
          status: 'PENDING',
          adminNote: null,
          reviewedByUserId: null,
          reviewedAt: null,
          createdAt: new Date().toISOString(),
        };

        const records = await readRequests();
        records.unshift(record);
        await writeRequests(records);

        return res.status(201).json({ success: true, data: record });
      } catch (err) {
        return next(err);
      }
    },
  );

  router.patch(
    '/:requestId',
    requireRoles(Roles.ADMIN),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const parsed = reviewRequestSchema.parse(req.body);
        const records = await readRequests();
        const idx = records.findIndex((r) => r.id === req.params.requestId);
        if (idx === -1) {
          return res.status(404).json({ success: false, error: { message: 'Request not found' } });
        }

        const current = records[idx]!;
        const updated: TeamChangeRequestRecord = {
          ...current,
          status: parsed.status,
          adminNote: parsed.adminNote?.trim() || null,
          reviewedByUserId: req.user!.id,
          reviewedAt: new Date().toISOString(),
        };
        records[idx] = updated;
        await writeRequests(records);

        return res.status(200).json({ success: true, data: updated });
      } catch (err) {
        return next(err);
      }
    },
  );

  return router;
}

export const defaultTeamChangeRequestRouter = createTeamChangeRequestRouter();
