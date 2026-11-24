import type {
  Assessment,
  AssessmentQuestion,
  AssessmentAnswerKey,
  AdminAssessmentDetail,
  CandidateExamView,
  AssessmentAssignment,
  InvigilationSession,
  AssessmentSubmission,
} from '../domain/assessment.types.js';
import type {
  CandidateApplication,
  ApplicationStatus,
} from '../domain/recruitment.types.js';

export interface IAssessmentRepository {
  findById(id: string): Promise<Assessment | null>;
  findMany(): Promise<Assessment[]>;
  create(
    assessment: Omit<Assessment, 'id' | 'createdAt' | 'updatedAt' | 'publishedAt'>,
    questions: Array<Omit<AssessmentQuestion, 'id' | 'assessmentId' | 'createdAt' | 'updatedAt'> & { correctOptionIds: string[] }>,
  ): Promise<Assessment>;
  update(
    id: string,
    updates: Partial<Omit<Assessment, 'id' | 'createdAt' | 'updatedAt' | 'createdById'>>,
  ): Promise<Assessment | null>;
  replaceQuestions(
    assessmentId: string,
    questions: Array<Omit<AssessmentQuestion, 'id' | 'assessmentId' | 'createdAt' | 'updatedAt'> & { correctOptionIds: string[] }>,
  ): Promise<void>;
  publish(id: string): Promise<Assessment | null>;
  delete(id: string): Promise<boolean>;

  // Detail & Candidate projections
  getAdminDetail(assessmentId: string): Promise<AdminAssessmentDetail | null>;
  getCandidateView(assessmentId: string): Promise<CandidateExamView | null>;
  getAnswerKey(assessmentId: string): Promise<AssessmentAnswerKey[]>;

  // Challenge 3: Assignments
  createAssignment(
    assignment: Omit<AssessmentAssignment, 'id' | 'assignedAt' | 'startedAt' | 'submittedAt'>,
  ): Promise<AssessmentAssignment>;
  findAssignmentById(id: string): Promise<AssessmentAssignment | null>;
  findAssignmentByEmailAndAssessment(email: string, assessmentId: string): Promise<AssessmentAssignment | null>;
  findAssignmentsByAssessment(assessmentId: string): Promise<AssessmentAssignment[]>;
  listAllAssignments(): Promise<AssessmentAssignment[]>;
  updateAssignmentStatus(id: string, status: AssessmentAssignment['status'], startedAt?: Date): Promise<AssessmentAssignment | null>;
  cancelAssignment(id: string): Promise<AssessmentAssignment | null>;

  // Challenge 3: Invigilation & Surveillance
  createInvigilationSession(session: Omit<InvigilationSession, 'id' | 'startedAt' | 'lastHeartbeatAt'>): Promise<InvigilationSession>;
  findInvigilationSessionByAssignment(assignmentId: string): Promise<InvigilationSession | null>;
  updateInvigilationHeartbeat(
    assignmentId: string,
    cameraStatus: 'GRANTED' | 'DENIED' | 'DISCONNECTED',
    violationNote?: string,
  ): Promise<InvigilationSession | null>;
  listActiveInvigilationSessions(): Promise<InvigilationSession[]>;

  // Challenge 4, 5, 6: Submissions & Results
  createSubmission(submission: AssessmentSubmission): Promise<AssessmentSubmission>;
  findSubmissionByAssignmentId(assignmentId: string): Promise<AssessmentSubmission | null>;
  findSubmissionsByAssessmentId(assessmentId: string): Promise<AssessmentSubmission[]>;
  listAllSubmissions?(): Promise<AssessmentSubmission[]>;
  updateSubmissionSelection(assignmentId: string, selected: boolean): Promise<AssessmentSubmission | null>;
  updateSubmissionProvisioning(
    assignmentId: string,
    developerId: string,
    officialEmail?: string,
    provisionedAt?: Date,
  ): Promise<AssessmentSubmission | null>;

  // Challenge 8: Application Intake & Screening
  createApplication(app: CandidateApplication): Promise<CandidateApplication>;
  findApplicationById(id: string): Promise<CandidateApplication | null>;
  findApplicationByEmail(email: string): Promise<CandidateApplication | null>;
  listApplications(): Promise<CandidateApplication[]>;
  updateApplicationStatus(id: string, status: ApplicationStatus, notes?: string, reviewerId?: string): Promise<CandidateApplication | null>;
}


