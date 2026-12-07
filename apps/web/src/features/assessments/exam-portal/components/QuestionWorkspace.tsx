import React from 'react';
import { Bookmark, Check, ChevronLeft, ChevronRight, Code2 } from 'lucide-react';
import type { ExamQuestion } from '../types';

interface QuestionWorkspaceProps {
  question: ExamQuestion;
  questionIndex: number;
  totalQuestions: number;
  candidateWatermark?: string;
  selectedOptionIds: string[];
  textAnswer: string;
  isMarked: boolean;
  isSubmitting: boolean;
  onToggleOption: (questionId: string, optionId: string, isMulti: boolean) => void;
  onChangeTextAnswer: (questionId: string, value: string) => void;
  onClearResponse: (questionId: string) => void;
  onToggleMarkAndNext: () => void;
  onPrev: () => void;
  onNext: () => void;
  onOpenSubmitModal: () => void;
}

export const QuestionWorkspace: React.FC<QuestionWorkspaceProps> = ({
  question,
  questionIndex,
  totalQuestions,
  candidateWatermark,
  selectedOptionIds,
  textAnswer,
  isMarked,
  isSubmitting,
  onToggleOption,
  onChangeTextAnswer,
  onClearResponse,
  onToggleMarkAndNext,
  onPrev,
  onNext,
  onOpenSubmitModal,
}) => {
  const isMulti = question.questionType === 'MULTIPLE_CHOICE';
  const hasOptions = Array.isArray(question.options) && question.options.length > 0;
  const isTextOrCode = !hasOptions || question.questionType === 'SUBJECTIVE' || question.questionType === 'CODING';

  const codeLines = (textAnswer || ' ').split('\n').length;

  return (
    <div className="flex-1 flex flex-col justify-between bg-[#f6f7f4] min-h-[calc(100vh-3.5rem)] antialiased">
      {/* Main Scrollable Question + Answer Area */}
      <div className="p-6 sm:p-8 lg:p-10 space-y-6 flex-1 max-w-5xl w-full mx-auto">
        {/* Question Prompt Card with Crisp Diagonal Watermark */}
        <div className="relative rounded-2xl border border-[#dbe3dc] bg-white p-6 sm:p-8 overflow-hidden shadow-xs">
          {candidateWatermark && (
            <div
              aria-hidden="true"
              className="pointer-events-none select-none absolute -inset-10 grid grid-cols-3 gap-x-10 gap-y-12 -rotate-12 opacity-[0.085] text-sm font-semibold tracking-wide text-[#141c18] overflow-hidden"
            >
              {Array.from({ length: 18 }).map((_, i) => (
                <span key={i} className="whitespace-nowrap text-center">
                  {candidateWatermark}
                </span>
              ))}
            </div>
          )}

          <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 mb-4 pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-[#234d39] uppercase tracking-wider">
                Question {questionIndex + 1} of {totalQuestions}
              </span>
              {isMulti && (
                <span className="px-2 py-0.5 rounded bg-[#eef1eb] border border-[#dbe3dc] text-[10px] font-semibold text-[#234d39]">
                  Multiple Select (Select all that apply)
                </span>
              )}
              {isTextOrCode && (
                <span className="px-2 py-0.5 rounded bg-slate-100 text-[10px] font-semibold text-slate-700">
                  Coding / Subjective
                </span>
              )}
            </div>

            <div className="flex items-center gap-2 text-xs font-mono">
              <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 font-semibold">
                +{question.weightage} Marks
              </span>
              {typeof question.negativeMarks === 'number' && question.negativeMarks > 0 && (
                <span className="px-2 py-0.5 rounded bg-rose-50 text-rose-700 font-semibold">
                  -{question.negativeMarks} Neg
                </span>
              )}
            </div>
          </div>

          <p className="relative z-10 text-sm sm:text-[15px] font-medium text-slate-900 leading-relaxed whitespace-pre-wrap select-none">
            {question.questionText}
          </p>
        </div>

        {/* Answer Area */}
        <div className="relative rounded-2xl border border-[#dbe3dc] bg-white p-6 sm:p-8 shadow-xs overflow-hidden">
          {candidateWatermark && (
            <div
              aria-hidden="true"
              className="pointer-events-none select-none absolute -inset-10 grid grid-cols-3 gap-x-10 gap-y-12 -rotate-12 opacity-[0.06] text-sm font-semibold tracking-wide text-[#141c18] overflow-hidden"
            >
              {Array.from({ length: 18 }).map((_, i) => (
                <span key={i} className="whitespace-nowrap text-center">
                  {candidateWatermark}
                </span>
              ))}
            </div>
          )}
          <div className="relative z-10 text-xs font-semibold text-[#526058] uppercase tracking-[0.14em] mb-4">
            {isTextOrCode ? 'Code / Written Answer:' : 'Answer:'}
          </div>

          {isTextOrCode ? (
            <div className="rounded-xl border border-slate-200 overflow-hidden bg-slate-50">
              <div className="px-4 py-2 bg-slate-100 border-b border-slate-200 flex items-center justify-between text-xs text-slate-600">
                <span className="inline-flex items-center gap-1.5 font-semibold">
                  <Code2 className="w-3.5 h-3.5 text-[#234d39]" />
                  Solution Editor
                </span>
                <span className="font-mono">{textAnswer.length} chars</span>
              </div>
              <div className="flex font-mono text-xs sm:text-sm">
                {/* Line Numbers Gutter */}
                <div className="py-3 px-3 bg-slate-100/80 border-r border-slate-200 text-slate-400 text-right select-none leading-6">
                  {Array.from({ length: Math.max(10, codeLines) }).map((_, i) => (
                    <div key={i}>{i + 1}</div>
                  ))}
                </div>
                <textarea
                  value={textAnswer}
                  onChange={(e) => onChangeTextAnswer(question.id, e.target.value)}
                  rows={Math.max(10, codeLines)}
                  spellCheck={false}
                  placeholder="// Write your code or subjective answer here..."
                  className="flex-1 p-3 bg-white text-slate-900 focus:outline-none resize-y leading-6"
                />
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {question.options.map((opt) => {
                const isSelected = selectedOptionIds.includes(opt.id);
                return (
                  <label
                    key={opt.id}
                    onClick={() => onToggleOption(question.id, opt.id, isMulti)}
                    className={`relative z-10 w-full py-2.5 text-[15px] leading-relaxed flex items-center gap-3.5 cursor-pointer transition-colors ${
                      isSelected
                        ? 'text-[#141c18] font-semibold'
                        : 'text-[#3a4a41] hover:text-[#141c18]'
                    }`}
                  >
                    {/* Radio for SINGLE_CHOICE (including statement-combination a/b/c/d), Checkbox for MULTIPLE_CHOICE */}
                    {isMulti ? (
                      <span
                        className={`w-4 h-4 rounded flex items-center justify-center border shrink-0 ${
                          isSelected
                            ? 'bg-[#234d39] border-[#234d39] text-white'
                            : 'border-slate-400 bg-white'
                        }`}
                      >
                        {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                      </span>
                    ) : (
                      <span
                        className={`w-4 h-4 rounded-full flex items-center justify-center border shrink-0 ${
                          isSelected ? 'border-[#234d39]' : 'border-slate-400'
                        }`}
                      >
                        {isSelected && <span className="w-2 h-2 rounded-full bg-[#234d39]" />}
                      </span>
                    )}

                    <span className="leading-snug">{opt.text}</span>
                  </label>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Bottom Pod.ai Action Bar */}
      <div className="sticky bottom-0 z-20 bg-white border-t border-slate-200 px-6 py-3.5 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onPrev}
          disabled={questionIndex === 0}
          className="px-4 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed text-xs sm:text-sm font-medium text-slate-700 flex items-center gap-1 cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" />
          Previous
        </button>

        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => onClearResponse(question.id)}
            className="text-xs sm:text-sm font-medium text-[#234d39] hover:underline cursor-pointer"
          >
            Clear Answer
          </button>

          <button
            type="button"
            onClick={onToggleMarkAndNext}
            className={`px-3 py-1.5 rounded-lg border text-xs font-medium flex items-center gap-1.5 cursor-pointer ${
              isMarked
                ? 'bg-[#234d39] border-purple-600 text-white'
                : 'border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            <Bookmark className="w-3.5 h-3.5" />
            {isMarked ? 'Marked' : 'Mark for Review'}
          </button>
        </div>

        <div className="flex items-center gap-2.5">
          {questionIndex < totalQuestions - 1 ? (
            <button
              type="button"
              onClick={onNext}
              className="px-5 py-2 rounded-lg bg-[#234d39] hover:bg-[#1a3b2c] text-white text-xs sm:text-sm font-semibold flex items-center gap-1 cursor-pointer shadow-2xs"
            >
              Next
              <ChevronRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenSubmitModal}
              disabled={isSubmitting}
              className="px-5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs sm:text-sm font-semibold cursor-pointer shadow-2xs"
            >
              {isSubmitting ? 'Submitting...' : 'Submit Test'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
