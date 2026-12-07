import { z } from 'zod';
import { QuestionTypes } from '../domain/assessment.types.js';

export const QuestionOptionSchema = z.object({
  id: z.string().min(1, 'Option ID required'),
  text: z.string().trim().min(1, 'Option text cannot be empty'),
});

export const AssessmentQuestionInputSchema = z.object({
  id: z.string().optional(),
  sectionTitle: z.string().optional(),
  questionText: z.string().trim().min(3, 'Question text must be at least 3 characters'),
  questionType: z.enum([QuestionTypes.SINGLE_CHOICE, QuestionTypes.MULTIPLE_CHOICE]),
  options: z.array(QuestionOptionSchema).min(2, 'At least 2 options required'),
  order: z.number().int().nonnegative().optional(),
  weightage: z.number().positive('Positive weightage must be greater than 0'),
  negativeMarks: z.number().nonnegative('Negative marks cannot be less than 0').default(0),
  timeLimitSeconds: z.number().int().nonnegative().optional(), // per-question timing
  correctOptionIds: z.array(z.string()).min(1, 'At least 1 correct option must be configured'),
}).refine((data) => {
  const optionIds = new Set(data.options.map((o) => o.id));
  return data.correctOptionIds.every((id) => optionIds.has(id));
}, {
  message: 'Configured correctOptionIds must exist in options list',
  path: ['correctOptionIds'],
}).refine((data) => {
  if (data.questionType === QuestionTypes.SINGLE_CHOICE) {
    return data.correctOptionIds.length === 1;
  }
  return true;
}, {
  message: 'SINGLE_CHOICE questions must have exactly 1 correct option',
  path: ['correctOptionIds'],
});

export const AssessmentSectionInputSchema = z.object({
  title: z.string().trim().min(1, 'Section title is required'),
  timeLimitMinutes: z.number().int().nonnegative().optional(),
  sequenceNo: z.number().int().optional(),
});

export const CreateAssessmentSchema = z.object({
  title: z.string().trim().min(3, 'Title must be at least 3 characters').max(200),
  description: z.string().trim().max(2000).optional(),
  instructions: z.string().trim().max(5000).optional(),
  driveId: z.string().uuid().optional(),
  durationMinutes: z.number().int().positive('Duration must be at least 1 minute').max(600).default(60),
  passingPercentage: z.number().min(0).max(100).default(40),
  sections: z.array(AssessmentSectionInputSchema).optional(),
  questions: z.array(AssessmentQuestionInputSchema).min(1, 'At least 1 question is required'),
});

export const UpdateAssessmentSchema = z.object({
  title: z.string().trim().min(3).max(200).optional(),
  description: z.string().trim().max(2000).optional(),
  instructions: z.string().trim().max(5000).optional(),
  driveId: z.string().uuid().optional(),
  durationMinutes: z.number().int().positive().max(600).optional(),
  passingPercentage: z.number().min(0).max(100).optional(),
  sections: z.array(AssessmentSectionInputSchema).optional(),
  questions: z.array(AssessmentQuestionInputSchema).optional(),
});

export const UploadQuestionPaperSchema = z.object({
  title: z.string().trim().min(3).max(200),
  description: z.string().trim().optional(),
  instructions: z.string().trim().optional(),
  driveId: z.string().uuid().optional(),
  durationMinutes: z.number().int().positive().default(60),
  passingPercentage: z.number().min(0).max(100).default(40),
  rawContent: z.string().min(10, 'Uploaded content cannot be empty'),
  format: z.enum(['json', 'structured_text', 'csv']),
});

export const AssignAssessmentSchema = z.object({
  assessmentId: z.string().min(1, 'Assessment ID is required'),
  candidateEmail: z.string().trim().email('Valid candidate email is required').max(255),
  candidateName: z.string().trim().min(1, 'Candidate name is required').max(100),
});

export const BulkAssignAssessmentSchema = z.object({
  assessmentId: z.string().min(1, 'Assessment ID is required'),
  driveId: z.string().min(1).optional(),
  candidates: z
    .array(
      z.object({
        candidateEmail: z.string().trim().email('Valid candidate email is required').max(255),
        candidateName: z.string().trim().min(1, 'Candidate name is required').max(100),
      }),
    )
    .optional(),
});

export const CandidatePortalLoginSchema = z.object({
  candidateEmail: z.string().trim().email('Valid email is required'),
  accessPasscode: z.string().trim().min(4, 'Passcode is required'),
});

export const InvigilationHeartbeatSchema = z.object({
  cameraStatus: z.enum(['GRANTED', 'DENIED', 'DISCONNECTED']),
  violationNote: z.string().trim().optional(),
});

export const CandidateAnswerSubmissionSchema = z.object({
  questionId: z.string().min(1),
  selectedOptionIds: z.array(z.string()).default([]),
});

export const SubmitExamSchema = z.object({
  answers: z.array(CandidateAnswerSubmissionSchema),
});

export const SelectTopCandidatesSchema = z.object({
  topN: z.number().int().positive().optional(),
  candidateEmails: z.array(z.string().email()).optional(),
});

export const FinalRecruitSchema = z.object({
  candidateEmails: z.array(z.string().email()).min(1, 'At least one candidate email must be selected for recruitment'),
});

export const SignalingMessageSchema = z.object({
  senderType: z.enum(['CANDIDATE', 'EXAMINER']),
  senderId: z.string().min(1),
  type: z.enum(['OFFER', 'ANSWER', 'ICE_CANDIDATE', 'EXAMINER_JOIN', 'CANDIDATE_DISCONNECT', 'EXAMINER_DISCONNECT']),
  payload: z.any().optional(),
});

export const SignalingPollQuerySchema = z.object({
  recipientType: z.enum(['CANDIDATE', 'EXAMINER']),
  since: z.coerce.number().optional(),
});

export type CreateAssessmentDto = z.infer<typeof CreateAssessmentSchema>;
export type UpdateAssessmentDto = z.infer<typeof UpdateAssessmentSchema>;
export type UploadQuestionPaperDto = z.infer<typeof UploadQuestionPaperSchema>;
export type AssessmentQuestionInputDto = z.infer<typeof AssessmentQuestionInputSchema>;
export type AssignAssessmentDto = z.infer<typeof AssignAssessmentSchema>;
export type BulkAssignAssessmentDto = z.infer<typeof BulkAssignAssessmentSchema>;
export type CandidatePortalLoginDto = z.infer<typeof CandidatePortalLoginSchema>;
export type InvigilationHeartbeatDto = z.infer<typeof InvigilationHeartbeatSchema>;
export type CandidateAnswerSubmissionDto = z.infer<typeof CandidateAnswerSubmissionSchema>;
export type SubmitExamDto = z.infer<typeof SubmitExamSchema>;
export type SelectTopCandidatesDto = z.infer<typeof SelectTopCandidatesSchema>;
export type FinalRecruitDto = z.infer<typeof FinalRecruitSchema>;
export type SignalingMessageDto = z.infer<typeof SignalingMessageSchema>;
export type SignalingPollQueryDto = z.infer<typeof SignalingPollQuerySchema>;


