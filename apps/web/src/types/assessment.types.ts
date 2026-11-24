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

export interface QuestionOption {
  id: string;
  text: string;
}

export interface AssessmentQuestionItem {
  id: string;
  assessmentId: string;
  questionText: string;
  questionType: QuestionType;
  options: QuestionOption[];
  order: number;
  weightage: number;
  negativeMarks: number;
  correctOptionIds?: string[]; // Present only in Admin view
}

export interface AssessmentItem {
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
  createdAt: string;
  updatedAt: string;
  publishedAt: string | null;
}

export interface AdminAssessmentDetailResponse {
  assessment: AssessmentItem;
  questions: (AssessmentQuestionItem & { correctOptionIds: string[] })[];
}

export interface CreateAssessmentInput {
  title: string;
  description?: string;
  instructions?: string;
  driveId?: string;
  durationMinutes: number;
  passingPercentage: number;
  sections?: {
    title: string;
    timeLimitMinutes?: number;
    sequenceNo?: number;
  }[];
  questions: {
    sectionTitle?: string;
    questionText: string;
    questionType: QuestionType;
    options: QuestionOption[];
    order?: number;
    weightage: number;
    negativeMarks: number;
    timeLimitSeconds?: number;
    correctOptionIds: string[];
  }[];
}

export interface UploadQuestionPaperInput {
  title: string;
  description?: string;
  instructions?: string;
  driveId?: string;
  durationMinutes: number;
  passingPercentage: number;
  rawContent: string;
  format: 'json' | 'structured_text' | 'csv';
}

export const AssignmentStatuses = {
  ASSIGNED: 'ASSIGNED',
  IN_PROGRESS: 'IN_PROGRESS',
  SUBMITTED: 'SUBMITTED',
  EVALUATED: 'EVALUATED',
  EXPIRED: 'EXPIRED',
} as const;

export type AssignmentStatus = (typeof AssignmentStatuses)[keyof typeof AssignmentStatuses];

export interface AssessmentAssignmentItem {
  id: string;
  assessmentId: string;
  candidateEmail: string;
  candidateName: string;
  status: AssignmentStatus;
  accessPasscode: string;
  assignedById: string;
  assignedAt: string;
  startedAt: string | null;
  submittedAt: string | null;
}

export interface InvigilationSessionItem {
  id: string;
  assignmentId: string;
  candidateEmail: string;
  cameraStatus: 'GRANTED' | 'DENIED' | 'DISCONNECTED';
  status: 'PENDING_CAMERA' | 'ACTIVE' | 'DISCONNECTED' | 'COMPLETED' | 'FLAGGED';
  startedAt: string;
  lastHeartbeatAt: string;
  violationCount: number;
  violationNotes: string[];
}

export interface CandidateExamQuestionItem {
  id: string;
  questionText: string;
  questionType: QuestionType;
  options: QuestionOption[];
  order: number;
  weightage: number;
}

export interface CandidateExamViewData {
  id: string;
  assignmentId: string;
  candidateEmail: string;
  candidateName: string;
  title: string;
  description: string | null;
  instructions: string | null;
  durationMinutes: number;
  totalMarks: number;
  questions: CandidateExamQuestionItem[];
  startedAt: string | null;
  sessionToken?: string;
}

export interface CandidateAnswerSubmission {
  questionId: string;
  selectedOptionIds: string[];
}

export interface CandidateSubmitInput {
  answers: CandidateAnswerSubmission[];
}

export interface CandidateResultViewData {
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
  submittedAt: string;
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

export interface AdminAssessmentResultItem {
  id: string;
  assignmentId: string;
  candidateEmail: string;
  candidateName: string;
  assessmentId: string;
  totalMarks: number;
  obtainedMarks: number;
  percentage: number;
  passed: boolean;
  isMeritQualified: boolean;
  rank?: number;
  selectedForRecruitment?: boolean;
  questionDetails: QuestionEvaluationDetail[];
  submittedAt: string;
}

export type ApplicationStatus = 'SUBMITTED' | 'SCREENED' | 'SHORTLISTED' | 'REJECTED' | 'INVITED_TO_ASSESSMENT';

export interface CandidateApplicationItem {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  education: string;
  experienceYears: number;
  skills: string[];
  resumeUrlOrRef: string;
  status: ApplicationStatus;
  screeningNotes?: string;
  reviewedById?: string;
  createdAt: string;
  updatedAt: string;
}



