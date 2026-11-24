import React from 'react';
import {
  X,
  Award,
  CheckCircle2,
  XCircle,
  Clock,
  Briefcase,
  HelpCircle,
  FileCheck2,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';

export interface ScorecardModalProps {
  evaluation: {
    id?: string;
    candidateName: string;
    candidateEmail: string;
    driveTitle?: string;
    assessmentTitle: string;
    totalMarks: number;
    obtainedMarks: number;
    percentage: number;
    passed: boolean;
    isMeritQualified?: boolean;
    submittedAt?: string | Date;
    questionDetails?: Array<{
      questionId?: string;
      questionText: string;
      weightage: number;
      negativeMarks?: number;
      awardedMarks: number;
      candidateAnswers: string[];
      correctAnswers: string[];
      isCorrect: boolean;
    }>;
  } | null;
  onClose: () => void;
  onShortlistSelection?: (candidateEmail: string) => void;
}

export const ScorecardModal: React.FC<ScorecardModalProps> = ({
  evaluation,
  onClose,
  onShortlistSelection,
}) => {
  if (!evaluation) return null;

  const {
    candidateName,
    candidateEmail,
    driveTitle,
    assessmentTitle,
    totalMarks,
    obtainedMarks,
    percentage,
    passed,
    submittedAt,
    questionDetails = [],
  } = evaluation;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm animate-fade-in">
      <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[90vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden">
        {/* Modal Header */}
        <div className="p-5 border-b border-slate-100 flex items-start justify-between bg-gradient-to-r from-slate-50 to-[#caf0f8]/20">
          <div>
            <div className="flex items-center gap-2">
              <Award className="w-5 h-5 text-[#0077b6]" />
              <h2 className="text-base font-bold text-slate-900 tracking-tight">
                Candidate Assessment Scorecard
              </h2>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Objective technical grading and question-level evaluation details
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Content */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1 text-slate-700">
          {/* Candidate & Assessment Meta Banner */}
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <h3 className="text-sm font-bold text-slate-900">{candidateName}</h3>
              <p className="text-xs text-slate-500 font-mono">{candidateEmail}</p>
              {driveTitle && (
                <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#0077b6] mt-1">
                  <Briefcase className="w-3.5 h-3.5" />
                  <span>Drive: {driveTitle}</span>
                </div>
              )}
            </div>

            <div className="sm:text-right space-y-1">
              <span className="text-xs font-semibold text-slate-500">Assessment:</span>
              <p className="text-sm font-bold text-slate-800">{assessmentTitle}</p>
              {submittedAt && (
                <div className="flex items-center sm:justify-end gap-1 text-[11px] text-slate-400">
                  <Clock className="w-3 h-3" />
                  <span>Submitted: {new Date(submittedAt).toLocaleString()}</span>
                </div>
              )}
            </div>
          </div>

          {/* Score Summary Metrics */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-center">
              <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                Total Score
              </span>
              <div className="text-2xl font-black text-slate-900 mt-1">
                {obtainedMarks} <span className="text-sm font-semibold text-slate-400">/ {totalMarks}</span>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-center">
              <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                Percentage
              </span>
              <div className="text-2xl font-black text-[#0077b6] mt-1">
                {percentage}%
              </div>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-center">
              <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                Result
              </span>
              <div className="mt-1">
                {passed ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Passed & Qualified
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200">
                    <XCircle className="w-3.5 h-3.5" /> Below Passing Score
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Question Breakdown Section */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                <FileCheck2 className="w-4 h-4 text-[#0077b6]" />
                Question-Wise Breakdown ({questionDetails.length > 0 ? questionDetails.length : 'Automated Objective Scoring'})
              </h4>
            </div>

            {questionDetails.length === 0 ? (
              <div className="p-6 rounded-xl bg-slate-50 border border-slate-200 text-center space-y-1 text-xs text-slate-500">
                <HelpCircle className="w-6 h-6 mx-auto text-slate-400 mb-1" />
                <p className="font-semibold text-slate-700">Detailed itemized questions not logged in this session.</p>
                <p>Overall objective evaluation was verified with total marks {obtainedMarks} / {totalMarks}.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {questionDetails.map((q, idx) => (
                  <div
                    key={q.questionId || idx}
                    className={`p-4 rounded-xl border transition-colors ${
                      q.isCorrect
                        ? 'bg-emerald-50/40 border-emerald-200'
                        : 'bg-rose-50/30 border-rose-200'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1">
                        <span className="text-[11px] font-bold text-slate-400 uppercase">
                          Question {idx + 1}
                        </span>
                        <p className="text-xs font-bold text-slate-900">{q.questionText}</p>
                      </div>
                      <div className="text-right shrink-0">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-bold ${
                            q.isCorrect
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-rose-100 text-rose-800'
                          }`}
                        >
                          {q.isCorrect ? <CheckCircle2 className="w-3 h-3" /> : <XCircle className="w-3 h-3" />}
                          {q.awardedMarks} / {q.weightage} marks
                        </span>
                      </div>
                    </div>

                    <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                      <div className="p-2 rounded-lg bg-white/80 border border-slate-200/60">
                        <span className="font-semibold text-slate-500">Candidate Choice:</span>
                        <p className="text-slate-800 font-medium mt-0.5">
                          {q.candidateAnswers?.length ? q.candidateAnswers.join(', ') : '(No answer selected)'}
                        </p>
                      </div>

                      <div className="p-2 rounded-lg bg-white/80 border border-slate-200/60">
                        <span className="font-semibold text-slate-500">Correct Answer:</span>
                        <p className="text-slate-800 font-medium mt-0.5">
                          {q.correctAnswers?.length ? q.correctAnswers.join(', ') : 'Verified Answer Key'}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Modal Footer */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
          <Button variant="outline" onClick={onClose}>
            Close
          </Button>

          {passed && onShortlistSelection && (
            <Button
              variant="primary"
              onClick={() => {
                onShortlistSelection(candidateEmail);
                onClose();
              }}
              className="flex items-center gap-2"
            >
              <Award className="w-4 h-4" />
              Promote Candidate to Selection
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};
