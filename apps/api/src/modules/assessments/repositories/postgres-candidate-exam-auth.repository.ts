import { prisma } from '../../../infrastructure/database/prisma.service.js';
import crypto from 'node:crypto';

export interface CandidateExamEntryInput {
  email: string;
  assessmentId: string;
}

export class PostgresCandidateExamAuthRepository {
  private prisma = prisma;

  static hashSecret(secret: string): string {
    return crypto.createHash('sha256').update(secret.trim()).digest('hex');
  }

  // 1. Admin/Mentor Shortlists application and schedules assessment window
  async shortlistAndScheduleExam(data: {
    applicationId: string;
    assessmentId: string;
    startsAt: Date;
    expiresAt: Date;
    assignedBy: string;
  }) {
    return this.prisma.$transaction(async (tx) => {
      // Mark application as SHORTLISTED
      await tx.applications.update({
        where: { id: data.applicationId },
        data: {
          status: 'SHORTLISTED',
          reviewed_by: data.assignedBy,
          reviewed_at: new Date(),
          updated_at: new Date(),
        },
      });

      // Assign / schedule the exam for candidate's application
      const assignment = await tx.assessment_assignments.upsert({
        where: {
          assessment_id_application_id: {
            assessment_id: data.assessmentId,
            application_id: data.applicationId,
          },
        },
        update: {
          status: 'INVITED',
          starts_at: data.startsAt,
          expires_at: data.expiresAt,
          assigned_by: data.assignedBy,
        },
        create: {
          assessment_id: data.assessmentId,
          application_id: data.applicationId,
          status: 'INVITED',
          starts_at: data.startsAt,
          expires_at: data.expiresAt,
          assigned_by: data.assignedBy,
        },
        include: {
          applications: {
            include: {
              candidates: true,
            },
          },
          assessments: true,
        },
      });

      return assignment;
    });
  }

  // 2. Candidate Enters Exam Room using Registered Email
  // Enforces:
  // - Candidate must be shortlisted and assigned to this assessment
  // - Exam schedule window (starts_at <= now <= expires_at)
  // - SINGLE-SCREEN CONCURRENCY LOCK: Revokes any previous active session so candidate can only be active on ONE screen
  async enterExamWithEmail(input: CandidateExamEntryInput) {
    const candidate = await this.prisma.candidates.findUnique({
      where: { email: input.email.toLowerCase().trim() },
    });

    if (!candidate) {
      throw new Error('No candidate application found with this registered email');
    }

    // Find active assignment for this candidate and assessment
    const assignment = await this.prisma.assessment_assignments.findFirst({
      where: {
        assessment_id: input.assessmentId,
        applications: {
          candidate_id: candidate.id,
          status: 'SHORTLISTED',
        },
      },
      include: {
        assessments: true,
        applications: true,
      },
    });

    if (!assignment) {
      throw new Error('You are not shortlisted or scheduled for this assessment');
    }

    // Check Exam Time Window
    const now = new Date();
    if (assignment.starts_at && now < assignment.starts_at) {
      throw new Error(`Exam has not started yet. Starts at: ${assignment.starts_at.toISOString()}`);
    }
    if (assignment.expires_at && now > assignment.expires_at) {
      throw new Error('Exam window has closed/expired');
    }

    // Single-Screen Concurrency Enforcement:
    // Revoke any previous active session so exam is strictly limited to 1 screen/tab
    await this.prisma.candidate_portal_sessions.updateMany({
      where: {
        assessment_assignment_id: assignment.id,
        revoked_at: null,
      },
      data: {
        revoked_at: new Date(),
      },
    });

    // Create a new fresh single-screen portal session
    const sessionToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = PostgresCandidateExamAuthRepository.hashSecret(sessionToken);
    const expiresAt = assignment.expires_at || new Date(Date.now() + 4 * 60 * 60 * 1000);

    const session = await this.prisma.candidate_portal_sessions.create({
      data: {
        assessment_assignment_id: assignment.id,
        token_hash: tokenHash,
        expires_at: expiresAt,
      },
    });

    return {
      sessionToken,
      candidate: {
        id: candidate.id,
        fullName: candidate.full_name,
        email: candidate.email,
      },
      assessment: {
        id: assignment.assessments.id,
        title: assignment.assessments.title,
        durationMinutes: assignment.assessments.duration_minutes,
      },
      assignmentId: assignment.id,
      expiresAt: session.expires_at,
    };
  }

  // 3. Heartbeat & Active Session Validation (Blocks multi-device / multi-tab)
  async validateActiveExamSession(token: string) {
    const tokenHash = PostgresCandidateExamAuthRepository.hashSecret(token);
    const session = await this.prisma.candidate_portal_sessions.findUnique({
      where: { token_hash: tokenHash },
      include: {
        assessment_assignments: {
          include: {
            applications: {
              include: {
                candidates: true,
              },
            },
            assessments: true,
          },
        },
      },
    });

    if (!session) {
      return { valid: false, reason: 'SESSION_NOT_FOUND' };
    }
    if (session.revoked_at) {
      // Another device or screen logged in with this email!
      return { valid: false, reason: 'SESSION_REVOKED_ANOTHER_SCREEN_ACTIVE' };
    }
    if (new Date() > session.expires_at) {
      return { valid: false, reason: 'SESSION_EXPIRED' };
    }

    // Update last heartbeat
    await this.prisma.candidate_portal_sessions.update({
      where: { id: session.id },
      data: { last_used_at: new Date() },
    });

    return {
      valid: true,
      sessionId: session.id,
      assignmentId: session.assessment_assignment_id,
      candidate: session.assessment_assignments.applications.candidates,
      assessment: session.assessment_assignments.assessments,
    };
  }
}

export const postgresCandidateExamAuthRepository = new PostgresCandidateExamAuthRepository();
