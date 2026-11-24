import { Router } from 'express';
import type { Request, Response, NextFunction } from 'express';
import { postgresCandidateAccessRepository } from '../repositories/postgres-candidate-access.repository.js';
import { postgresAssessmentRepository } from '../repositories/postgres-assessment.repository.js';
import { z } from 'zod';

const enterExamSchema = z.object({
  assignmentId: z.string().uuid(),
  passcode: z.string().min(4).max(30),
});

export function createCandidatePortalRouter(): Router {
  const router = Router();

  // 1. Enter Exam with Passcode (No user account or login needed)
  router.post('/enter', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const parsed = enterExamSchema.parse(req.body);
      const session = await postgresCandidateAccessRepository.verifyPasscodeAndCreatePortalSession({
        assignmentId: parsed.assignmentId,
        passcode: parsed.passcode,
      });

      return res.status(200).json({
        success: true,
        data: session,
        message: 'Exam access granted. Temporary candidate portal session created.',
      });
    } catch (err: any) {
      return res.status(401).json({
        success: false,
        error: { message: err.message || 'Invalid exam passcode or expired link' },
      });
    }
  });

  // 2. Middleware to authenticate candidate via exam token
  const requireCandidateSession = async (req: Request, res: Response, next: NextFunction) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ success: false, error: { message: 'Missing exam session token' } });
    }
    const token = authHeader.split(' ')[1]!;
    const candidateSession = await postgresCandidateAccessRepository.validatePortalToken(token);
    if (!candidateSession) {
      return res.status(401).json({ success: false, error: { message: 'Invalid or expired exam session' } });
    }
    (req as any).candidateSession = candidateSession;
    return next();
  };

  // 3. Start Exam Attempt inside Portal
  router.post('/start', requireCandidateSession, async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { assignmentId } = (req as any).candidateSession;
      const attempt = await postgresAssessmentRepository.startAttempt(assignmentId);
      return res.status(201).json({ success: true, data: attempt });
    } catch (err) {
      return next(err);
    }
  });

  return router;
}

export const defaultCandidatePortalRouter = createCandidatePortalRouter();
