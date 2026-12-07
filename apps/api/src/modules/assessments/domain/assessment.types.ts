export const QuestionTypes = {
  SINGLE_CHOICE: 'SINGLE_CHOICE',
  MULTIPLE_CHOICE: 'MULTIPLE_CHOICE',
} as const;

export type QuestionType = (typeof QuestionTypes)[keyof typeof QuestionTypes];

export const AssessmentStatuses = {
  DRAFT: 'DRAFT',
  PUBLISHED: 'PUBLISHED',
  ARCHIVED: 'ARCHIVED',
} as const;

export type AssessmentStatus = (typeof AssessmentStatuses)[keyof typeof AssessmentStatuses];

export const AssignmentStatuses = {
  ASSIGNED: 'ASSIGNED',
  IN_PROGRESS: 'IN_PROGRESS',
  SUBMITTED: 'SUBMITTED',
  EVALUATED: 'EVALUATED',
  EXPIRED: 'EXPIRED',
  CANCELLED: 'CANCELLED',
  REVOKED: 'REVOKED',
} as const;

export type AssignmentStatus = (typeof AssignmentStatuses)[keyof typeof AssignmentStatuses];

export const InvigilationStatuses = {
  PENDING_CAMERA: 'PENDING_CAMERA',
  ACTIVE: 'ACTIVE',
  DISCONNECTED: 'DISCONNECTED',
  COMPLETED: 'COMPLETED',
  FLAGGED: 'FLAGGED',
} as const;

export type InvigilationStatus = (typeof InvigilationStatuses)[keyof typeof InvigilationStatuses];

export interface QuestionOption {
  id: string;
  text: string;
}

export interface AssessmentQuestion {
  id: string;
  assessmentId: string;
  sectionTitle?: string | undefined;
  questionText: string;
  questionType: QuestionType;
  options: QuestionOption[];
  order: number;
  weightage: number; // Positive marks
  negativeMarks: number; // Negative marks deduction for incorrect answer (>= 0)
  timeLimitSeconds?: number | undefined; // Per-question timing limit in seconds
  createdAt: Date;
  updatedAt: Date;
}

export interface AssessmentAnswerKey {
  questionId: string;
  correctOptionIds: string[];
}

export interface Assessment {
  id: string;
  title: string;
  description: string | null;
  instructions: string | null;
  durationMinutes: number;
  totalMarks: number;
  passingPercentage: number;
  status: AssessmentStatus;
  questionCount: number;
  createdById: string;
  createdAt: Date;
  updatedAt: Date;
  publishedAt: Date | null;
}

/**
 * Assessment Assignment record linking a published assessment to a candidate email.
 */
export interface AssessmentAssignment {
  id: string;
  assessmentId: string;
  candidateEmail: string;
  candidateName: string;
  status: AssignmentStatus;
  accessPasscode: string; // Secure email-bound access token
  assignedById: string;
  assignedAt: Date;
  startedAt: Date | null;
  submittedAt: Date | null;
}

/**
 * Invigilation Session record for live proctoring & surveillance audit.
 */
export interface InvigilationSession {
  id: string;
  assignmentId: string;
  candidateEmail: string;
  cameraStatus: 'GRANTED' | 'DENIED' | 'DISCONNECTED';
  status: InvigilationStatus;
  startedAt: Date;
  lastHeartbeatAt: Date;
  violationCount: number;
  violationNotes: string[];
}

/**
 * Public/Candidate projection: Answer key and negative penalty metadata are strictly excluded.
 */
export interface CandidateExamQuestion {
  id: string;
  questionText: string;
  questionType: QuestionType;
  options: QuestionOption[];
  order: number;
  weightage: number;
}

export interface CandidateExamView {
  id: string;
  assignmentId: string;
  candidateEmail: string;
  candidateName: string;
  driveName?: string;
  targetRole?: string;
  title: string;
  description: string | null;
  instructions: string | null;
  durationMinutes: number;
  totalMarks: number;
  questions: CandidateExamQuestion[];
  startedAt: string | null;
  sessionToken?: string;
}

/**
 * Candidate Submitted Answers & Objective Evaluation Breakdown
 */
export interface CandidateAnswerSubmission {
  questionId: string;
  selectedOptionIds: string[];
}

export interface QuestionEvaluationDetail {
  questionId: string;
  questionText: string;
  weightage: number;
  negativeMarks: number;
  awardedMarks: number;
  candidateAnswers: string[];
  correctAnswers: string[];
  isCorrect: boolean;
}

export interface AssessmentSubmission {
  id: string;
  assignmentId: string;
  assessmentId: string;
  candidateEmail: string;
  candidateName: string;
  answers: CandidateAnswerSubmission[];
  totalMarks: number;
  obtainedMarks: number;
  percentage: number;
  passed: boolean;
  isMeritQualified: boolean;
  selectedForRecruitment: boolean;
  provisionedDeveloperId?: string;
  provisionedOfficialEmail?: string;
  provisionedAt?: Date;
  submittedAt: Date;
  questionDetails: QuestionEvaluationDetail[];
}

export interface AdminAssessmentDetail {
  assessment: Assessment;
  questions: (AssessmentQuestion & { correctOptionIds: string[] })[];
}

export interface CandidateResultView {
  assignmentId: string;
  candidateEmail: string;
  candidateName: string;
  assessmentTitle: string;
  totalMarks: number;
  obtainedMarks: number;
  percentage: number;
  passed: boolean;
  passingPercentage: number;
  totalQuestions: number;
  answeredQuestions: number;
  correctAnswersCount: number;
  incorrectAnswersCount: number;
  submittedAt: Date;
}

