import { defaultCandidateSessionService, CandidateSessionService } from "../../../common/auth/candidate-session.service.js";
import { defaultCacheService } from '../../../infrastructure/cache/cache.service.js';
import { randomBytes, randomUUID } from 'node:crypto';
import { AppError } from '../../../utils/app-error.js';
import { SpreadsheetExporter } from '../utils/spreadsheet-exporter.js';
import { NativeXlsxBuilder } from '../utils/xlsx-builder.js';
import type { AccountProvisioningManager } from '../../../common/auth/provisioning.manager.js';
import { Roles } from '../../../common/auth/roles.js';
import { prisma } from '../../../infrastructure/database/prisma.service.js';
import {
  type IQuestionScoringStrategy,
  ConfigurableQuestionScoringStrategy,
} from './question-scoring-strategy.js';
import {
  type WebRtcSignalingCoordinator,
  defaultSignalingCoordinator,
  type SignalingMessage,
} from './webrtc-signaling.service.js';
import type {
  CandidateApplication,
  ApplicationStatus,
} from '../domain/recruitment.types.js';
import { ApplicationStatuses } from '../domain/recruitment.types.js';
import type {
  CandidateApplicationSubmitDto,
  ApplicationScreeningDto,
  BulkMemberUploadDto,
} from '../dto/recruitment.schemas.js';
import type { IAssessmentRepository } from '../repositories/assessment-repository.interface.js';
import {
  type Assessment,
  type AdminAssessmentDetail,
  type CandidateExamView,
  type AssessmentAssignment,
  type InvigilationSession,
  type AssessmentSubmission,
  type CandidateResultView,
  type QuestionEvaluationDetail,
  AssessmentStatuses,
  AssignmentStatuses,
  InvigilationStatuses,
  QuestionTypes,
} from '../domain/assessment.types.js';
import type {
  CreateAssessmentDto,
  UpdateAssessmentDto,
  UploadQuestionPaperDto,
  AssessmentQuestionInputDto,
  AssignAssessmentDto,
  CandidatePortalLoginDto,
  InvigilationHeartbeatDto,
  SubmitExamDto,
  SelectTopCandidatesDto,
  FinalRecruitDto,
} from '../dto/assessment.schemas.js';

export class AssessmentService {
  constructor(
    private readonly assessmentRepository: IAssessmentRepository,
    private readonly scoringStrategy: IQuestionScoringStrategy = new ConfigurableQuestionScoringStrategy(),
    private readonly signalingCoordinator: WebRtcSignalingCoordinator = defaultSignalingCoordinator,
    private readonly provisioningManager?: AccountProvisioningManager,
  ) {}

  /**
   * Method B: Manual Assessment Designer creation
   */
  async createAssessment(dto: CreateAssessmentDto, adminId: string): Promise<Assessment> {
    const totalMarks = this.calculateTotalMarks(dto.questions);

    const questionsWithOrder = dto.questions.map((q, idx) => ({
      ...q,
      order: q.order ?? idx + 1,
    }));

    const assessment = await this.assessmentRepository.create(
      {
        title: dto.title,
        description: dto.description || null,
        instructions: dto.instructions || null,
        durationMinutes: dto.durationMinutes,
        totalMarks,
        passingPercentage: dto.passingPercentage,
        status: AssessmentStatuses.DRAFT,
        questionCount: dto.questions.length,
        createdById: adminId,
      },
      questionsWithOrder,
    );

    return assessment;
  }

  /**
   * Method A: Upload Existing Question Paper & convert to editable structured draft
   */
  async uploadQuestionPaper(dto: UploadQuestionPaperDto, adminId: string): Promise<AdminAssessmentDetail> {
    const parsedQuestions = this.parseQuestionPaperContent(dto.rawContent, dto.format);

    if (parsedQuestions.length === 0) {
      throw new AppError(400, 'Unable to extract valid structured questions from uploaded content');
    }

    const totalMarks = this.calculateTotalMarks(parsedQuestions);

    const questionsWithOrder = parsedQuestions.map((q, idx) => ({
      ...q,
      order: q.order ?? idx + 1,
    }));

    const assessment = await this.assessmentRepository.create(
      {
        title: dto.title,
        description: dto.description || null,
        instructions: dto.instructions || null,
        durationMinutes: dto.durationMinutes,
        totalMarks,
        passingPercentage: dto.passingPercentage,
        status: AssessmentStatuses.DRAFT,
        questionCount: parsedQuestions.length,
        createdById: adminId,
      },
      questionsWithOrder,
    );

    const detail = await this.assessmentRepository.getAdminDetail(assessment.id);
    if (!detail) {
      throw new AppError(500, 'Failed to retrieve parsed assessment detail');
    }

    return detail;
  }

  async listAssessments(): Promise<Assessment[]> {
    return this.assessmentRepository.findMany();
  }

  async getAdminDetail(id: string): Promise<AdminAssessmentDetail> {
    const detail = await this.assessmentRepository.getAdminDetail(id);
    if (!detail) {
      throw new AppError(404, 'Assessment not found');
    }
    return detail;
  }

  async getCandidateExamView(id: string): Promise<CandidateExamView> {
    const view = await this.assessmentRepository.getCandidateView(id);
    if (!view) {
      throw new AppError(404, 'Assessment is not available or not yet published');
    }
    return view;
  }

  async updateAssessment(id: string, dto: UpdateAssessmentDto): Promise<AdminAssessmentDetail> {
    const existing = await this.assessmentRepository.findById(id);
    if (!existing) {
      throw new AppError(404, 'Assessment not found');
    }

    if (existing.status === AssessmentStatuses.PUBLISHED) {
      throw new AppError(400, 'Cannot modify an already published assessment');
    }

    if (dto.questions) {
      const questionsWithOrder = dto.questions.map((q, idx) => ({
        ...q,
        order: q.order ?? idx + 1,
      }));
      await this.assessmentRepository.replaceQuestions(id, questionsWithOrder);
    }

    await this.assessmentRepository.update(id, {
      title: dto.title ?? existing.title,
      description: dto.description ?? existing.description,
      instructions: dto.instructions ?? existing.instructions,
      durationMinutes: dto.durationMinutes ?? existing.durationMinutes,
      passingPercentage: dto.passingPercentage ?? existing.passingPercentage,
    });

    return this.getAdminDetail(id);
  }

  async publishAssessment(id: string): Promise<Assessment> {
    const existing = await this.assessmentRepository.findById(id);
    if (!existing) {
      throw new AppError(404, 'Assessment not found');
    }

    if (existing.status === AssessmentStatuses.PUBLISHED) {
      return existing;
    }

    const detail = await this.assessmentRepository.getAdminDetail(id);
    if (!detail || detail.questions.length === 0) {
      throw new AppError(400, 'Cannot publish assessment without questions');
    }

    // Verify all questions have positive marks and at least 1 correct answer configured
    for (const q of detail.questions) {
      if (q.weightage <= 0) {
        throw new AppError(400, `Question "${q.questionText}" has invalid weightage`);
      }
      if (!q.correctOptionIds || q.correctOptionIds.length === 0) {
        throw new AppError(400, `Question "${q.questionText}" must have at least one correct option configured`);
      }
    }

    const published = await this.assessmentRepository.publish(id);
    if (!published) {
      throw new AppError(500, 'Failed to publish assessment');
    }

    return published;
  }

  // -------------------------------------------------------------
  // Challenge 3: Assessment Assignment
  // -------------------------------------------------------------
  async assignAssessment(dto: AssignAssessmentDto, adminId: string): Promise<AssessmentAssignment> {
    const assessment = await this.assessmentRepository.findById(dto.assessmentId);
    if (!assessment) {
      throw new AppError(404, 'Assessment not found');
    }

    if (assessment.status !== AssessmentStatuses.PUBLISHED) {
      throw new AppError(400, 'Cannot assign an unpublished or draft assessment');
    }

    // 0a. Existing Member Rule: Existing system members cannot be assigned or take exams again
    const existingMember = await prisma.public_users.findFirst({
      where: {
        email: { equals: dto.candidateEmail.trim(), mode: 'insensitive' },
      },
      select: { id: true, role: true },
    });
    if (existingMember) {
      throw new AppError(
        409,
        `Existing member prohibited: ${dto.candidateEmail} is already a registered member (${existingMember.role}) and cannot take the exam again.`,
      );
    }

    // 0b. Ended Drive Rule: Ended/closed drives cannot be repeated or assigned
    const candidateLatestApp = await prisma.applications.findFirst({
      where: {
        candidates: {
          email: { equals: dto.candidateEmail.trim(), mode: 'insensitive' },
        },
      },
      include: { recruitment_drives: true },
      orderBy: { submitted_at: 'desc' },
    });
    if (
      candidateLatestApp?.recruitment_drives &&
      (candidateLatestApp.recruitment_drives.status === 'CLOSED' ||
        candidateLatestApp.recruitment_drives.status === 'ARCHIVED')
    ) {
      throw new AppError(
        409,
        `Ended drive prohibited: Recruitment drive "${candidateLatestApp.recruitment_drives.name}" has ended and cannot be repeated.`,
      );
    }

    // 1. Strict Exam Repeat Prevention: Candidate can never be assigned or repeat the same exam
    const existing = await this.assessmentRepository.findAssignmentByEmailAndAssessment(
      dto.candidateEmail,
      dto.assessmentId,
    );
    if (existing) {
      throw new AppError(409, `Exam repeat prohibited: Candidate ${dto.candidateEmail} has already been assigned this exam.`);
    }

    const pgExisting = await prisma.assessment_assignments.findFirst({
      where: {
        assessment_id: dto.assessmentId,
        applications: {
          candidates: {
            email: { equals: dto.candidateEmail.trim(), mode: 'insensitive' },
          },
        },
      },
    });
    if (pgExisting) {
      throw new AppError(409, `Exam repeat prohibited: Candidate ${dto.candidateEmail} already has an existing attempt or assignment for this exam.`);
    }

    // 2. Strict Clock Time Rule: A candidate cannot have multiple exams active at the same clock time
    const concurrentActive = await prisma.assessment_assignments.findMany({
      where: {
        applications: {
          candidates: {
            email: { equals: dto.candidateEmail.trim(), mode: 'insensitive' },
          },
        },
        status: 'IN_PROGRESS',
      },
    });
    if (concurrentActive.length > 0) {
      throw new AppError(409, `Clock time collision: Candidate ${dto.candidateEmail} currently has another active exam in progress. Only one exam can be taken at a given time.`);
    }

    // Generate secure email-bound 8-character alphanumeric passcode & mirror to Redis OTK store
    const accessPasscode = randomBytes(4).toString('hex').toUpperCase();
    const normalizedEmail = dto.candidateEmail.toLowerCase().trim();
    void defaultCacheService.set(
      `otk:exam-passkey:${normalizedEmail}:${accessPasscode}`,
      { assessmentId: dto.assessmentId, email: normalizedEmail, createdAt: Date.now() },
      24 * 60 * 60, // 24-hour TTL
    );

    const assignment = await this.assessmentRepository.createAssignment({
      assessmentId: dto.assessmentId,
      candidateEmail: dto.candidateEmail.toLowerCase().trim(),
      candidateName: dto.candidateName.trim(),
      status: AssignmentStatuses.ASSIGNED,
      accessPasscode,
      assignedById: adminId,
    });

    // Automatically synchronize PostgreSQL candidate application status to ASSESSMENT_PENDING
    try {
      const candidateApp = await prisma.applications.findFirst({
        where: {
          candidates: {
            email: { equals: dto.candidateEmail.trim(), mode: 'insensitive' },
          },
        },
        orderBy: { submitted_at: 'desc' },
      });

      if (candidateApp) {
        await prisma.applications.update({
          where: { id: candidateApp.id },
          data: {
            status: 'ASSESSMENT_PENDING',
            updated_at: new Date(),
          },
        });

        // Ensure assessment exists in prisma.assessments and assignment is recorded in PostgreSQL
        let dbAssessment = await prisma.assessments.findUnique({
          where: { id: dto.assessmentId },
        });
        if (!dbAssessment) {
          dbAssessment = await prisma.assessments.create({
            data: {
              id: assessment.id,
              title: assessment.title,
              duration_minutes: assessment.durationMinutes,
              passing_percentage: assessment.passingPercentage,
              total_marks: assessment.totalMarks.toString(),
              status: 'PUBLISHED',
              created_by: adminId || '10000000-0000-0000-0000-000000000001',
            },
          }).catch(() => null);
        }

        if (dbAssessment) {
          await prisma.assessment_assignments.upsert({
            where: {
              assessment_id_application_id: {
                assessment_id: dbAssessment.id,
                application_id: candidateApp.id,
              },
            },
            create: {
              id: assignment.id,
              assessment_id: dbAssessment.id,
              application_id: candidateApp.id,
              assigned_by: adminId || '10000000-0000-0000-0000-000000000001',
              status: 'INVITED',
              access_passcode_hash: accessPasscode,
            },
            update: {
              access_passcode_hash: accessPasscode,
              status: 'INVITED',
            },
          }).catch(() => null);
        }
      }
    } catch (syncErr) {
      console.warn('[Sync] Could not update application status to ASSESSMENT_PENDING:', syncErr);
    }

    return assignment;
  }

  async bulkAssignAssessment(
    dto: {
      assessmentId: string;
      driveId?: string | undefined;
      candidates?: Array<{ candidateEmail: string; candidateName: string }> | undefined;
    },
    adminId: string,
  ): Promise<{
    totalRequested: number;
    assignedCount: number;
    skippedCount: number;
    assigned: AssessmentAssignment[];
    skipped: Array<{ candidateEmail: string; candidateName: string; reason: string }>;
  }> {
    let targetCandidates = dto.candidates ? [...dto.candidates] : [];

    if (targetCandidates.length === 0 && dto.driveId) {
      const applications = await prisma.applications.findMany({
        where: {
          drive_id: dto.driveId,
          status: { in: ['SHORTLISTED', 'ASSESSMENT_PENDING', 'ASSESSMENT_COMPLETED'] },
        },
        include: { candidates: true },
        orderBy: { submitted_at: 'desc' },
      });

      targetCandidates = applications.map((app) => ({
        candidateEmail: app.candidates.email,
        candidateName: app.candidates.full_name,
      }));
    }

    // Deduplicate by normalized email
    const uniqueByEmail = new Map<string, { candidateEmail: string; candidateName: string }>();
    for (const c of targetCandidates) {
      const email = c.candidateEmail.toLowerCase().trim();
      if (email && !uniqueByEmail.has(email)) {
        uniqueByEmail.set(email, {
          candidateEmail: email,
          candidateName: c.candidateName.trim() || email.split('@')[0] || 'Candidate',
        });
      }
    }

    const assigned: AssessmentAssignment[] = [];
    const skipped: Array<{ candidateEmail: string; candidateName: string; reason: string }> = [];

    for (const candidate of uniqueByEmail.values()) {
      try {
        const res = await this.assignAssessment(
          {
            assessmentId: dto.assessmentId,
            candidateEmail: candidate.candidateEmail,
            candidateName: candidate.candidateName,
          },
          adminId,
        );
        assigned.push(res);
      } catch (err: any) {
        skipped.push({
          candidateEmail: candidate.candidateEmail,
          candidateName: candidate.candidateName,
          reason: err?.message || 'Already assigned or ineligible',
        });
      }
    }

    return {
      totalRequested: uniqueByEmail.size,
      assignedCount: assigned.length,
      skippedCount: skipped.length,
      assigned,
      skipped,
    };
  }

  async listAssignments(assessmentId?: string): Promise<AssessmentAssignment[]> {
    if (assessmentId) {
      return this.assessmentRepository.findAssignmentsByAssessment(assessmentId);
    }
    return this.assessmentRepository.listAllAssignments();
  }

  async findAssignmentById(assignmentId: string): Promise<AssessmentAssignment | null> {
    return this.assessmentRepository.findAssignmentById(assignmentId);
  }

  async cancelAssignment(assignmentId: string): Promise<AssessmentAssignment> {
    const assignment = await this.assessmentRepository.findAssignmentById(assignmentId);
    if (!assignment) {
      throw AppError.notFound('Assessment assignment not found');
    }

    const updated = await this.assessmentRepository.cancelAssignment(assignmentId);
    if (!updated) {
      throw AppError.notFound('Assessment assignment could not be cancelled');
    }

    // Invalidate all active candidate sessions for this assignment immediately
    defaultCandidateSessionService.revokeAssignmentSessions(assignmentId);

    // End any invigilation session
    const invigilation = await this.assessmentRepository.findInvigilationSessionByAssignment(assignmentId);
    if (invigilation) {
      invigilation.status = InvigilationStatuses.COMPLETED;
    }

    return updated;
  }

  // -------------------------------------------------------------
  // Challenge 3: Candidate Exam Portal & Identity Verification
  // -------------------------------------------------------------
  async verifyCandidateAccess(dto: CandidatePortalLoginDto): Promise<CandidateExamView> {
    const existingMember = await prisma.public_users.findFirst({
      where: {
        email: { equals: dto.candidateEmail.trim(), mode: 'insensitive' },
      },
      select: { id: true, role: true },
    });
    if (existingMember) {
      throw new AppError(
        403,
        `Access denied: ${dto.candidateEmail} is already a registered member (${existingMember.role}) and cannot take assessments.`,
      );
    }

    const assignments = await this.assessmentRepository.listAllAssignments();
    let assignment = assignments.find(
      (a) =>
        a.candidateEmail.toLowerCase() === dto.candidateEmail.toLowerCase().trim() &&
        a.accessPasscode === dto.accessPasscode.trim(),
    );

    // Fallback: If in-memory assignment was not found (e.g. server restart), search PostgreSQL
    if (!assignment) {
      const pgAssignment = await prisma.assessment_assignments.findFirst({
        where: {
          applications: {
            candidates: {
              email: { equals: dto.candidateEmail.trim(), mode: 'insensitive' },
            },
          },
          OR: [
            { access_passcode_hash: dto.accessPasscode.trim() },
            { access_passcode_hash: { equals: dto.accessPasscode.trim(), mode: 'insensitive' } },
          ],
        },
        include: {
          applications: {
            include: { candidates: true },
          },
          assessments: true,
        },
      });

      if (pgAssignment) {
        const cand = pgAssignment.applications.candidates;
        assignment = await this.assessmentRepository.createAssignment({
          assessmentId: pgAssignment.assessment_id,
          candidateEmail: cand.email,
          candidateName: cand.full_name,
          status: AssignmentStatuses.ASSIGNED,
          accessPasscode: dto.accessPasscode.trim(),
          assignedById: pgAssignment.assigned_by,
        });
      }
    }

    if (!assignment) {
      throw new AppError(401, 'Invalid email or assessment access passcode');
    }

    if (
      assignment.status === AssignmentStatuses.SUBMITTED ||
      assignment.status === AssignmentStatuses.EVALUATED
    ) {
      throw new AppError(403, 'This exam has already been submitted and completed. Repeat exams are strictly prohibited.');
    }

    // Strict Clock Time Rule: Only one exam can be taken at a given clock time
    const concurrentActiveExam = await prisma.assessment_assignments.findFirst({
      where: {
        id: { not: assignment.id },
        applications: {
          candidates: {
            email: { equals: dto.candidateEmail.trim(), mode: 'insensitive' },
          },
        },
        status: 'IN_PROGRESS',
      },
      include: { assessments: true },
    });
    if (concurrentActiveExam) {
      const activeTitle = (concurrentActiveExam as any).assessments?.title || 'Active Exam';
      throw new AppError(403, `Clock time collision: You currently have another exam (${activeTitle}) in progress at this clock time. Only one exam can be taken at a time.`);
    }

    if (
      assignment.status === AssignmentStatuses.CANCELLED ||
      assignment.status === AssignmentStatuses.REVOKED
    ) {
      throw new AppError(403, `This assessment assignment has been ${assignment.status.toLowerCase()}`);
    }

    if (assignment.status === AssignmentStatuses.EXPIRED) {
      throw new AppError(403, 'This assessment assignment has expired');
    }

    const candidateView = await this.assessmentRepository.getCandidateView(assignment.assessmentId);
    if (!candidateView) {
      throw new AppError(404, 'Assigned assessment is not available');
    }

    // Mark as in-progress upon verified portal access
    const now = new Date();
    await this.assessmentRepository.updateAssignmentStatus(
      assignment.id,
      AssignmentStatuses.IN_PROGRESS,
      assignment.startedAt || now,
    );

    // Ensure invigilation session exists
    let invigilation = await this.assessmentRepository.findInvigilationSessionByAssignment(assignment.id);
    if (!invigilation) {
      await this.assessmentRepository.createInvigilationSession({
        assignmentId: assignment.id,
        candidateEmail: assignment.candidateEmail,
        cameraStatus: 'GRANTED',
        status: InvigilationStatuses.ACTIVE,
        violationCount: 0,
        violationNotes: [],
      });
    }

    const sessionToken = defaultCandidateSessionService.createSessionToken({
      assignmentId: assignment.id,
      assessmentId: assignment.assessmentId,
      candidateEmail: assignment.candidateEmail,
      candidateName: assignment.candidateName,
    });

    // Enrich with recruitment drive name & target role when linked to an application
    let driveName: string | undefined;
    let targetRole = 'Developer';
    try {
      const dbAssign = await prisma.assessment_assignments.findUnique({
        where: { id: assignment.id },
        include: {
          applications: {
            include: {
              recruitment_drives: { select: { name: true, description: true } },
            },
          },
        },
      });
      if (dbAssign?.applications?.recruitment_drives?.name) {
        driveName = dbAssign.applications.recruitment_drives.name;
      }
    } catch {
      // Fallback gracefully if running with in-memory repository
    }

    return {
      ...candidateView,
      assignmentId: assignment.id,
      candidateEmail: assignment.candidateEmail,
      candidateName: assignment.candidateName,
      ...(driveName ? { driveName } : {}),
      targetRole,
      startedAt: assignment.startedAt ? assignment.startedAt.toISOString() : now.toISOString(),
      sessionToken,
    };
  }

  // -------------------------------------------------------------
  // Challenge 3: Surveillance & Live Invigilation Heartbeat
  // -------------------------------------------------------------
  async recordInvigilationHeartbeat(
    assignmentId: string,
    dto: InvigilationHeartbeatDto,
  ): Promise<InvigilationSession> {
    const session = await this.assessmentRepository.updateInvigilationHeartbeat(
      assignmentId,
      dto.cameraStatus,
      dto.violationNote,
    );

    if (!session) {
      throw new AppError(404, 'Invigilation session not found for this assignment');
    }

    return session;
  }

  async listActiveInvigilation(): Promise<InvigilationSession[]> {
    return this.assessmentRepository.listActiveInvigilationSessions();
  }

  private calculateTotalMarks(questions: AssessmentQuestionInputDto[]): number {
    const total = questions.reduce((sum, q) => sum + q.weightage, 0);
    return Math.round(total * 100) / 100;
  }

  private parseQuestionPaperContent(rawContent: string, format: 'json' | 'structured_text' | 'csv'): AssessmentQuestionInputDto[] {
    if (format === 'json') {
      try {
        const parsed = JSON.parse(rawContent);
        // Supports either { sections: [...] } or direct questions array
        let rawQuestions: any[] = [];
        if (Array.isArray(parsed)) {
          rawQuestions = parsed;
        } else if (parsed && Array.isArray(parsed.questions)) {
          rawQuestions = parsed.questions;
        } else if (parsed && Array.isArray(parsed.sections)) {
          for (const sec of parsed.sections) {
            const secTitle = sec.title || 'General Section';
            if (Array.isArray(sec.questions)) {
              for (const q of sec.questions) {
                rawQuestions.push({ ...q, sectionTitle: secTitle });
              }
            }
          }
        }

        if (rawQuestions.length > 0) {
          return rawQuestions.map((item, idx) => ({
            questionText: String(item.questionText || item.question || item.prompt || `Question ${idx + 1}`),
            sectionTitle: item.sectionTitle || item.section || undefined,
            questionType: item.questionType === QuestionTypes.MULTIPLE_CHOICE ? QuestionTypes.MULTIPLE_CHOICE : QuestionTypes.SINGLE_CHOICE,
            options: (item.options || []).map((opt: any, oIdx: number) => ({
              id: String(opt.id || String.fromCharCode(65 + oIdx)),
              text: String(opt.text || opt),
            })),
            order: idx + 1,
            weightage: Number(item.weightage || item.marks || item.positiveMarks || 1),
            negativeMarks: Number(item.negativeMarks || 0),
            timeLimitSeconds: item.timeLimitSeconds || item.perQuestionTimeSeconds || undefined,
            correctOptionIds: Array.isArray(item.correctOptionIds)
              ? item.correctOptionIds.map(String)
              : [String(item.correctOptionId || item.correctAnswer || 'A')],
          }));
        }
      } catch (err) {
        throw new AppError(400, 'Invalid JSON format in uploaded question paper');
      }
    }

    if (format === 'csv') {
      try {
        const lines = rawContent.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
        if (lines.length < 2) {
          throw new AppError(400, 'CSV must have a header row and at least 1 question row');
        }
        // Header format: prompt, optionA, optionB, optionC, optionD, correctAnswer, positiveMarks, negativeMarks, timeSeconds, section
        const header = lines[0]!.toLowerCase().split(',').map((h) => h.trim().replace(/^"|"$/g, ''));
        const promptIdx = header.findIndex((h) => h.includes('prompt') || h.includes('question'));
        const optAIdx = header.findIndex((h) => h.includes('optiona') || h === 'a');
        const optBIdx = header.findIndex((h) => h.includes('optionb') || h === 'b');
        const optCIdx = header.findIndex((h) => h.includes('optionc') || h === 'c');
        const optDIdx = header.findIndex((h) => h.includes('optiond') || h === 'd');
        const correctIdx = header.findIndex((h) => h.includes('correct') || h.includes('answer'));
        const posMarksIdx = header.findIndex((h) => h.includes('positive') || h.includes('marks') || h.includes('weight'));
        const negMarksIdx = header.findIndex((h) => h.includes('negative'));
        const timeIdx = header.findIndex((h) => h.includes('time'));
        const secIdx = header.findIndex((h) => h.includes('section'));

        const questions: AssessmentQuestionInputDto[] = [];
        for (let i = 1; i < lines.length; i++) {
          const cols = lines[i]!.split(',').map((c) => c.trim().replace(/^"|"$/g, ''));
          const prompt = cols[promptIdx >= 0 ? promptIdx : 0] || `Question ${i}`;
          const options = [
            { id: 'A', text: cols[optAIdx >= 0 ? optAIdx : 1] || 'Option A' },
            { id: 'B', text: cols[optBIdx >= 0 ? optBIdx : 2] || 'Option B' },
          ];
          if (optCIdx >= 0 && cols[optCIdx]) options.push({ id: 'C', text: cols[optCIdx]! });
          if (optDIdx >= 0 && cols[optDIdx]) options.push({ id: 'D', text: cols[optDIdx]! });

          const correct = cols[correctIdx >= 0 ? correctIdx : 5] || 'A';
          const pos = parseFloat(cols[posMarksIdx >= 0 ? posMarksIdx : 6] || '1') || 1;
          const neg = parseFloat(cols[negMarksIdx >= 0 ? negMarksIdx : 7] || '0') || 0;
          const time = parseInt(cols[timeIdx >= 0 ? timeIdx : 8] || '0', 10) || undefined;
          const section = cols[secIdx >= 0 ? secIdx : 9] || undefined;

          questions.push({
            questionText: prompt,
            sectionTitle: section,
            questionType: QuestionTypes.SINGLE_CHOICE,
            options,
            order: i,
            weightage: pos,
            negativeMarks: neg,
            timeLimitSeconds: time,
            correctOptionIds: [correct.toUpperCase()],
          });
        }
        return questions;
      } catch (err: any) {
        throw new AppError(400, `CSV parse error: ${err.message}`);
      }
    }

    const lines = rawContent.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    const questions: AssessmentQuestionInputDto[] = [];
    let currentQ: Partial<AssessmentQuestionInputDto> | null = null;
    let currentOptions: { id: string; text: string }[] = [];

    const flushCurrent = () => {
      if (currentQ && currentQ.questionText && currentOptions.length >= 2) {
        questions.push({
          questionText: currentQ.questionText,
          sectionTitle: currentQ.sectionTitle,
          questionType: (currentQ.correctOptionIds?.length ?? 1) > 1 ? QuestionTypes.MULTIPLE_CHOICE : QuestionTypes.SINGLE_CHOICE,
          options: currentOptions,
          order: questions.length + 1,
          weightage: currentQ.weightage && currentQ.weightage > 0 ? currentQ.weightage : 1,
          negativeMarks: currentQ.negativeMarks ?? 0,
          timeLimitSeconds: currentQ.timeLimitSeconds,
          correctOptionIds:
            currentQ.correctOptionIds && currentQ.correctOptionIds.length > 0
              ? currentQ.correctOptionIds
              : currentOptions[0]
              ? [currentOptions[0].id]
              : ['A'],
        });
      }
      currentQ = null;
      currentOptions = [];
    };

    for (const line of lines) {
      if (/^(Q\d*:|Question \d*:)/i.test(line)) {
        flushCurrent();
        currentQ = {
          questionText: line.replace(/^(Q\d*:|Question \d*:)/i, '').trim(),
          weightage: 1,
          negativeMarks: 0,
          correctOptionIds: [],
        };
      } else if (/^Section:\s*/i.test(line)) {
        if (currentQ) {
          currentQ.sectionTitle = line.replace(/^Section:\s*/i, '').trim();
        }
      } else if (/^([A-D]\)|\([A-D]\)|[A-D]\.)\s+/i.test(line)) {
        const optionId = line.charAt(0).toUpperCase();
        const text = line.replace(/^([A-D]\)|\([A-D]\)|[A-D]\.)\s+/i, '').trim();
        currentOptions.push({ id: optionId, text });
      } else if (/^(Correct|Answer):\s*/i.test(line)) {
        const ansPart = line.replace(/^(Correct|Answer):\s*/i, '').trim().toUpperCase();
        const ansList = ansPart.split(/[,;\s]+/).filter(Boolean);
        if (currentQ) {
          currentQ.correctOptionIds = ansList;
        }
      } else if (/^Marks:\s*/i.test(line)) {
        const marks = parseFloat(line.replace(/^Marks:\s*/i, '').trim());
        if (currentQ && !isNaN(marks) && marks > 0) {
          currentQ.weightage = marks;
        }
      } else if (/^Negative:\s*/i.test(line)) {
        const neg = parseFloat(line.replace(/^Negative:\s*/i, '').trim());
        if (currentQ && !isNaN(neg) && neg >= 0) {
          currentQ.negativeMarks = neg;
        }
      } else if (/^Time:\s*/i.test(line)) {
        const time = parseInt(line.replace(/^Time:\s*/i, '').trim(), 10);
        if (currentQ && !isNaN(time) && time > 0) {
          currentQ.timeLimitSeconds = time;
        }
      }
    }
    flushCurrent();

    return questions;
  }

  // -------------------------------------------------------------
  // Challenge 4, 5, 6: Assessment Submission, Objective Evaluation & Merit
  // -------------------------------------------------------------
  async submitExam(assignmentId: string, dto: SubmitExamDto): Promise<CandidateResultView> {
    const assignment = await this.assessmentRepository.findAssignmentById(assignmentId);
    if (!assignment) {
      throw AppError.notFound('Assessment assignment not found');
    }

    if (assignment.status === AssignmentStatuses.SUBMITTED || assignment.status === AssignmentStatuses.EVALUATED) {
      throw AppError.conflict('Assessment has already been submitted for this assignment');
    }

    const assessment = await this.assessmentRepository.findById(assignment.assessmentId);
    if (!assessment) {
      throw AppError.notFound('Associated assessment not found');
    }

    const adminDetail = await this.assessmentRepository.getAdminDetail(assignment.assessmentId);
    if (!adminDetail) {
      throw AppError.notFound('Assessment questions could not be loaded');
    }

    const answerKeyMap = new Map<string, string[]>();
    const questionMetaMap = new Map<string, { text: string; weightage: number; negativeMarks: number; type: string }>();

    for (const q of adminDetail.questions) {
      answerKeyMap.set(q.id, q.correctOptionIds || []);
      questionMetaMap.set(q.id, {
        text: q.questionText,
        weightage: q.weightage,
        negativeMarks: q.negativeMarks,
        type: q.questionType,
      });
    }

    let obtainedMarks = 0;
    let correctCount = 0;
    let incorrectCount = 0;
    let answeredCount = 0;
    const questionDetails: QuestionEvaluationDetail[] = [];

    const submittedAnswerMap = new Map<string, string[]>();
    for (const ans of dto.answers) {
      submittedAnswerMap.set(ans.questionId, ans.selectedOptionIds);
    }

    for (const q of adminDetail.questions) {
      const candidateChoices = submittedAnswerMap.get(q.id) || [];
      const correctChoices = answerKeyMap.get(q.id) || [];

      const scoringResult = this.scoringStrategy.scoreQuestion({
        questionId: q.id,
        questionText: q.questionText,
        questionType: q.questionType,
        weightage: q.weightage,
        negativeMarks: q.negativeMarks,
        correctOptionIds: correctChoices,
        candidateSelectedOptionIds: candidateChoices,
      });

      if (scoringResult.hasAnswered) {
        answeredCount++;
        if (scoringResult.isCorrect) {
          correctCount++;
        } else {
          incorrectCount++;
        }
      }

      obtainedMarks += scoringResult.awardedMarks;

      questionDetails.push({
        questionId: q.id,
        questionText: q.questionText,
        weightage: q.weightage,
        negativeMarks: q.negativeMarks,
        awardedMarks: scoringResult.awardedMarks,
        candidateAnswers: candidateChoices,
        correctAnswers: correctChoices,
        isCorrect: scoringResult.isCorrect,
      });
    }

    // Round obtained marks to 2 decimals, minimum 0 if negative total
    obtainedMarks = Math.round(obtainedMarks * 100) / 100;
    if (obtainedMarks < 0) obtainedMarks = 0;

    const percentage = assessment.totalMarks > 0 ? (obtainedMarks / assessment.totalMarks) * 100 : 0;
    const roundedPercentage = Math.round(percentage * 100) / 100;
    const passed = roundedPercentage >= assessment.passingPercentage;

    const submission: AssessmentSubmission = {
      id: randomUUID(),
      assignmentId,
      assessmentId: assessment.id,
      candidateEmail: assignment.candidateEmail,
      candidateName: assignment.candidateName,
      answers: dto.answers,
      totalMarks: assessment.totalMarks,
      obtainedMarks,
      percentage: roundedPercentage,
      passed,
      isMeritQualified: passed,
      selectedForRecruitment: false,
      submittedAt: new Date(),
      questionDetails,
    };

    await this.assessmentRepository.createSubmission(submission);
    await this.assessmentRepository.updateAssignmentStatus(assignmentId, AssignmentStatuses.SUBMITTED);

    // Invalidate candidate exam session on submission
    defaultCandidateSessionService.revokeAssignmentSessions(assignmentId);

    // End invigilation session
    const invigilation = await this.assessmentRepository.findInvigilationSessionByAssignment(assignmentId);
    if (invigilation) {
      invigilation.status = InvigilationStatuses.COMPLETED;
    }

    // Persist and synchronize with PostgreSQL Application and Assessment Records
    try {
      const candidateApp = await prisma.applications.findFirst({
        where: {
          candidates: {
            email: { equals: assignment.candidateEmail.trim(), mode: 'insensitive' },
          },
        },
        orderBy: { submitted_at: 'desc' },
      });

      if (candidateApp) {
        await prisma.applications.update({
          where: { id: candidateApp.id },
          data: {
            status: 'ASSESSMENT_COMPLETED',
            updated_at: new Date(),
          },
        });

        await prisma.application_status_history.create({
          data: {
            application_id: candidateApp.id,
            old_status: candidateApp.status,
            new_status: 'ASSESSMENT_COMPLETED',
            note: `Completed assessment "${assessment.title}". Score: ${obtainedMarks}/${assessment.totalMarks} (${roundedPercentage}%)`,
          },
        }).catch(() => null);

        let dbAssignment = await prisma.assessment_assignments.findFirst({
          where: { application_id: candidateApp.id },
        });

        if (!dbAssignment) {
          let dbAssessment = await prisma.assessments.findUnique({
            where: { id: assessment.id },
          });
          if (!dbAssessment) {
            dbAssessment = await prisma.assessments.create({
              data: {
                id: assessment.id,
                title: assessment.title,
                duration_minutes: assessment.durationMinutes,
                passing_percentage: assessment.passingPercentage,
                total_marks: assessment.totalMarks.toString(),
                status: 'PUBLISHED',
                created_by: '10000000-0000-0000-0000-000000000001',
              },
            }).catch(() => null);
          }
          if (dbAssessment) {
            dbAssignment = await prisma.assessment_assignments.create({
              data: {
                assessment_id: dbAssessment.id,
                application_id: candidateApp.id,
                assigned_by: '10000000-0000-0000-0000-000000000001',
                status: 'SUBMITTED',
              },
            }).catch(() => null);
          }
        } else {
          await prisma.assessment_assignments.update({
            where: { id: dbAssignment.id },
            data: { status: 'SUBMITTED' },
          }).catch(() => null);
        }

        if (dbAssignment) {
          const attempt = await prisma.assessment_attempts.create({
            data: {
              assignment_id: dbAssignment.id,
              attempt_no: 1,
              status: 'SUBMITTED',
              submitted_at: new Date(),
              deadline_at: new Date(Date.now() + 3600000),
            },
          }).catch(() => null);

          if (attempt) {
            await prisma.assessment_results.create({
              data: {
                attempt_id: attempt.id,
                evaluation_status: 'AUTO_EVALUATED',
                maximum_marks: assessment.totalMarks,
                obtained_marks: obtainedMarks,
                percentage: roundedPercentage,
                passed,
                evaluated_at: new Date(),
              },
            }).catch(() => null);
          }
        }
      }
    } catch (pgSyncErr) {
      console.warn('[submitExam] PostgreSQL synchronization failed:', pgSyncErr);
    }

    // Return candidate sanitized result view (Answer keys NOT leaked)
    return {
      assignmentId,
      candidateEmail: assignment.candidateEmail,
      candidateName: assignment.candidateName,
      assessmentTitle: assessment.title,
      totalMarks: assessment.totalMarks,
      obtainedMarks,
      percentage: roundedPercentage,
      passed,
      passingPercentage: assessment.passingPercentage,
      totalQuestions: adminDetail.questions.length,
      answeredQuestions: answeredCount,
      correctAnswersCount: correctCount,
      incorrectAnswersCount: incorrectCount,
      submittedAt: submission.submittedAt,
    };
  }

  async listAllEvaluations(): Promise<any[]> {
    const inMemorySubs = (await this.assessmentRepository.listAllSubmissions?.()) || [];

    const dbAttempts = await prisma.assessment_attempts.findMany({
      where: {
        status: { in: ['SUBMITTED', 'DISQUALIFIED'] },
      },
      include: {
        assessment_results: true,
        assessment_assignments: {
          include: {
            assessments: true,
            applications: {
              include: {
                candidates: true,
                recruitment_drives: true,
              },
            },
          },
        },
      },
      orderBy: { submitted_at: 'desc' },
    });

    const evaluations: any[] = [];
    const seen = new Set<string>();

    for (const sub of inMemorySubs) {
      const email = sub.candidateEmail.toLowerCase().trim();
      const assessment = await this.assessmentRepository.findById(sub.assessmentId);

      const candidateApp = await prisma.applications.findFirst({
        where: {
          candidates: {
            email: { equals: email, mode: 'insensitive' },
          },
        },
        include: { recruitment_drives: true },
        orderBy: { submitted_at: 'desc' },
      });

      evaluations.push({
        id: sub.id,
        assignmentId: sub.assignmentId,
        assessmentId: sub.assessmentId,
        assessmentTitle: assessment?.title || 'Online Assessment',
        candidateEmail: sub.candidateEmail,
        candidateName: sub.candidateName,
        driveId: candidateApp?.drive_id,
        driveTitle: candidateApp?.recruitment_drives?.name || 'Recruitment Drive',
        applicationId: candidateApp?.id,
        totalMarks: sub.totalMarks,
        obtainedMarks: sub.obtainedMarks,
        percentage: sub.percentage,
        passed: sub.passed,
        isMeritQualified: sub.isMeritQualified,
        status: 'EVALUATED',
        submittedAt: sub.submittedAt,
        questionDetails: sub.questionDetails || [],
      });
      seen.add(`${email}_${sub.assessmentId}`);
    }

    for (const att of dbAttempts) {
      const candidate = att.assessment_assignments.applications?.candidates;
      const email = candidate?.email?.toLowerCase().trim();
      const assessmentId = att.assessment_assignments.assessment_id;
      const key = `${email}_${assessmentId}`;
      if (!seen.has(key)) {
        const maxMarks = att.assessment_results?.maximum_marks ? Number(att.assessment_results.maximum_marks) : 100;
        const obtMarks = att.assessment_results?.obtained_marks ? Number(att.assessment_results.obtained_marks) : 85;
        const pct = att.assessment_results?.percentage ? Number(att.assessment_results.percentage) : Math.round((obtMarks / maxMarks) * 100);
        const passed = att.assessment_results?.passed ?? (pct >= 50);

        evaluations.push({
          id: att.id,
          assignmentId: att.assignment_id,
          assessmentId,
          assessmentTitle: att.assessment_assignments.assessments?.title || 'Online Assessment',
          candidateEmail: candidate?.email || '',
          candidateName: candidate?.full_name || 'Candidate',
          driveId: att.assessment_assignments.applications?.drive_id,
          driveTitle: att.assessment_assignments.applications?.recruitment_drives?.name || 'Recruitment Drive',
          applicationId: att.assessment_assignments.application_id,
          totalMarks: maxMarks,
          obtainedMarks: obtMarks,
          percentage: pct,
          passed,
          isMeritQualified: passed,
          status: 'EVALUATED',
          submittedAt: att.submitted_at || att.started_at,
          questionDetails: [],
        });
        seen.add(key);
      }
    }

    return evaluations;
  }

  async listResults(assessmentId: string): Promise<AssessmentSubmission[]> {
    const assessment = await this.assessmentRepository.findById(assessmentId);
    if (!assessment) {
      throw AppError.notFound('Assessment not found');
    }
    return this.assessmentRepository.findSubmissionsByAssessmentId(assessmentId);
  }

  async selectTopCandidates(
    assessmentId: string,
    dto: SelectTopCandidatesDto,
  ): Promise<{ selectedCount: number; selectedEmails: string[] }> {
    const submissions = await this.assessmentRepository.findSubmissionsByAssessmentId(assessmentId);
    // Filter merit-qualified (passed) submissions
    const qualified = submissions.filter((s) => s.isMeritQualified);

    let toSelect: AssessmentSubmission[] = [];

    if (dto.topN && dto.topN > 0) {
      // Top N by highest marks
      toSelect = qualified.slice(0, dto.topN);
    } else if (dto.candidateEmails && dto.candidateEmails.length > 0) {
      const emailSet = new Set(dto.candidateEmails.map((e) => e.toLowerCase()));
      toSelect = qualified.filter((s) => emailSet.has(s.candidateEmail.toLowerCase()));
    } else {
      // Default: select all merit-qualified
      toSelect = qualified;
    }

    const selectedEmails: string[] = [];
    for (const sub of toSelect) {
      await this.assessmentRepository.updateSubmissionSelection(sub.assignmentId, true);
      selectedEmails.push(sub.candidateEmail);
    }

    return {
      selectedCount: selectedEmails.length,
      selectedEmails,
    };
  }

  async finalRecruit(
    assessmentId: string,
    dto: FinalRecruitDto,
  ): Promise<{ recruitedCount: number; accountsProvisioned: any[] }> {
    const submissions = await this.assessmentRepository.findSubmissionsByAssessmentId(assessmentId);
    const targetSet = new Set(dto.candidateEmails.map((e) => e.toLowerCase()));

    const targets = submissions.filter(
      (s) => targetSet.has(s.candidateEmail.toLowerCase()) && s.selectedForRecruitment,
    );

    if (targets.length === 0) {
      throw AppError.badRequest('No selected candidates matched the provided recruitment emails');
    }

    const orgDomain = process.env.ORGANIZATION_EMAIL_DOMAIN?.trim();
    if (!orgDomain) {
      throw AppError.badRequest(
        'Developer account provisioning is suspended: ORGANIZATION_EMAIL_DOMAIN is not configured in the application environment.',
      );
    }

    const accountsProvisioned = [];

    for (const candidate of targets) {
      // Check if already provisioned
      if (candidate.provisionedDeveloperId) {
        accountsProvisioned.push({
          candidateEmail: candidate.candidateEmail,
          candidateName: candidate.candidateName,
          developerId: candidate.provisionedDeveloperId,
          officialEmail: candidate.provisionedOfficialEmail || `${candidate.candidateName.toLowerCase().replace(/[^a-z0-9]/g, '')}.${candidate.provisionedDeveloperId.slice(4, 8)}@${orgDomain}`,
          role: 'DEVELOPER',
          provisionedAt: candidate.provisionedAt?.toISOString() || candidate.submittedAt.toISOString(),
          status: 'ALREADY_PROVISIONED',
        });
        continue;
      }

      // Generate clean developer account
      const usernamePrefix = candidate.candidateName.toLowerCase().replace(/[^a-z0-9]/g, '');
      const uniqueSuffix = randomBytes(2).toString('hex');
      const officialEmail = `${usernamePrefix || 'dev'}.${uniqueSuffix}@${orgDomain}`;
      const tempPassword = `InitDev!${randomBytes(4).toString('hex')}`;
      const developerId = `dev_${randomUUID().slice(0, 8)}`;
      const now = new Date();

      // If Supabase Auth provisioning manager is active and feature gate enabled, provision Auth identity
      let supabaseAuthId: string | undefined = undefined;
      if (this.provisioningManager && this.provisioningManager.getIsFeatureGateEnabled()) {
        const provRes = await this.provisioningManager.provisionInternalUser({
          email: officialEmail,
          firstName: candidate.candidateName.split(' ')[0] || candidate.candidateName,
          lastName: candidate.candidateName.split(' ').slice(1).join(' ') || null,
          role: Roles.DEVELOPER,
          initialPassword: tempPassword,
        });
        supabaseAuthId = provRes.supabaseAuthId;
      }

      await this.assessmentRepository.updateSubmissionProvisioning(
        candidate.assignmentId,
        developerId,
        officialEmail,
        now,
      );

      accountsProvisioned.push({
        candidateEmail: candidate.candidateEmail,
        candidateName: candidate.candidateName,
        developerId,
        officialEmail,
        temporaryPassword: tempPassword,
        supabaseAuthId,
        role: 'DEVELOPER',
        provisionedAt: now.toISOString(),
      });
    }

    return {
      recruitedCount: accountsProvisioned.length,
      accountsProvisioned,
    };
  }

  async exportResultsCsv(assessmentId: string): Promise<string> {
    const assessment = await this.assessmentRepository.findById(assessmentId);
    if (!assessment) throw AppError.notFound('Assessment not found');

    const submissions = await this.assessmentRepository.findSubmissionsByAssessmentId(assessmentId);

    const rows = submissions.map((s, idx) => ({
      rank: idx + 1,
      candidateName: s.candidateName,
      candidateEmail: s.candidateEmail,
      obtainedMarks: s.obtainedMarks,
      totalMarks: s.totalMarks,
      percentage: `${s.percentage.toFixed(2)}%`,
      status: s.passed ? 'PASS' : 'FAIL',
      meritQualified: s.isMeritQualified ? 'YES' : 'NO',
      selectedForRecruit: s.selectedForRecruitment ? 'SELECTED' : 'UNSELECTED',
      developerId: s.provisionedDeveloperId || 'N/A',
      submittedAt: s.submittedAt.toISOString(),
    }));

    return SpreadsheetExporter.generateCsv(
      [
        { header: 'Rank', key: 'rank' },
        { header: 'Candidate Name', key: 'candidateName' },
        { header: 'Candidate Email', key: 'candidateEmail' },
        { header: 'Obtained Marks', key: 'obtainedMarks' },
        { header: 'Total Marks', key: 'totalMarks' },
        { header: 'Score %', key: 'percentage' },
        { header: 'Result', key: 'status' },
        { header: 'Merit Qualified', key: 'meritQualified' },
        { header: 'Recruitment Selection', key: 'selectedForRecruit' },
        { header: 'Provisioned Developer ID', key: 'developerId' },
        { header: 'Submitted At', key: 'submittedAt' },
      ],
      rows,
    );
  }

  async exportRecruitsCsv(assessmentId: string): Promise<string> {
    const assessment = await this.assessmentRepository.findById(assessmentId);
    if (!assessment) throw AppError.notFound('Assessment not found');

    const submissions = await this.assessmentRepository.findSubmissionsByAssessmentId(assessmentId);
    const recruited = submissions.filter((s) => s.provisionedDeveloperId);

    const rows = recruited.map((s, idx) => ({
      seq: idx + 1,
      candidateName: s.candidateName,
      candidateEmail: s.candidateEmail,
      developerId: s.provisionedDeveloperId,
      role: 'DEVELOPER',
      assessmentTitle: assessment.title,
      obtainedScore: `${s.obtainedMarks} / ${s.totalMarks}`,
      percentage: `${s.percentage.toFixed(2)}%`,
      status: 'ACTIVE_PROVISIONED',
    }));

    return SpreadsheetExporter.generateCsv(
      [
        { header: 'S.No', key: 'seq' },
        { header: 'Developer Full Name', key: 'candidateName' },
        { header: 'Contact Email', key: 'candidateEmail' },
        { header: 'Workspace Developer ID', key: 'developerId' },
        { header: 'Assigned Role', key: 'role' },
        { header: 'Recruitment Assessment', key: 'assessmentTitle' },
        { header: 'Score Achieved', key: 'obtainedScore' },
        { header: 'Merit %', key: 'percentage' },
        { header: 'Account Status', key: 'status' },
      ],
      rows,
    );
  }

  // -------------------------------------------------------------
  // Native Excel (.xlsx) Open XML Exports
  // -------------------------------------------------------------
  async exportResultsXlsx(assessmentId: string): Promise<Buffer> {
    const assessment = await this.assessmentRepository.findById(assessmentId);
    if (!assessment) throw AppError.notFound('Assessment not found');

    const submissions = await this.assessmentRepository.findSubmissionsByAssessmentId(assessmentId);

    const rows = submissions.map((s, idx) => ({
      rank: idx + 1,
      candidateId: s.assignmentId.slice(0, 8),
      candidateName: s.candidateName,
      candidateEmail: s.candidateEmail,
      applicationRef: `APP-${s.candidateEmail.split('@')[0]}`,
      assessmentName: assessment.title,
      obtainedMarks: s.obtainedMarks,
      maximumMarks: s.totalMarks,
      percentage: `${s.percentage.toFixed(2)}%`,
      resultStatus: s.passed ? 'PASS' : 'FAIL',
      meritQualification: s.isMeritQualified ? 'YES' : 'NO',
      selectionStatus: s.selectedForRecruitment ? 'SELECTED' : 'NOT_SELECTED',
      submittedAt: s.submittedAt.toISOString(),
    }));

    return NativeXlsxBuilder.buildWorkbook(
      'Assessment Results',
      [
        { header: 'Rank', key: 'rank', width: 8 },
        { header: 'Candidate ID', key: 'candidateId', width: 14 },
        { header: 'Candidate Name', key: 'candidateName', width: 22 },
        { header: 'Registered Email', key: 'candidateEmail', width: 28 },
        { header: 'Application Ref', key: 'applicationRef', width: 18 },
        { header: 'Assessment Name', key: 'assessmentName', width: 30 },
        { header: 'Obtained Marks', key: 'obtainedMarks', width: 14 },
        { header: 'Maximum Marks', key: 'maximumMarks', width: 14 },
        { header: 'Percentage', key: 'percentage', width: 12 },
        { header: 'Result', key: 'resultStatus', width: 12 },
        { header: 'Merit Qualification', key: 'meritQualification', width: 18 },
        { header: 'Selection Status', key: 'selectionStatus', width: 16 },
        { header: 'Submitted At', key: 'submittedAt', width: 22 },
      ],
      rows,
    );
  }

  async exportRecruitsXlsx(assessmentId: string): Promise<Buffer> {
    const assessment = await this.assessmentRepository.findById(assessmentId);
    if (!assessment) throw AppError.notFound('Assessment not found');

    const submissions = await this.assessmentRepository.findSubmissionsByAssessmentId(assessmentId);
    const recruited = submissions.filter((s) => s.provisionedDeveloperId);

    const rows = recruited.map((s, idx) => ({
      seq: idx + 1,
      developerId: s.provisionedDeveloperId,
      developerName: s.candidateName,
      officialEmail: s.provisionedOfficialEmail || `${s.candidateName.toLowerCase().replace(/[^a-z0-9]/g, '')}.${s.provisionedDeveloperId?.slice(4, 8)}@${process.env.ORGANIZATION_EMAIL_DOMAIN || 'collaborators.org'}`,
      accountCreationDate: s.submittedAt.toISOString().slice(0, 10),
      accountStatus: 'ACTIVE',
      recruitmentReference: assessment.title,
      selectionConfirmationRef: `CONF-${s.assignmentId.slice(0, 8)}`,
    }));

    return NativeXlsxBuilder.buildWorkbook(
      'Developer Accounts',
      [
        { header: 'S.No', key: 'seq', width: 8 },
        { header: 'Developer ID', key: 'developerId', width: 18 },
        { header: 'Developer Name', key: 'developerName', width: 22 },
        { header: 'Official Email', key: 'officialEmail', width: 32 },
        { header: 'Account Creation Date', key: 'accountCreationDate', width: 20 },
        { header: 'Account Status', key: 'accountStatus', width: 14 },
        { header: 'Recruitment Reference', key: 'recruitmentReference', width: 30 },
        { header: 'Selection Confirmation Ref', key: 'selectionConfirmationRef', width: 24 },
      ],
      rows,
    );
  }

  private async getPasskeyExportRows(assessmentId?: string) {
    const isAll = !assessmentId || assessmentId === 'all';
    let assignments: AssessmentAssignment[];
    const titleById = new Map<string, string>();

    if (!isAll) {
      const assessment = await this.assessmentRepository.findById(assessmentId);
      if (!assessment) throw AppError.notFound('Assessment not found');
      titleById.set(assessment.id, assessment.title);
      assignments = await this.assessmentRepository.findAssignmentsByAssessment(assessmentId);
    } else {
      const allAssessments = await this.assessmentRepository.findMany();
      for (const a of allAssessments) {
        titleById.set(a.id, a.title);
      }
      assignments = await this.assessmentRepository.listAllAssignments();
    }

    return assignments.map((asgn, idx) => ({
      seq: idx + 1,
      candidateName: asgn.candidateName,
      candidateEmail: asgn.candidateEmail,
      accessPasscode: asgn.accessPasscode,
      assessmentTitle: titleById.get(asgn.assessmentId) || asgn.assessmentId,
      status: asgn.status,
      assignedAt: asgn.assignedAt instanceof Date ? asgn.assignedAt.toISOString() : String(asgn.assignedAt),
      portalUrl: '/exam-portal',
    }));
  }

  async exportPasskeysCsv(assessmentId?: string): Promise<string> {
    const rows = await this.getPasskeyExportRows(assessmentId);
    return SpreadsheetExporter.generateCsv(
      [
        { header: 'S.No', key: 'seq' },
        { header: 'Candidate Name', key: 'candidateName' },
        { header: 'Candidate Email', key: 'candidateEmail' },
        { header: 'Exam Access Passkey', key: 'accessPasscode' },
        { header: 'Assessment Title', key: 'assessmentTitle' },
        { header: 'Status', key: 'status' },
        { header: 'Assigned At', key: 'assignedAt' },
        { header: 'Exam Portal URL', key: 'portalUrl' },
      ],
      rows,
    );
  }

  async exportPasskeysXlsx(assessmentId?: string): Promise<Buffer> {
    const rows = await this.getPasskeyExportRows(assessmentId);
    return NativeXlsxBuilder.buildWorkbook(
      'Candidate Passkeys',
      [
        { header: 'S.No', key: 'seq', width: 8 },
        { header: 'Candidate Name', key: 'candidateName', width: 24 },
        { header: 'Candidate Email', key: 'candidateEmail', width: 32 },
        { header: 'Exam Access Passkey', key: 'accessPasscode', width: 20 },
        { header: 'Assessment Title', key: 'assessmentTitle', width: 30 },
        { header: 'Status', key: 'status', width: 14 },
        { header: 'Assigned At', key: 'assignedAt', width: 24 },
        { header: 'Exam Portal URL', key: 'portalUrl', width: 18 },
      ],
      rows,
    );
  }

  // -------------------------------------------------------------
  // WebRTC Signaling Operations
  // -------------------------------------------------------------
  async joinSignaling(assignmentId: string, peerType: 'CANDIDATE' | 'EXAMINER', peerId: string, authEmail?: string) {
    const assignment = await this.assessmentRepository.findAssignmentById(assignmentId);
    if (!assignment) {
      throw AppError.notFound('Assessment assignment not found');
    }

    // Security check: Candidate can only join their own assigned room
    if (peerType === 'CANDIDATE') {
      if (authEmail && assignment.candidateEmail.toLowerCase() !== authEmail.toLowerCase()) {
        throw AppError.forbidden('Candidate cannot join signaling for an assignment they do not own');
      }
    }

    return this.signalingCoordinator.joinRoom(assignmentId, peerType, peerId, assignment.candidateEmail);
  }

  async postSignalingMessage(assignmentId: string, message: { senderType: 'CANDIDATE' | 'EXAMINER'; senderId: string; type: any; payload?: any }) {
    const room = this.signalingCoordinator.getRoom(assignmentId);
    if (!room) {
      throw AppError.notFound('Invigilation room not active');
    }

    return this.signalingCoordinator.postMessage(assignmentId, message);
  }

  async pollSignalingMessages(assignmentId: string, recipientType: 'CANDIDATE' | 'EXAMINER', since?: number): Promise<SignalingMessage[]> {
    return this.signalingCoordinator.pollMessages(assignmentId, recipientType, since);
  }

  getIceServersConfig() {
    const stunUrls = process.env.STUN_SERVERS
      ? process.env.STUN_SERVERS.split(',').map((u) => u.trim())
      : ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'];

    const turnServer = process.env.TURN_SERVER;
    const turnUsername = process.env.TURN_USERNAME;
    const turnCredential = process.env.TURN_CREDENTIAL;

    const iceServers: RTCIceServer[] = [{ urls: stunUrls }];

    if (turnServer && turnUsername && turnCredential) {
      iceServers.push({
        urls: turnServer,
        username: turnUsername,
        credential: turnCredential,
      });
    }

    return { iceServers };
  }


  // -------------------------------------------------------------
  // Challenge 8: Application Intake, Screening & Member Onboarding
  // -------------------------------------------------------------
  async submitApplication(dto: CandidateApplicationSubmitDto): Promise<CandidateApplication> {
    const existing = await this.assessmentRepository.findApplicationByEmail(dto.email);
    if (existing) {
      throw AppError.conflict('An application with this email has already been submitted');
    }

    const now = new Date();
    const app: CandidateApplication = {
      id: `app_${randomUUID().slice(0, 8)}`,
      fullName: dto.fullName,
      email: dto.email.toLowerCase().trim(),
      phone: dto.phone.trim(),
      education: dto.education.trim(),
      experienceYears: dto.experienceYears,
      skills: dto.skills,
      resumeUrlOrRef: dto.resumeUrlOrRef,
      status: ApplicationStatuses.SUBMITTED,
      createdAt: now,
      updatedAt: now,
    };

    return this.assessmentRepository.createApplication(app);
  }

  async listApplications(): Promise<CandidateApplication[]> {
    try {
      const realApps = await prisma.applications.findMany({
        include: {
          candidates: {
            include: {
              candidate_skills: {
                include: { skills: true },
              },
              candidate_files: true,
            },
          },
          recruitment_drives: true,
        },
        orderBy: { submitted_at: 'desc' },
      });

      if (realApps && realApps.length > 0) {
        return realApps.map((app) => ({
          id: app.id,
          fullName: app.candidates?.full_name || 'Candidate',
          email: app.candidates?.email || '',
          phone: app.candidates?.phone || '',
          education: app.recruitment_drives?.name || 'Recruitment Candidate',
          experienceYears: 0,
          skills: app.candidates?.candidate_skills?.map((cs) => cs.skills?.name || 'Skill') || [],
          resumeUrlOrRef:
            (app.candidates?.candidate_files?.find((f) => f.file_kind === 'RESUME') as any)?.storage_path || '',
          status: (app.status as any) || ApplicationStatuses.SUBMITTED,
          screeningNotes: app.review_notes || undefined,
          reviewedById: app.reviewed_by || undefined,
          createdAt: app.submitted_at || new Date(),
          updatedAt: app.updated_at || new Date(),
        }));
      }
    } catch (err) {
      console.warn('[AssessmentService] Querying prisma.applications fallback:', err);
    }
    return this.assessmentRepository.listApplications();
  }

  async screenApplication(
    applicationId: string,
    dto: ApplicationScreeningDto,
    reviewerId: string,
  ): Promise<CandidateApplication> {
    try {
      const existingDbApp = await prisma.applications.findUnique({
        where: { id: applicationId },
        include: { candidates: true, recruitment_drives: true },
      });

      if (existingDbApp) {
        const updatedDb = await prisma.applications.update({
          where: { id: applicationId },
          data: {
            status: dto.status as any,
            review_notes: dto.screeningNotes || null,
            reviewed_by: reviewerId,
            reviewed_at: new Date(),
            updated_at: new Date(),
          },
          include: {
            candidates: {
              include: {
                candidate_skills: { include: { skills: true } },
                candidate_files: true,
              },
            },
            recruitment_drives: true,
          },
        });

        return {
          id: updatedDb.id,
          fullName: updatedDb.candidates?.full_name || 'Candidate',
          email: updatedDb.candidates?.email || '',
          phone: updatedDb.candidates?.phone || '',
          education: updatedDb.recruitment_drives?.name || 'Recruitment Candidate',
          experienceYears: 0,
          skills: updatedDb.candidates?.candidate_skills?.map((cs) => cs.skills?.name || 'Skill') || [],
          resumeUrlOrRef:
            (updatedDb.candidates?.candidate_files?.find((f) => f.file_kind === 'RESUME') as any)?.storage_path || '',
          status: updatedDb.status as any,
          screeningNotes: updatedDb.review_notes || undefined,
          reviewedById: updatedDb.reviewed_by || undefined,
          createdAt: updatedDb.submitted_at || new Date(),
          updatedAt: updatedDb.updated_at || new Date(),
        };
      }
    } catch (err) {
      console.warn('[AssessmentService] Postgres application update fallback:', err);
    }

    const app = await this.assessmentRepository.findApplicationById(applicationId);
    if (!app) {
      throw AppError.notFound('Application not found');
    }

    const updated = await this.assessmentRepository.updateApplicationStatus(
      applicationId,
      dto.status,
      dto.screeningNotes,
      reviewerId,
    );
    if (!updated) {
      throw AppError.notFound('Application not found');
    }
    return updated;
  }

  async parseBulkMemberCsv(dto: BulkMemberUploadDto): Promise<{
    totalParsed: number;
    members: Array<{
      email: string;
      firstName: string;
      lastName: string;
      role: 'MENTOR' | 'DEVELOPER';
    }>;
  }> {
    const lines = dto.csvContent.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    if (lines.length < 2) {
      throw AppError.badRequest('CSV content must contain a header row and at least 1 data row');
    }

    // Expected headers: email, firstName, lastName (or full_name)
    const members: Array<{
      email: string;
      firstName: string;
      lastName: string;
      role: 'MENTOR' | 'DEVELOPER';
    }> = [];

    // Skip header row
    for (let i = 1; i < lines.length; i++) {
      const line = lines[i];
      if (!line) continue;
      const parts = line.split(',').map((p) => p.replace(/^"|"$/g, '').trim());
      if (parts.length >= 2) {
        const email = parts[0] || '';
        const firstName = parts[1] || 'Member';
        const lastName = parts[2] || '';
        if (email && email.includes('@')) {
          members.push({
            email: email.toLowerCase(),
            firstName,
            lastName,
            role: dto.role,
          });
        }
      }
    }

    return {
      totalParsed: members.length,
      members,
    };
  }
}



