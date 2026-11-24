import { prisma } from '../../../infrastructure/database/prisma.service.js';
import type { question_type, assessment_status } from '@prisma/client';
import { Prisma } from '@prisma/client';

export class PostgresAssessmentRepository {
  private prisma = prisma;

  // --- Assessments Creation & Management ---
  async createAssessment(data: {
    title: string;
    description?: string;
    durationMinutes: number;
    passingPercentage?: number;
    createdBy: string;
  }) {
    return this.prisma.assessments.create({
      data: {
        title: data.title,
        description: data.description ?? null,
        duration_minutes: data.durationMinutes,
        passing_percentage: data.passingPercentage ? new Prisma.Decimal(data.passingPercentage) : null,
        status: 'DRAFT',
        created_by: data.createdBy,
      },
    });
  }

  async publishAssessment(assessmentId: string) {
    return this.prisma.assessments.update({
      where: { id: assessmentId },
      data: {
        status: 'PUBLISHED',
        published_at: new Date(),
        updated_at: new Date(),
      },
    });
  }

  // --- Questions (MCQ & Coding) ---
  async addQuestion(data: {
    assessmentId: string;
    questionType: question_type;
    prompt: string;
    sequenceNo: number;
    positiveMarks: number;
    negativeMarks?: number;
    codeLanguage?: string;
    timeLimitMs?: number;
    memoryLimitMb?: number;
    options?: { label: string; text: string; isCorrect: boolean }[];
  }) {
    return this.prisma.$transaction(async (tx) => {
      const question = await tx.assessment_questions.create({
        data: {
          assessment_id: data.assessmentId,
          question_type: data.questionType,
          prompt: data.prompt,
          sequence_no: data.sequenceNo,
          positive_marks: new Prisma.Decimal(data.positiveMarks),
          negative_marks: new Prisma.Decimal(data.negativeMarks ?? 0),
          code_language: data.codeLanguage ?? null,
          time_limit_ms: data.timeLimitMs ?? null,
          memory_limit_mb: data.memoryLimitMb ?? null,
        },
      });

      // Update total_marks on assessment
      await tx.assessments.update({
        where: { id: data.assessmentId },
        data: {
          total_marks: {
            increment: new Prisma.Decimal(data.positiveMarks),
          },
          updated_at: new Date(),
        },
      });

      if (data.options && data.options.length > 0) {
        let seq = 1;
        for (const opt of data.options) {
          await tx.question_options.create({
            data: {
              question_id: question.id,
              option_key: opt.label,
              option_text: opt.text,
              sequence_no: seq++,
            },
          });
        }
      }

      return question;
    });
  }

  async addCodingTestCase(data: {
    questionId: string;
    input: string;
    expectedOutput: string;
    sequenceNo?: number;
    isHidden?: boolean;
    weight?: number;
  }) {
    const seq = data.sequenceNo ?? 1;
    return this.prisma.coding_test_cases.create({
      data: {
        question_id: data.questionId,
        sequence_no: seq,
        input_data: data.input,
        expected_output: data.expectedOutput,
        is_hidden: data.isHidden ?? false,
        weight: new Prisma.Decimal(data.weight ?? 1),
      },
    });
  }

  // --- Assignments & Attempts ---
  async assignAssessmentToCandidate(data: {
    assessmentId: string;
    applicationId: string;
    assignedBy: string;
    startsAt?: Date;
    expiresAt?: Date;
  }) {
    return this.prisma.assessment_assignments.create({
      data: {
        assessment_id: data.assessmentId,
        application_id: data.applicationId,
        assigned_by: data.assignedBy,
        starts_at: data.startsAt ?? null,
        expires_at: data.expiresAt ?? null,
        status: 'INVITED',
      },
    });
  }

  async startAttempt(assignmentId: string, durationMinutes = 60) {
    const existing = await this.prisma.assessment_attempts.findFirst({
      where: { assignment_id: assignmentId },
      orderBy: { attempt_no: 'desc' },
    });

    const nextAttemptNo = existing ? existing.attempt_no + 1 : 1;
    const deadline = new Date(Date.now() + durationMinutes * 60 * 1000);

    return this.prisma.$transaction(async (tx) => {
      // Mark assignment as IN_PROGRESS
      await tx.assessment_assignments.update({
        where: { id: assignmentId },
        data: { status: 'IN_PROGRESS' },
      });

      return tx.assessment_attempts.create({
        data: {
          assignment_id: assignmentId,
          attempt_no: nextAttemptNo,
          status: 'IN_PROGRESS',
          deadline_at: deadline,
          started_at: new Date(),
        },
      });
    });
  }

  async submitAnswer(data: {
    attemptId: string;
    questionId: string;
    selectedOptionIds?: string[];
    submittedCode?: string;
    language?: string;
    textAnswer?: string;
    isPasted?: boolean; // Flag to detect clipboard paste attempts
    pasteLength?: number;
  }) {
    // 1. Anti-Cheat Enforcement: Code Copy-Paste Blocking
    if (data.isPasted || (data.pasteLength && data.pasteLength > 0)) {
      // Record security violation event in DB
      await this.prisma.violation_events.create({
        data: {
          attempt_id: data.attemptId,
          idempotency_key: `paste-violation-${Date.now()}-${Math.random().toString(36).substring(7)}`,
          event_type: 'CLIPBOARD_PASTE_DETECTED',
          classification: 'QUALIFYING',
          severity: 'HIGH',
          event_payload: {
            questionId: data.questionId,
            pasteLength: data.pasteLength || data.submittedCode?.length || 0,
            message: 'Candidate attempted to copy-paste external code into exam editor.',
          },
          counted_for_threshold: true,
        },
      });

      throw new Error('Copy-paste is strictly disabled during the assessment. Please type your code directly.');
    }

    return this.prisma.candidate_answers.upsert({
      where: {
        attempt_id_question_id: {
          attempt_id: data.attemptId,
          question_id: data.questionId,
        },
      },
      update: {
        code_answer: data.submittedCode ?? null,
        language: data.language ?? null,
        text_answer: data.textAnswer ?? null,
        saved_at: new Date(),
      },
      create: {
        attempt_id: data.attemptId,
        question_id: data.questionId,
        code_answer: data.submittedCode ?? null,
        language: data.language ?? null,
        text_answer: data.textAnswer ?? null,
      },
    });
  }

  async recordCodeExecution(data: {
    attemptId: string;
    questionId: string;
    language: string;
    sourceCode: string;
    executionStatus: 'QUEUED' | 'RUNNING' | 'COMPLETED' | 'FAILED' | 'CANCELLED';
    resultSummary?: any;
  }) {
    return this.prisma.code_execution_records.create({
      data: {
        attempt_id: data.attemptId,
        question_id: data.questionId,
        language: data.language,
        source_code: data.sourceCode,
        execution_status: data.executionStatus,
        result_summary: data.resultSummary ?? Prisma.JsonNull,
        started_at: new Date(),
        finished_at: new Date(),
      },
    });
  }

  async submitAttempt(attemptId: string) {
    return this.prisma.assessment_attempts.update({
      where: { id: attemptId },
      data: {
        status: 'SUBMITTED',
        submitted_at: new Date(),
      },
    });
  }
}

export const postgresAssessmentRepository = new PostgresAssessmentRepository();
