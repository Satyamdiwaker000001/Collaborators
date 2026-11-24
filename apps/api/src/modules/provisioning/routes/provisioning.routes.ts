import { Router } from 'express';
import type { Request, Response, NextFunction } from 'express';
import { postgresProvisioningRepository } from '../repositories/postgres-provisioning.repository.js';
import { provisioningRecoveryService } from '../services/provisioning-recovery.service.js';
import { requireAuth, requireRoles } from '../../../common/auth/authorize.middleware.js';
import { Roles } from '../../../common/auth/roles.js';
import { z } from 'zod';

const proposeSelectionSchema = z.object({
  applicationId: z.string().uuid(),
  meritRank: z.number().int().positive().optional(),
  notes: z.string().optional(),
});

const initiateProvisioningSchema = z.object({
  selectionId: z.string().uuid(),
  officialEmail: z.string().email(),
  developerCode: z.string().min(3),
  idempotencyKey: z.string().min(1),
});

export function createProvisioningRouter(): Router {
  const router = Router();
  router.use(requireAuth());

  // Propose selection (Admin / Mentor)
  router.post('/selections', requireRoles(Roles.ADMIN, Roles.MENTOR), async (req: Request, res: Response, next: NextFunction) => {
    try {
      const parsed = proposeSelectionSchema.parse(req.body);
      const selection = await postgresProvisioningRepository.proposeSelection({
        applicationId: parsed.applicationId,
        proposedBy: req.user!.id,
        ...(parsed.meritRank !== undefined ? { meritRank: parsed.meritRank } : {}),
        ...(parsed.notes !== undefined ? { notes: parsed.notes } : {}),
      });
      return res.status(201).json({ success: true, data: selection });
    } catch (err) {
      return next(err);
    }
  });

  // Confirm selection (Admin only)
  router.post('/selections/:id/confirm', requireRoles(Roles.ADMIN), async (req: Request, res: Response, next: NextFunction) => {
    try {
      const confirmed = await postgresProvisioningRepository.confirmSelection(
        req.params.id as string,
        req.user!.id,
      );
      return res.status(200).json({ success: true, data: confirmed });
    } catch (err) {
      return next(err);
    }
  });

  // Initiate developer account provisioning
  router.post('/records', requireRoles(Roles.ADMIN), async (req: Request, res: Response, next: NextFunction) => {
    try {
      const parsed = initiateProvisioningSchema.parse(req.body);
      const record = await postgresProvisioningRepository.initiateProvisioning({
        selectionId: parsed.selectionId,
        officialEmail: parsed.officialEmail,
        developerCode: parsed.developerCode,
        idempotencyKey: parsed.idempotencyKey,
        createdBy: req.user!.id,
      });
      return res.status(201).json({ success: true, data: record });
    } catch (err) {
      return next(err);
    }
  });

  // Query provisioning record by selection
  router.get('/selections/:selectionId', requireRoles(Roles.ADMIN, Roles.MENTOR), async (req: Request, res: Response, next: NextFunction) => {
    try {
      const record = await postgresProvisioningRepository.getProvisioningBySelection(req.params.selectionId as string);
      if (!record) return res.status(404).json({ success: false, error: { message: 'Provisioning record not found' } });
      return res.status(200).json({ success: true, data: record });
    } catch (err) {
      return next(err);
    }
  });

  // Reconcile / Recover single incomplete provisioning record (Admin only)
  router.post('/records/:id/recover', requireRoles(Roles.ADMIN), async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await provisioningRecoveryService.recoverSingleRecord(req.params.id as string);
      return res.status(200).json({ success: true, data: result });
    } catch (err) {
      return next(err);
    }
  });

  // Reconcile / Scan all incomplete provisioning records in batch (Admin only)
  router.post('/records/scan-recovery', requireRoles(Roles.ADMIN), async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const report = await provisioningRecoveryService.scanAndRecoverIncompleteProvisioning();
      return res.status(200).json({ success: true, data: report });
    } catch (err) {
      return next(err);
    }
  });

  return router;
}

export const defaultProvisioningRouter = createProvisioningRouter();
