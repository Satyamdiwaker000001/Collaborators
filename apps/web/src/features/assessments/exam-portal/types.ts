import type { CandidateExamViewData } from '@/types';

export type ExamStage = 'LOGIN' | 'INSPECTION' | 'SYSTEM_CHECK' | 'EXAM' | 'COMPLETED';

export type QuestionVisitStatus =
  | 'UNVISITED'
  | 'NOT_ANSWERED'
  | 'ANSWERED'
  | 'MARKED_FOR_REVIEW'
  | 'ANSWERED_AND_MARKED';

export interface ProctoringViolation {
  id: string;
  eventType:
    | 'TAB_SWITCH'
    | 'WINDOW_BLUR'
    | 'FULLSCREEN_EXIT'
    | 'COPY_PASTE_ATTEMPT'
    | 'CONTEXT_MENU_ATTEMPT'
    | 'DEVTOOLS_SHORTCUT'
    | 'CAMERA_DISCONNECTED';
  message: string;
  timestamp: string;
}

export interface SystemCheckStatus {
  camera: 'IDLE' | 'GRANTED' | 'DENIED';
  microphone: 'IDLE' | 'GRANTED' | 'DENIED' | 'UNSUPPORTED';
  fullscreenSupported: boolean;
  networkOnline: boolean;
  isSafeExamBrowser: boolean;
}

export type ExamQuestion = Omit<CandidateExamViewData['questions'][number], 'questionType'> & {
  questionType: string;
  negativeMarks?: number;
};
