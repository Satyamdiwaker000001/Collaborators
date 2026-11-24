import { prisma } from '../../../infrastructure/database/prisma.service.js';
import crypto from 'node:crypto';

export class PostgresCandidateAccessRepository {
  private prisma = prisma;

  // Generate an 8-character secure alphanumeric exam passcode (e.g. EXAM-7K9A)
  static generatePasscode(): string {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = 'EXAM-';
    for (let i = 0; i < 6; i++) {
      code += chars.charAt(crypto.randomInt(0, chars.length));
    }
    return code;
  }

  // Hash passcode using SHA-256 for secure DB storage
  static hashSecret(secret: string): string {
    return crypto.createHash('sha256').update(secret.trim()).digest('hex');
  }

  // 1. Issue passcode for candidate assignment (No user created)
  async issueAssignmentPasscode(assignmentId: string) {
    const rawPasscode = PostgresCandidateAccessRepository.generatePasscode();
    const passcodeHash = PostgresCandidateAccessRepository.hashSecret(rawPasscode);

    const updated = await this.prisma.assessment_assignments.update({
      where: { id: assignmentId },
      data: {
        access_passcode_hash: passcodeHash,
        invitation_sent_at: new Date(),
        status: 'INVITED',
      },
    });

    return {
      assignmentId: updated.id,
      rawPasscode, // sent via email/invite to candidate
    };
  }

  // 2. Candidate verifies passcode to enter exam room (creates temporary portal session)
  async verifyPasscodeAndCreatePortalSession(data: {
    assignmentId: string;
    passcode: string;
    durationHours?: number;
  }) {
    const assignment = await this.prisma.assessment_assignments.findUnique({
      where: { id: data.assignmentId },
      include: {
        assessments: true,
        applications: {
          include: {
            candidates: true,
          },
        },
      },
    });

    if (!assignment) {
      throw new Error('Assessment assignment not found');
    }

    const providedHash = PostgresCandidateAccessRepository.hashSecret(data.passcode);
    if (!assignment.access_passcode_hash || assignment.access_passcode_hash !== providedHash) {
      throw new Error('Invalid assessment passcode');
    }

    if (assignment.expires_at && new Date() > assignment.expires_at) {
      throw new Error('Assessment link/passcode has expired');
    }

    // Generate lightweight portal session token
    const sessionToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = PostgresCandidateAccessRepository.hashSecret(sessionToken);
    const expiresAt = new Date(Date.now() + (data.durationHours ?? 4) * 60 * 60 * 1000);

    const session = await this.prisma.candidate_portal_sessions.create({
      data: {
        assessment_assignment_id: assignment.id,
        token_hash: tokenHash,
        expires_at: expiresAt,
      },
    });

    return {
      sessionToken, // Temporary bearer token strictly for assessment exam session
      candidate: {
        id: assignment.applications.candidates.id,
        fullName: assignment.applications.candidates.full_name,
        email: assignment.applications.candidates.email,
      },
      assessment: {
        id: assignment.assessments.id,
        title: assignment.assessments.title,
        durationMinutes: assignment.assessments.duration_minutes,
      },
      expiresAt: session.expires_at,
    };
  }

  // 3. Authenticate candidate requests using the portal session token
  async validatePortalToken(token: string) {
    const tokenHash = PostgresCandidateAccessRepository.hashSecret(token);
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
          },
        },
      },
    });

    if (!session || session.revoked_at || new Date() > session.expires_at) {
      return null;
    }

    // Touch last_used_at
    await this.prisma.candidate_portal_sessions.update({
      where: { id: session.id },
      data: { last_used_at: new Date() },
    });

    return {
      sessionId: session.id,
      assignmentId: session.assessment_assignment_id,
      candidateId: session.assessment_assignments.applications.candidates.id,
      candidateEmail: session.assessment_assignments.applications.candidates.email,
      candidateName: session.assessment_assignments.applications.candidates.full_name,
    };
  }
}

export const postgresCandidateAccessRepository = new PostgresCandidateAccessRepository();
