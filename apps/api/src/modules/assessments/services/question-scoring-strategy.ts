import type { QuestionType } from '../domain/assessment.types.js';

export interface QuestionEvaluationContext {
  questionId: string;
  questionText: string;
  questionType: QuestionType;
  weightage: number;
  negativeMarks: number;
  correctOptionIds: string[];
  candidateSelectedOptionIds: string[];
}

export interface QuestionScoringResult {
  awardedMarks: number;
  isCorrect: boolean;
  hasAnswered: boolean;
  evaluationNote?: string;
}

export interface IQuestionScoringStrategy {
  scoreQuestion(context: QuestionEvaluationContext): QuestionScoringResult;
}

/**
 * Isolated Question Scoring Strategy
 *
 * NOTE ON BUSINESS RULES (PENDING PRODUCT APPROVAL):
 * 1. Multiple-Choice Scoring Policy:
 *    - Current implementation: Exact-Match (all correct choices must match, without extraneous choices).
 *    - Status: [PENDING PRODUCT APPROVAL]. Partial-credit scoring algorithms (e.g. fractional credit
 *      per option, or proportional deductions for incorrect inclusions) must remain configurable here
 *      and require explicit product committee signoff before being locked.
 * 2. Unanswered Question Scoring Policy:
 *    - Current implementation: 0 marks penalty (neither positive weightage nor negative penalty).
 *    - Status: [PENDING PRODUCT APPROVAL]. Any alternative penalty or mandatory-attempt policy must be
 *      configured here upon product approval.
 */
export class ConfigurableQuestionScoringStrategy implements IQuestionScoringStrategy {
  scoreQuestion(context: QuestionEvaluationContext): QuestionScoringResult {
    const {
      weightage,
      negativeMarks,
      correctOptionIds,
      candidateSelectedOptionIds,
    } = context;

    const hasAnswered = candidateSelectedOptionIds.length > 0;

    // Rule for Unanswered Questions [PENDING PRODUCT APPROVAL]
    // Currently configured as: 0 marks awarded, 0 penalty.
    if (!hasAnswered) {
      return {
        awardedMarks: 0,
        isCorrect: false,
        hasAnswered: false,
        evaluationNote: 'Unanswered: 0 marks (Pending final product scoring policy approval)',
      };
    }

    // Sort IDs for canonical string comparison
    const sortedCandidate = [...candidateSelectedOptionIds].sort().join(',');
    const sortedCorrect = [...correctOptionIds].sort().join(',');

    // Multiple-Choice Scoring Rule [PENDING PRODUCT APPROVAL]
    // Currently configured as: Exact-Match objective evaluation.
    if (sortedCandidate === sortedCorrect) {
      return {
        awardedMarks: weightage,
        isCorrect: true,
        hasAnswered: true,
        evaluationNote: 'Exact match: Full positive weightage awarded',
      };
    }

    // Incorrect answer penalty deduction
    return {
      awardedMarks: -negativeMarks,
      isCorrect: false,
      hasAnswered: true,
      evaluationNote: 'Incorrect attempt: Negative marking deduction applied',
    };
  }
}

