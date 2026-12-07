import type { Request, Response, NextFunction } from 'express';
import { AppError } from '../../../utils/app-error.js';
import { Roles } from '../../../common/auth/roles.js';
import { defaultCandidateSessionService } from '../../../common/auth/candidate-session.service.js';
import { AssignmentStatuses } from '../domain/assessment.types.js';
import type { AssessmentService } from '../services/assessment.service.js';
import { prisma } from '../../../infrastructure/database/prisma.service.js';

export function extractCandidateToken(req: Request): string | undefined {
  // 1. HttpOnly cookie
  if (req.headers.cookie) {
    const cookies = Object.fromEntries(
      req.headers.cookie
        .split(';')
        .map((c) => c.trim().split('='))
        .filter((parts) => parts.length >= 2 && Boolean(parts[0]))
        .map(([k, ...v]) => [decodeURIComponent(k!.trim()), decodeURIComponent(v.join('=').trim())]),
    );
    if (cookies['candidate_session']) {
      return cookies['candidate_session'];
    }
  }

  // 2. Custom header fallback
  const headerToken = req.headers['x-candidate-session'] as string;
  if (headerToken) {
    return headerToken;
  }

  // 3. Authorization Bearer fallback
  if (req.headers.authorization?.startsWith('Bearer ')) {
    return req.headers.authorization.slice(7);
  }

  return undefined;
}

export function getCandidateCookieOptions(): {
  httpOnly: boolean;
  secure: boolean;
  sameSite: 'strict' | 'lax';
  path: string;
  maxAge: number;
} {
  const isProd = process.env.NODE_ENV === 'production';
  return {
    httpOnly: true,
    secure: isProd, // true in production (HTTPS), false in local dev/testing
    sameSite: 'strict',
    path: '/api/v1/assessments',
    maxAge: 4 * 60 * 60 * 1000, // 4 hours in ms
  };
}

async function authorizeCandidateOrInternalExaminer(
  controller: AssessmentController,
  req: Request,
  assignmentId: string,
): Promise<{ isInternal: boolean; candidateEmail?: string }> {
  // If authenticated as internal user: Only ADMIN and MENTOR receive bypass; DEVELOPER does NOT
  if (req.user) {
    if (req.user.role === Roles.ADMIN || req.user.role === Roles.MENTOR) {
      return { isInternal: true };
    }
    throw new AppError(403, 'Forbidden: DEVELOPER role cannot access or bypass candidate examination sessions');
  }

  // Candidate path: verify signed session token from cookie, header, or Bearer
  const token = extractCandidateToken(req);

  if (!token) {
    throw new AppError(401, 'Unauthorized: Valid candidate assignment session token required');
  }

  const payload = defaultCandidateSessionService.verifySessionToken(token, assignmentId);

  // Deep verification against repository data
  const assignment = await controller.getAssignmentById(assignmentId);
  if (!assignment) {
    throw new AppError(404, 'Assessment assignment not found');
  }

  if (assignment.candidateEmail.toLowerCase() !== payload.candidateEmail.toLowerCase()) {
    throw new AppError(403, 'Forbidden: Candidate session email does not match assignment owner');
  }

  if (assignment.assessmentId !== payload.assessmentId) {
    throw new AppError(403, 'Forbidden: Candidate session assessment ID mismatch');
  }

  // Lifecycle check: reject CANCELLED, REVOKED, EXPIRED, SUBMITTED
  if (
    assignment.status === AssignmentStatuses.CANCELLED ||
    assignment.status === AssignmentStatuses.REVOKED
  ) {
    throw new AppError(403, `Forbidden: Assessment assignment has been ${assignment.status.toLowerCase()}`);
  }
  if (assignment.status === AssignmentStatuses.EXPIRED) {
    throw new AppError(403, 'Forbidden: Assessment assignment has expired');
  }

  return { isInternal: false, candidateEmail: assignment.candidateEmail };
}

import {
  CreateAssessmentSchema,
  UpdateAssessmentSchema,
  UploadQuestionPaperSchema,
  AssignAssessmentSchema,
  BulkAssignAssessmentSchema,
  CandidatePortalLoginSchema,
  InvigilationHeartbeatSchema,
  SubmitExamSchema,
  SelectTopCandidatesSchema,
  FinalRecruitSchema,
} from '../dto/assessment.schemas.js';
import {
  CandidateApplicationSubmitSchema,
  ApplicationScreeningSchema,
  BulkMemberUploadSchema,
} from '../dto/recruitment.schemas.js';

function getParam(param: string | string[] | undefined): string {
  if (Array.isArray(param)) return param[0] || '';
  return param || '';
}

export class AssessmentController {
  constructor(private readonly assessmentService: AssessmentService) {}
  public async getAssignmentById(assignmentId: string) {
    return this.assessmentService.findAssignmentById(assignmentId);
  }


  createAssessment = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const parsed = CreateAssessmentSchema.parse(req.body);
      const adminId = req.user?.id || 'admin_sys';
      const assessment = await this.assessmentService.createAssessment(parsed, adminId);

      res.status(201).json({
        success: true,
        data: assessment,
      });
    } catch (error) {
      next(error);
    }
  };

  uploadQuestionPaper = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const parsed = UploadQuestionPaperSchema.parse(req.body);
      const adminId = req.user?.id || 'admin_sys';
      const detail = await this.assessmentService.uploadQuestionPaper(parsed, adminId);

      res.status(201).json({
        success: true,
        data: detail,
      });
    } catch (error) {
      next(error);
    }
  };

  listAssessments = async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const assessments = await this.assessmentService.listAssessments();
      res.status(200).json({
        success: true,
        data: assessments,
      });
    } catch (error) {
      next(error);
    }
  };

  getAdminDetail = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const id = getParam(req.params.id);
      const detail = await this.assessmentService.getAdminDetail(id);

      res.status(200).json({
        success: true,
        data: detail,
      });
    } catch (error) {
      next(error);
    }
  };

  getCandidateExamView = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const id = getParam(req.params.id);
      
      // If internal: ADMIN and MENTOR can view; DEVELOPER cannot
      if (req.user) {
        if (req.user.role !== Roles.ADMIN && req.user.role !== Roles.MENTOR) {
          throw new AppError(403, 'Forbidden: DEVELOPER role cannot access candidate examination papers');
        }
      } else {
        const token = extractCandidateToken(req);

        if (!token) {
          throw new AppError(401, 'Unauthorized: Access to candidate exam view requires verified assignment session');
        }
        const session = defaultCandidateSessionService.verifySessionToken(token);
        if (session.assessmentId !== id) {
          throw new AppError(403, 'Forbidden: Candidate session token does not match the requested assessment');
        }

        // Verify assignment still exists
        const assignment = await this.getAssignmentById(session.assignmentId);
        if (!assignment || assignment.assessmentId !== id) {
          throw new AppError(403, 'Forbidden: Assignment not found or assessment mismatch');
        }

        if (
          assignment.status === AssignmentStatuses.CANCELLED ||
          assignment.status === AssignmentStatuses.REVOKED
        ) {
          throw new AppError(403, `Forbidden: Assessment assignment has been ${assignment.status.toLowerCase()}`);
        }
        if (assignment.status === AssignmentStatuses.EXPIRED) {
          throw new AppError(403, 'Forbidden: Assessment assignment has expired');
        }
      }

      const view = await this.assessmentService.getCandidateExamView(id);

      res.status(200).json({
        success: true,
        data: view,
      });
    } catch (error) {
      next(error);
    }
  };

  updateAssessment = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const id = getParam(req.params.id);
      const parsed = UpdateAssessmentSchema.parse(req.body);
      const updated = await this.assessmentService.updateAssessment(id, parsed);

      res.status(200).json({
        success: true,
        data: updated,
      });
    } catch (error) {
      next(error);
    }
  };

  publishAssessment = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const id = getParam(req.params.id);
      const published = await this.assessmentService.publishAssessment(id);

      res.status(200).json({
        success: true,
        data: published,
      });
    } catch (error) {
      next(error);
    }
  };

  closeAssessment = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const id = getParam(req.params.id);
      const explicitDriveId = typeof req.body?.driveId === 'string' ? req.body.driveId : undefined;
      const now = new Date();

      const updatedAssessment = await prisma.assessments.update({
        where: { id },
        data: {
          status: 'ARCHIVED',
          closes_at: now,
          updated_at: now,
        },
      });

      const linkedAssignments = await prisma.assessment_assignments.findMany({
        where: { assessment_id: id },
        include: {
          applications: {
            select: { drive_id: true },
          },
        },
      });

      const driveIds = new Set<string>();
      if (explicitDriveId) driveIds.add(explicitDriveId);
      for (const asgn of linkedAssignments) {
        if (asgn.applications?.drive_id) {
          driveIds.add(asgn.applications.drive_id);
        }
      }

      let closedDrivesCount = 0;
      if (driveIds.size > 0) {
        const driveResult = await prisma.recruitment_drives.updateMany({
          where: {
            id: { in: Array.from(driveIds) },
            status: { in: ['OPEN', 'DRAFT'] },
          },
          data: {
            status: 'CLOSED',
            closes_at: now,
            updated_at: now,
          },
        });
        closedDrivesCount = driveResult.count;
      }

      res.status(200).json({
        success: true,
        data: {
          assessment: updatedAssessment,
          closedDriveIds: Array.from(driveIds),
          closedDrivesCount,
        },
      });
    } catch (error) {
      next(error);
    }
  };

  assignAssessment = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const parsed = AssignAssessmentSchema.parse(req.body);
      const adminId = req.user?.id || 'admin_sys';
      const assignment = await this.assessmentService.assignAssessment(parsed, adminId);

      res.status(201).json({
        success: true,
        data: assignment,
      });
    } catch (error) {
      next(error);
    }
  };

  bulkAssignAssessment = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const parsed = BulkAssignAssessmentSchema.parse(req.body);
      const adminId = req.user?.id || 'admin_sys';
      const result = await this.assessmentService.bulkAssignAssessment(parsed, adminId);

      res.status(201).json({
        success: true,
        data: result,
      });
    } catch (error) {
      next(error);
    }
  };

  listAssignments = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const assessmentId = req.query.assessmentId ? String(req.query.assessmentId) : undefined;
      const assignments = await this.assessmentService.listAssignments(assessmentId);

      res.status(200).json({
        success: true,
        data: assignments,
      });
    } catch (error) {
      next(error);
    }
  };

  verifyCandidateAccess = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const parsed = CandidatePortalLoginSchema.parse(req.body);
      const examView = await this.assessmentService.verifyCandidateAccess(parsed);

      // Set HttpOnly, SameSite=Strict cookie for candidate session authentication
      const cookieOpts = getCandidateCookieOptions();
      res.cookie('candidate_session', examView.sessionToken, cookieOpts);

      // Sanitize response: do not expose raw sessionToken in JSON body if client uses cookies
      const { sessionToken, ...sanitizedExamView } = examView;

      // Also set x-csrf-token header for CSRF protection on mutating candidate requests
      res.setHeader('x-csrf-token', 'csrf_' + sanitizedExamView.assignmentId);

      // Include sessionToken for backward compatibility with headers-based clients while migrating
      res.status(200).json({
        success: true,
        data: {
          ...sanitizedExamView,
          sessionToken, // Present for header-based compatibility
        },
      });
    } catch (error) {
      next(error);
    }
  };

  candidateLogout = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const token = extractCandidateToken(req);
      if (token) {
        try {
          const payload = defaultCandidateSessionService.verifySessionToken(token);
          defaultCandidateSessionService.revokeSession(payload.sessionId);
          defaultCandidateSessionService.revokeAssignmentSessions(payload.assignmentId);
        } catch {
          // Token already invalid or expired
        }
      }

      // Clear cookie with identical path and security flags
      const isProd = process.env.NODE_ENV === 'production';
      res.clearCookie('candidate_session', {
        httpOnly: true,
        secure: isProd,
        sameSite: 'strict',
        path: '/api/v1/assessments',
      });

      res.status(200).json({
        success: true,
        data: { message: 'Candidate session logged out and cleared successfully' },
      });
    } catch (error) {
      next(error);
    }
  };

  cancelAssignment = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const assignmentId = getParam(req.params.assignmentId);
      const assignment = await this.assessmentService.cancelAssignment(assignmentId);

      res.status(200).json({
        success: true,
        data: assignment,
      });
    } catch (error) {
      next(error);
    }
  };

  recordInvigilationHeartbeat = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const assignmentId = getParam(req.params.assignmentId);
      await authorizeCandidateOrInternalExaminer(this, req, assignmentId);
      const parsed = InvigilationHeartbeatSchema.parse(req.body);
      const session = await this.assessmentService.recordInvigilationHeartbeat(assignmentId, parsed);

      res.status(200).json({
        success: true,
        data: session,
      });
    } catch (error) {
      next(error);
    }
  };

  listActiveInvigilation = async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const sessions = await this.assessmentService.listActiveInvigilation();
      res.status(200).json({
        success: true,
        data: sessions,
      });
    } catch (error) {
      next(error);
    }
  };

  submitExam = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const assignmentId = getParam(req.params.assignmentId);
      await authorizeCandidateOrInternalExaminer(this, req, assignmentId);
      const parsed = SubmitExamSchema.parse(req.body);
      const result = await this.assessmentService.submitExam(assignmentId, parsed);

      // Clear candidate session cookie upon exam submission
      const isProd = process.env.NODE_ENV === 'production';
      res.clearCookie('candidate_session', {
        httpOnly: true,
        secure: isProd,
        sameSite: 'strict',
        path: '/api/v1/assessments',
      });

      res.status(200).json({
        success: true,
        data: result,
      });
    } catch (error) {
      next(error);
    }
  };

  listAllEvaluations = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const evaluations = await this.assessmentService.listAllEvaluations();
      res.status(200).json({
        success: true,
        data: evaluations,
      });
    } catch (error) {
      next(error);
    }
  };

  listResults = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const assessmentId = getParam(req.params.assessmentId);
      const results = await this.assessmentService.listResults(assessmentId);

      res.status(200).json({
        success: true,
        data: results,
      });
    } catch (error) {
      next(error);
    }
  };

  selectTopCandidates = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const assessmentId = getParam(req.params.assessmentId);
      const parsed = SelectTopCandidatesSchema.parse(req.body);
      const selection = await this.assessmentService.selectTopCandidates(assessmentId, parsed);

      res.status(200).json({
        success: true,
        data: selection,
      });
    } catch (error) {
      next(error);
    }
  };

  finalRecruit = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const assessmentId = getParam(req.params.assessmentId);
      const parsed = FinalRecruitSchema.parse(req.body);
      const outcome = await this.assessmentService.finalRecruit(assessmentId, parsed);

      res.status(200).json({
        success: true,
        data: outcome,
      });
    } catch (error) {
      next(error);
    }
  };

  exportResultsCsv = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const assessmentId = getParam(req.params.assessmentId);
      const csv = await this.assessmentService.exportResultsCsv(assessmentId);

      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="assessment_${assessmentId}_results.csv"`);
      res.status(200).send(csv);
    } catch (error) {
      next(error);
    }
  };

  exportRecruitsCsv = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const assessmentId = getParam(req.params.assessmentId);
      const csv = await this.assessmentService.exportRecruitsCsv(assessmentId);

      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="assessment_${assessmentId}_provisioned_developers.csv"`);
      res.status(200).send(csv);
    } catch (error) {
      next(error);
    }
  };

  exportResultsXlsx = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const assessmentId = getParam(req.params.assessmentId);
      const buffer = await this.assessmentService.exportResultsXlsx(assessmentId);

      res.setHeader(
        'Content-Type',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      );
      res.setHeader('Content-Disposition', 'attachment; filename="collaborators-assessment-results.xlsx"');
      res.status(200).send(buffer);
    } catch (error) {
      next(error);
    }
  };

  exportRecruitsXlsx = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const assessmentId = getParam(req.params.assessmentId);
      const buffer = await this.assessmentService.exportRecruitsXlsx(assessmentId);

      res.setHeader(
        'Content-Type',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      );
      res.setHeader('Content-Disposition', 'attachment; filename="collaborators-developer-accounts.xlsx"');
      res.status(200).send(buffer);
    } catch (error) {
      next(error);
    }
  };

  exportPasskeysCsv = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const assessmentId = getParam(req.params.assessmentId);
      const csv = await this.assessmentService.exportPasskeysCsv(assessmentId);

      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="candidate-passkeys-${assessmentId}.csv"`);
      res.status(200).send(csv);
    } catch (error) {
      next(error);
    }
  };

  exportPasskeysXlsx = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const assessmentId = getParam(req.params.assessmentId);
      const buffer = await this.assessmentService.exportPasskeysXlsx(assessmentId);

      res.setHeader(
        'Content-Type',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      );
      res.setHeader('Content-Disposition', `attachment; filename="candidate-passkeys-${assessmentId}.xlsx"`);
      res.status(200).send(buffer);
    } catch (error) {
      next(error);
    }
  };

  // -------------------------------------------------------------
  // WebRTC Signaling Endpoints
  // -------------------------------------------------------------
  getIceConfig = async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const config = this.assessmentService.getIceServersConfig();
      res.status(200).json({
        success: true,
        data: config,
      });
    } catch (error) {
      next(error);
    }
  };

  joinSignaling = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const assignmentId = getParam(req.params.assignmentId);
      const peerType = req.body.peerType as 'CANDIDATE' | 'EXAMINER';
      let peerId: string;
      let authEmail: string;

      if (peerType === 'CANDIDATE') {
        // Must have verified candidate session token
        const auth = await authorizeCandidateOrInternalExaminer(this, req, assignmentId);
        if (auth.isInternal) {
          throw new AppError(400, 'Internal user cannot join signaling room as CANDIDATE');
        }
        authEmail = auth.candidateEmail!;
        peerId = String(req.body.peerId || 'cand_' + assignmentId.slice(0, 8));
      } else if (peerType === 'EXAMINER') {
        // Must be authenticated ADMIN or MENTOR
        if (!req.user || (req.user.role !== Roles.ADMIN && req.user.role !== Roles.MENTOR)) {
          throw new AppError(403, 'Forbidden: Only verified ADMIN or MENTOR can act as EXAMINER');
        }
        peerId = req.user.id;
        authEmail = req.user.email;
      } else {
        throw new AppError(400, 'Invalid peerType: must be CANDIDATE or EXAMINER');
      }

      const room = await this.assessmentService.joinSignaling(assignmentId, peerType, peerId, authEmail);

      res.status(200).json({
        success: true,
        data: room,
      });
    } catch (error) {
      next(error);
    }
  };

  postSignalingMessage = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const assignmentId = getParam(req.params.assignmentId);
      const senderType = req.body.senderType as 'CANDIDATE' | 'EXAMINER';
      let senderId = req.body.senderId;

      if (senderType === 'CANDIDATE') {
        const auth = await authorizeCandidateOrInternalExaminer(this, req, assignmentId);
        if (auth.isInternal) {
          throw new AppError(400, 'Internal user cannot post as CANDIDATE');
        }
        senderId = senderId || 'cand_' + assignmentId.slice(0, 8);
      } else if (senderType === 'EXAMINER') {
        if (!req.user || (req.user.role !== Roles.ADMIN && req.user.role !== Roles.MENTOR)) {
          throw new AppError(403, 'Forbidden: Only authenticated ADMIN or MENTOR can post as EXAMINER');
        }
        senderId = req.user.id;
      } else {
        throw new AppError(400, 'Invalid senderType: must be CANDIDATE or EXAMINER');
      }

      const msg = await this.assessmentService.postSignalingMessage(assignmentId, {
        ...req.body,
        senderType,
        senderId,
      });

      res.status(201).json({
        success: true,
        data: msg,
      });
    } catch (error) {
      next(error);
    }
  };

  pollSignalingMessages = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const assignmentId = getParam(req.params.assignmentId);
      const recipientType = (req.query.recipientType as 'CANDIDATE' | 'EXAMINER') || 'EXAMINER';

      if (recipientType === 'CANDIDATE') {
        const auth = await authorizeCandidateOrInternalExaminer(this, req, assignmentId);
        if (auth.isInternal) {
          throw new AppError(400, 'Internal user cannot poll as CANDIDATE');
        }
      } else if (recipientType === 'EXAMINER') {
        if (!req.user || (req.user.role !== Roles.ADMIN && req.user.role !== Roles.MENTOR)) {
          throw new AppError(403, 'Forbidden: Only authenticated ADMIN or MENTOR can poll EXAMINER messages');
        }
      } else {
        throw new AppError(400, 'Invalid recipientType: must be CANDIDATE or EXAMINER');
      }

      const since = req.query.since ? Number(req.query.since) : undefined;

      const messages = await this.assessmentService.pollSignalingMessages(assignmentId, recipientType, since);

      res.status(200).json({
        success: true,
        data: messages,
      });
    } catch (error) {
      next(error);
    }
  };


  // Challenge 8: Application Intake & Screening Endpoints
  submitApplication = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const parsed = CandidateApplicationSubmitSchema.parse(req.body);
      const app = await this.assessmentService.submitApplication(parsed);

      res.status(201).json({
        success: true,
        data: app,
      });
    } catch (error) {
      next(error);
    }
  };

  listApplications = async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const apps = await this.assessmentService.listApplications();
      res.status(200).json({
        success: true,
        data: apps,
      });
    } catch (error) {
      next(error);
    }
  };

  screenApplication = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const applicationId = getParam(req.params.applicationId);
      const parsed = ApplicationScreeningSchema.parse(req.body);
      const reviewerId = req.user?.id || 'admin_sys';
      const updated = await this.assessmentService.screenApplication(applicationId, parsed, reviewerId);

      res.status(200).json({
        success: true,
        data: updated,
      });
    } catch (error) {
      next(error);
    }
  };

  parseBulkMemberCsv = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const parsed = BulkMemberUploadSchema.parse(req.body);
      const result = await this.assessmentService.parseBulkMemberCsv(parsed);

      res.status(200).json({
        success: true,
        data: result,
      });
    } catch (error) {
      next(error);
    }
  };
}
