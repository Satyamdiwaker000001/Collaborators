import { Router } from 'express';
import type { Request, Response, NextFunction } from 'express';
import { postgresInvigilationRepository } from '../repositories/postgres-invigilation.repository.js';
import { requireAuth, requireRoles } from '../../../common/auth/authorize.middleware.js';
import { Roles } from '../../../common/auth/roles.js';
import { z } from 'zod';

const updateSessionSchema = z.object({
  cameraStatus: z.enum(['UNKNOWN', 'GRANTED', 'DENIED', 'DISCONNECTED']).optional(),
  connectionStatus: z.enum(['NEW', 'CONNECTING', 'CONNECTED', 'DISCONNECTED', 'FAILED', 'CLOSED']).optional(),
});

const violationSchema = z.object({
  idempotencyKey: z.string().min(1),
  eventType: z.string().min(1),
  classification: z.enum(['QUALIFYING', 'TECHNICAL', 'INFORMATIONAL']),
  severity: z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']),
  eventPayload: z.any().optional(),
});

const disqualifySchema = z.object({
  reason: z.string().min(3),
  triggeringViolationId: z.string().uuid().optional(),
});

export function createInvigilationRouter(): Router {
  const router = Router();

  // Heartbeat / telemetry update from proctoring client
  router.put('/attempts/:attemptId/session', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const parsed = updateSessionSchema.parse(req.body);
      const session = await postgresInvigilationRepository.startOrUpdateSession({
        attemptId: req.params.attemptId as string,
        ...(parsed.cameraStatus !== undefined ? { cameraStatus: parsed.cameraStatus } : {}),
        ...(parsed.connectionStatus !== undefined ? { connectionStatus: parsed.connectionStatus } : {}),
      });
      return res.status(200).json({ success: true, data: session });
    } catch (err) {
      return next(err);
    }
  });

  // Telemetry: Record violation event
  router.post('/attempts/:attemptId/violations', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const parsed = violationSchema.parse(req.body);
      const violation = await postgresInvigilationRepository.recordViolation({
        attemptId: req.params.attemptId as string,
        ...parsed,
      });
      return res.status(201).json({ success: true, data: violation });
    } catch (err) {
      return next(err);
    }
  });

  // Admin / Proctor: Get violations of attempt
  router.get('/attempts/:attemptId/violations', requireAuth(), requireRoles(Roles.ADMIN, Roles.MENTOR), async (req: Request, res: Response, next: NextFunction) => {
    try {
      const violations = await postgresInvigilationRepository.getAttemptViolations(req.params.attemptId as string);
      return res.status(200).json({ success: true, data: violations });
    } catch (err) {
      return next(err);
    }
  });

  // Proctor / Admin: Disqualify candidate attempt
  router.post('/attempts/:attemptId/disqualify', requireAuth(), requireRoles(Roles.ADMIN, Roles.MENTOR), async (req: Request, res: Response, next: NextFunction) => {
    try {
      const parsed = disqualifySchema.parse(req.body);
      const attempt = await postgresInvigilationRepository.disqualifyAttempt({
        attemptId: req.params.attemptId as string,
        reason: parsed.reason,
        ...(parsed.triggeringViolationId !== undefined ? { triggeringViolationId: parsed.triggeringViolationId } : {}),
      });
      return res.status(200).json({ success: true, data: attempt });
    } catch (err) {
      return next(err);
    }
  });

  return router;
}

export const defaultInvigilationRouter = createInvigilationRouter();
