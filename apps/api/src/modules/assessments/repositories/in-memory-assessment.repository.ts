import { randomUUID } from 'node:crypto';
import type { IAssessmentRepository } from './assessment-repository.interface.js';
import {
  type Assessment,
  type AssessmentQuestion,
  type AssessmentAnswerKey,
  type AdminAssessmentDetail,
  type CandidateExamView,
  type AssessmentAssignment,
  type InvigilationSession,
  type AssessmentSubmission,
  AssessmentStatuses,
  AssignmentStatuses,
  InvigilationStatuses,
} from '../domain/assessment.types.js';
import type {
  CandidateApplication,
  ApplicationStatus,
} from '../domain/recruitment.types.js';

export class InMemoryAssessmentRepository implements IAssessmentRepository {
  private assessments: Map<string, Assessment> = new Map();
  private questions: Map<string, AssessmentQuestion[]> = new Map();
  private answerKeys: Map<string, AssessmentAnswerKey[]> = new Map();
  private assignments: Map<string, AssessmentAssignment> = new Map();
  private invigilations: Map<string, InvigilationSession> = new Map(); // Keyed by assignmentId
  private submissions: Map<string, AssessmentSubmission> = new Map(); // Keyed by assignmentId
  private applications: Map<string, CandidateApplication> = new Map();

  async findById(id: string): Promise<Assessment | null> {
    return this.assessments.get(id) || null;
  }

  async findMany(): Promise<Assessment[]> {
    return Array.from(this.assessments.values()).sort(
      (a, b) => b.createdAt.getTime() - a.createdAt.getTime(),
    );
  }

  async create(
    assessmentData: Omit<Assessment, 'id' | 'createdAt' | 'updatedAt' | 'publishedAt'>,
    questionsData: Array<Omit<AssessmentQuestion, 'id' | 'assessmentId' | 'createdAt' | 'updatedAt'> & { correctOptionIds: string[] }>,
  ): Promise<Assessment> {
    const id = randomUUID();
    const now = new Date();

    const createdQuestions: AssessmentQuestion[] = [];
    const createdAnswerKeys: AssessmentAnswerKey[] = [];

    let totalMarks = 0;

    questionsData.forEach((q, index) => {
      const questionId = randomUUID();
      const weightage = Math.round(q.weightage * 100) / 100;
      const negativeMarks = Math.round(q.negativeMarks * 100) / 100;

      totalMarks = Math.round((totalMarks + weightage) * 100) / 100;

      createdQuestions.push({
        id: questionId,
        assessmentId: id,
        questionText: q.questionText,
        questionType: q.questionType,
        options: q.options,
        order: q.order ?? index + 1,
        weightage,
        negativeMarks,
        createdAt: now,
        updatedAt: now,
      });

      createdAnswerKeys.push({
        questionId,
        correctOptionIds: q.correctOptionIds,
      });
    });

    const newAssessment: Assessment = {
      ...assessmentData,
      id,
      totalMarks,
      questionCount: createdQuestions.length,
      createdAt: now,
      updatedAt: now,
      publishedAt: null,
    };

    this.assessments.set(id, newAssessment);
    this.questions.set(id, createdQuestions);
    this.answerKeys.set(id, createdAnswerKeys);

    return newAssessment;
  }

  async update(
    id: string,
    updates: Partial<Omit<Assessment, 'id' | 'createdAt' | 'updatedAt' | 'createdById'>>,
  ): Promise<Assessment | null> {
    const existing = this.assessments.get(id);
    if (!existing) return null;

    const updated: Assessment = {
      ...existing,
      ...updates,
      updatedAt: new Date(),
    };

    this.assessments.set(id, updated);
    return updated;
  }

  async replaceQuestions(
    assessmentId: string,
    questionsData: Array<Omit<AssessmentQuestion, 'id' | 'assessmentId' | 'createdAt' | 'updatedAt'> & { correctOptionIds: string[] }>,
  ): Promise<void> {
    const existing = this.assessments.get(assessmentId);
    if (!existing) return;

    const now = new Date();
    const newQuestions: AssessmentQuestion[] = [];
    const newAnswerKeys: AssessmentAnswerKey[] = [];
    let totalMarks = 0;

    questionsData.forEach((q, index) => {
      const questionId = randomUUID();
      const weightage = Math.round(q.weightage * 100) / 100;
      const negativeMarks = Math.round(q.negativeMarks * 100) / 100;

      totalMarks = Math.round((totalMarks + weightage) * 100) / 100;

      newQuestions.push({
        id: questionId,
        assessmentId,
        questionText: q.questionText,
        questionType: q.questionType,
        options: q.options,
        order: q.order ?? index + 1,
        weightage,
        negativeMarks,
        createdAt: now,
        updatedAt: now,
      });

      newAnswerKeys.push({
        questionId,
        correctOptionIds: q.correctOptionIds,
      });
    });

    existing.totalMarks = totalMarks;
    existing.questionCount = newQuestions.length;
    existing.updatedAt = now;

    this.questions.set(assessmentId, newQuestions);
    this.answerKeys.set(assessmentId, newAnswerKeys);
  }

  async publish(id: string): Promise<Assessment | null> {
    const existing = this.assessments.get(id);
    if (!existing) return null;

    existing.status = AssessmentStatuses.PUBLISHED;
    existing.publishedAt = new Date();
    existing.updatedAt = new Date();

    return existing;
  }

  async delete(id: string): Promise<boolean> {
    this.questions.delete(id);
    this.answerKeys.delete(id);
    return this.assessments.delete(id);
  }

  async getAdminDetail(assessmentId: string): Promise<AdminAssessmentDetail | null> {
    const assessment = this.assessments.get(assessmentId);
    if (!assessment) return null;

    const questionsList = this.questions.get(assessmentId) || [];
    const keysMap = new Map((this.answerKeys.get(assessmentId) || []).map((k) => [k.questionId, k.correctOptionIds]));

    const questionsWithKeys = questionsList.map((q) => ({
      ...q,
      correctOptionIds: keysMap.get(q.id) || [],
    }));

    return {
      assessment,
      questions: questionsWithKeys,
    };
  }

  async getCandidateView(assessmentId: string): Promise<CandidateExamView | null> {
    const assessment = this.assessments.get(assessmentId);
    if (!assessment || assessment.status !== AssessmentStatuses.PUBLISHED) {
      return null;
    }

    const questionsList = this.questions.get(assessmentId) || [];

    // STRICT SANITIZATION: Excludes negative marks and answer keys completely
    // Copy array before sorting to avoid mutating stored questionsList
    const candidateQuestions = [...questionsList]
      .sort((a, b) => a.order - b.order)
      .map((q) => ({
        id: q.id,
        questionText: q.questionText,
        questionType: q.questionType,
        options: q.options,
        order: q.order,
        weightage: q.weightage,
      }));

    return {
      id: assessment.id,
      assignmentId: '',
      candidateEmail: '',
      candidateName: '',
      title: assessment.title,
      description: assessment.description,
      instructions: assessment.instructions,
      durationMinutes: assessment.durationMinutes,
      totalMarks: assessment.totalMarks,
      questions: candidateQuestions,
      startedAt: null,
    };
  }

  async getAnswerKey(assessmentId: string): Promise<AssessmentAnswerKey[]> {
    return this.answerKeys.get(assessmentId) || [];
  }

  // -------------------------------------------------------------
  // Challenge 3: Assignment Methods
  // -------------------------------------------------------------
  async createAssignment(
    data: Omit<AssessmentAssignment, 'id' | 'assignedAt' | 'startedAt' | 'submittedAt'>,
  ): Promise<AssessmentAssignment> {
    const id = randomUUID();
    const assignment: AssessmentAssignment = {
      ...data,
      id,
      assignedAt: new Date(),
      startedAt: null,
      submittedAt: null,
    };
    this.assignments.set(id, assignment);
    return assignment;
  }

  async findAssignmentById(id: string): Promise<AssessmentAssignment | null> {
    return this.assignments.get(id) || null;
  }

  async findAssignmentByEmailAndAssessment(email: string, assessmentId: string): Promise<AssessmentAssignment | null> {
    for (const a of this.assignments.values()) {
      if (a.candidateEmail.toLowerCase() === email.toLowerCase() && a.assessmentId === assessmentId) {
        return a;
      }
    }
    return null;
  }

  async findAssignmentsByAssessment(assessmentId: string): Promise<AssessmentAssignment[]> {
    return Array.from(this.assignments.values()).filter((a) => a.assessmentId === assessmentId);
  }

  async listAllAssignments(): Promise<AssessmentAssignment[]> {
    return Array.from(this.assignments.values()).sort(
      (a, b) => b.assignedAt.getTime() - a.assignedAt.getTime(),
    );
  }

  async updateAssignmentStatus(
    id: string,
    status: AssessmentAssignment['status'],
    startedAt?: Date,
  ): Promise<AssessmentAssignment | null> {
    const assignment = this.assignments.get(id);
    if (!assignment) return null;

    assignment.status = status;
    if (startedAt) {
      assignment.startedAt = startedAt;
    }
    return assignment;
  }

  async cancelAssignment(id: string): Promise<AssessmentAssignment | null> {
    const assignment = this.assignments.get(id);
    if (!assignment) return null;

    assignment.status = AssignmentStatuses.CANCELLED;
    return assignment;
  }

  // -------------------------------------------------------------
  // Challenge 3: Invigilation & Surveillance Methods
  // -------------------------------------------------------------
  async createInvigilationSession(
    data: Omit<InvigilationSession, 'id' | 'startedAt' | 'lastHeartbeatAt'>,
  ): Promise<InvigilationSession> {
    const id = randomUUID();
    const now = new Date();
    const session: InvigilationSession = {
      ...data,
      id,
      startedAt: now,
      lastHeartbeatAt: now,
    };
    this.invigilations.set(data.assignmentId, session);
    return session;
  }

  async findInvigilationSessionByAssignment(assignmentId: string): Promise<InvigilationSession | null> {
    return this.invigilations.get(assignmentId) || null;
  }

  async updateInvigilationHeartbeat(
    assignmentId: string,
    cameraStatus: 'GRANTED' | 'DENIED' | 'DISCONNECTED',
    violationNote?: string,
  ): Promise<InvigilationSession | null> {
    const session = this.invigilations.get(assignmentId);
    if (!session) return null;

    session.cameraStatus = cameraStatus;
    session.lastHeartbeatAt = new Date();

    if (cameraStatus === 'DISCONNECTED' || cameraStatus === 'DENIED') {
      session.status = InvigilationStatuses.DISCONNECTED;
    } else {
      session.status = InvigilationStatuses.ACTIVE;
    }

    if (violationNote) {
      session.violationCount += 1;
      session.violationNotes.push(`[${new Date().toISOString()}] ${violationNote}`);
      if (session.violationCount >= 3) {
        session.status = InvigilationStatuses.FLAGGED;
      }
    }

    return session;
  }

  async listActiveInvigilationSessions(): Promise<InvigilationSession[]> {
    return Array.from(this.invigilations.values()).sort(
      (a, b) => b.lastHeartbeatAt.getTime() - a.lastHeartbeatAt.getTime(),
    );
  }

  // -------------------------------------------------------------
  // Challenge 4, 5, 6: Submissions & Results
  // -------------------------------------------------------------
  async createSubmission(submission: AssessmentSubmission): Promise<AssessmentSubmission> {
    this.submissions.set(submission.assignmentId, submission);
    return submission;
  }

  async findSubmissionByAssignmentId(assignmentId: string): Promise<AssessmentSubmission | null> {
    return this.submissions.get(assignmentId) || null;
  }

  async findSubmissionsByAssessmentId(assessmentId: string): Promise<AssessmentSubmission[]> {
    return Array.from(this.submissions.values())
      .filter((s) => s.assessmentId === assessmentId)
      .sort((a, b) => b.obtainedMarks - a.obtainedMarks);
  }

  async listAllSubmissions(): Promise<AssessmentSubmission[]> {
    return Array.from(this.submissions.values()).sort(
      (a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime(),
    );
  }

  async updateSubmissionSelection(assignmentId: string, selected: boolean): Promise<AssessmentSubmission | null> {
    const submission = this.submissions.get(assignmentId);
    if (!submission) return null;
    submission.selectedForRecruitment = selected;
    return submission;
  }

  async updateSubmissionProvisioning(
    assignmentId: string,
    developerId: string,
    officialEmail?: string,
    provisionedAt?: Date,
  ): Promise<AssessmentSubmission | null> {
    const submission = this.submissions.get(assignmentId);
    if (!submission) return null;
    submission.provisionedDeveloperId = developerId;
    if (officialEmail) {
      submission.provisionedOfficialEmail = officialEmail;
    }
    if (provisionedAt) {
      submission.provisionedAt = provisionedAt;
    }
    return submission;
  }

  // -------------------------------------------------------------
  // Challenge 8: Application Intake & Screening
  // -------------------------------------------------------------
  async createApplication(app: CandidateApplication): Promise<CandidateApplication> {
    this.applications.set(app.id, app);
    return app;
  }

  async findApplicationById(id: string): Promise<CandidateApplication | null> {
    return this.applications.get(id) || null;
  }

  async findApplicationByEmail(email: string): Promise<CandidateApplication | null> {
    for (const app of this.applications.values()) {
      if (app.email.toLowerCase() === email.toLowerCase()) {
        return app;
      }
    }
    return null;
  }

  async listApplications(): Promise<CandidateApplication[]> {
    return Array.from(this.applications.values()).sort(
      (a, b) => b.createdAt.getTime() - a.createdAt.getTime(),
    );
  }

  async updateApplicationStatus(
    id: string,
    status: ApplicationStatus,
    notes?: string,
    reviewerId?: string,
  ): Promise<CandidateApplication | null> {
    const app = this.applications.get(id);
    if (!app) return null;
    app.status = status;
    app.updatedAt = new Date();
    if (notes) app.screeningNotes = notes;
    if (reviewerId) app.reviewedById = reviewerId;
    return app;
  }
}


