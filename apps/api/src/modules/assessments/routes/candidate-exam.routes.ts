import { Router } from 'express';
import type { Request, Response, NextFunction } from 'express';
import { postgresCandidateExamAuthRepository } from '../repositories/postgres-candidate-exam-auth.repository.js';
import { postgresAssessmentRepository } from '../repositories/postgres-assessment.repository.js';
import { requireAuth, requireRoles } from '../../../common/auth/authorize.middleware.js';
import { Roles } from '../../../common/auth/roles.js';
import { z } from 'zod';

const shortlistAndScheduleSchema = z.object({
  applicationId: z.string().uuid(),
  assessmentId: z.string().uuid(),
  startsAt: z.string().datetime(),
  expiresAt: z.string().datetime(),
});

const enterExamSchema = z.object({
  email: z.string().email(),
  assessmentId: z.string().uuid(),
});

const submitCodeAnswerSchema = z.object({
  attemptId: z.string().uuid(),
  questionId: z.string().uuid(),
  submittedCode: z.string().min(1),
  language: z.string().optional(),
  isPasted: z.boolean().optional(),
  pasteLength: z.number().int().optional(),
});

export function createCandidateExamRouter(): Router {
  const router = Router();

  // 1. Admin/Mentor: Mark Shortlisted & Schedule Exam Window
  router.post(
    '/schedule',
    requireAuth(),
    requireRoles(Roles.ADMIN, Roles.MENTOR),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const parsed = shortlistAndScheduleSchema.parse(req.body);
        const scheduled = await postgresCandidateExamAuthRepository.shortlistAndScheduleExam({
          applicationId: parsed.applicationId,
          assessmentId: parsed.assessmentId,
          startsAt: new Date(parsed.startsAt),
          expiresAt: new Date(parsed.expiresAt),
          assignedBy: req.user!.id,
        });

        return res.status(201).json({
          success: true,
          data: scheduled,
          message: 'Candidate shortlisted and scheduled for exam window',
        });
      } catch (err) {
        return next(err);
      }
    },
  );

  // 2. Candidate: Enter Exam using Registered Email (No password / No user account)
  // Enforces Single-Screen Concurrency (Revokes previous device/tab session)
  router.post('/enter', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const parsed = enterExamSchema.parse(req.body);
      const session = await postgresCandidateExamAuthRepository.enterExamWithEmail({
        email: parsed.email,
        assessmentId: parsed.assessmentId,
      });

      return res.status(200).json({
        success: true,
        data: session,
        message: 'Exam access granted. Single-screen session lock established.',
      });
    } catch (err: any) {
      return res.status(403).json({
        success: false,
        error: { message: err.message || 'Access denied for this exam' },
      });
    }
  });

  // 3. Candidate Session Verification Middleware
  const requireSingleScreenSession = async (req: Request, res: Response, next: NextFunction) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ success: false, error: { message: 'Missing exam session token' } });
    }
    const token = authHeader.split(' ')[1]!;
    const validation = await postgresCandidateExamAuthRepository.validateActiveExamSession(token);

    if (!validation.valid) {
      if (validation.reason === 'SESSION_REVOKED_ANOTHER_SCREEN_ACTIVE') {
        return res.status(409).json({
          success: false,
          error: {
            code: 'CONCURRENT_SCREEN_BLOCKED',
            message: 'Exam session terminated: Your email was opened on another screen or browser window.',
          },
        });
      }
      return res.status(401).json({ success: false, error: { message: 'Session expired or invalid' } });
    }

    (req as any).examSession = validation;
    return next();
  };

  // 4. Candidate Heartbeat (Continuously checks if screen is still valid)
  router.get('/session/ping', requireSingleScreenSession, async (req: Request, res: Response) => {
    const { candidate, assessment } = (req as any).examSession;
    return res.status(200).json({
      success: true,
      data: {
        active: true,
        candidateName: candidate.full_name,
        assessmentTitle: assessment.title,
      },
    });
  });

  // 5. Candidate Start Attempt
  router.post('/start', requireSingleScreenSession, async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { assignmentId } = (req as any).examSession;
      const attempt = await postgresAssessmentRepository.startAttempt(assignmentId);
      return res.status(201).json({ success: true, data: attempt });
    } catch (err) {
      return next(err);
    }
  });

  // 6. Candidate Code Answer Submission with Strict Copy-Paste Block Enforcement
  router.post('/answers/code', requireSingleScreenSession, async (req: Request, res: Response, next: NextFunction) => {
    try {
      const parsed = submitCodeAnswerSchema.parse(req.body);
      const answer = await postgresAssessmentRepository.submitAnswer({
        attemptId: parsed.attemptId,
        questionId: parsed.questionId,
        submittedCode: parsed.submittedCode,
        ...(parsed.language !== undefined ? { language: parsed.language } : {}),
        ...(parsed.isPasted !== undefined ? { isPasted: parsed.isPasted } : {}),
        ...(parsed.pasteLength !== undefined ? { pasteLength: parsed.pasteLength } : {}),
      });

      return res.status(200).json({ success: true, data: answer });
    } catch (err: any) {
      return res.status(403).json({
        success: false,
        error: {
          code: 'COPY_PASTE_FORBIDDEN',
          message: err.message || 'Copy-paste is blocked during the exam.',
        },
      });
    }
  });

  return router;
}

export const defaultCandidateExamRouter = createCandidateExamRouter();
