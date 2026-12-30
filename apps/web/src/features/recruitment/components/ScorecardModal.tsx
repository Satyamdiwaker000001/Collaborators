import React, { useState, useEffect } from 'react';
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
  interviewId?: string;
  initialInterviewMarks?: {
    rating?: number;
    recommendation?: string;
    notes?: string;
  };
  onSaveInterviewMarks?: (payload: {
    interviewId: string;
    rating: number;
    recommendation: string;
    comments?: string;
  }) => Promise<void> | void;
}

export const ScorecardModal: React.FC<ScorecardModalProps> = ({
  evaluation,
  onClose,
  onShortlistSelection,
  interviewId,
  initialInterviewMarks,
  onSaveInterviewMarks,
}) => {
  const [techScore, setTechScore] = useState(20);
  const [problemScore, setProblemScore] = useState(20);
  const [commScore, setCommScore] = useState(20);
  const [domainScore, setDomainScore] = useState(20);
  const [recommendation, setRecommendation] = useState('RECOMMENDED');
  const [notes, setNotes] = useState('');
  const [isSavingMarks, setIsSavingMarks] = useState(false);
  const [marksSavedMsg, setMarksSavedMsg] = useState('');

  useEffect(() => {
    if (initialInterviewMarks?.rating !== undefined) {
      const base = Math.round(initialInterviewMarks.rating / 4);
      const rem = initialInterviewMarks.rating - base * 4;
      setTechScore(Math.min(25, Math.max(0, base + rem)));
      setProblemScore(Math.min(25, Math.max(0, base)));
      setCommScore(Math.min(25, Math.max(0, base)));
      setDomainScore(Math.min(25, Math.max(0, base)));
    }
    if (initialInterviewMarks?.recommendation) {
      setRecommendation(initialInterviewMarks.recommendation);
    }
    if (initialInterviewMarks?.notes) {
      setNotes(initialInterviewMarks.notes);
    }
    setMarksSavedMsg('');
  }, [evaluation?.candidateEmail, initialInterviewMarks]);

  if (!evaluation) return null;

  const totalInterviewScore = techScore + problemScore + commScore + domainScore;
  const combinedScore = Math.round((evaluation.percentage + totalInterviewScore) / 2);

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
        <div className="p-5 border-b border-slate-100 flex items-start justify-between bg-gradient-to-r from-slate-50 to-[#e8e8e4]/20">
          <div>
            <div className="flex items-center gap-2">
              <Award className="w-5 h-5 text-[#111111]" />
              <h2 className="text-base font-bold text-[#111111] dark:text-stone-100 tracking-tight">
                Candidate Assessment Scorecard
              </h2>
            </div>
            <p className="text-xs text-[#6b6b66] dark:text-zinc-400 mt-1">
              Objective technical grading and question-level evaluation details
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-[#6b6b66] dark:text-zinc-300 hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Content */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1 text-slate-700">
          {/* Candidate & Assessment Meta Banner */}
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <h3 className="text-sm font-bold text-[#111111] dark:text-stone-100">{candidateName}</h3>
              <p className="text-xs text-[#6b6b66] dark:text-zinc-400 font-mono">{candidateEmail}</p>
              {driveTitle && (
                <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#111111] mt-1">
                  <Briefcase className="w-3.5 h-3.5" />
                  <span>Drive: {driveTitle}</span>
                </div>
              )}
            </div>

            <div className="sm:text-right space-y-1">
              <span className="text-xs font-semibold text-[#6b6b66] dark:text-zinc-400">Assessment:</span>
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
              <div className="text-2xl font-semibold tracking-[-0.02em] text-[#111111] dark:text-stone-100 mt-1">
                {obtainedMarks} <span className="text-sm font-semibold text-slate-400">/ {totalMarks}</span>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-center">
              <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                Percentage
              </span>
              <div className="text-2xl font-semibold tracking-[-0.02em] text-[#111111] mt-1">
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
              <h4 className="text-xs font-bold text-[#111111] dark:text-stone-100 uppercase tracking-wider flex items-center gap-1.5">
                <FileCheck2 className="w-4 h-4 text-[#111111]" />
                Question-Wise Breakdown ({questionDetails.length > 0 ? questionDetails.length : 'Automated Objective Scoring'})
              </h4>
            </div>

            {questionDetails.length === 0 ? (
              <div className="p-6 rounded-xl bg-slate-50 border border-slate-200 text-center space-y-1 text-xs text-[#6b6b66] dark:text-zinc-400">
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
                        <p className="text-xs font-bold text-[#111111] dark:text-stone-100">{q.questionText}</p>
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
                      <div className="p-2 rounded-full bg-white/80 border border-slate-200/60">
                        <span className="font-semibold text-[#6b6b66] dark:text-zinc-400">Candidate Choice:</span>
                        <p className="text-slate-800 font-medium mt-0.5">
                          {q.candidateAnswers?.length ? q.candidateAnswers.join(', ') : '(No answer selected)'}
                        </p>
                      </div>

                      <div className="p-2 rounded-full bg-white/80 border border-slate-200/60">
                        <span className="font-semibold text-[#6b6b66] dark:text-zinc-400">Correct Answer:</span>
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

          {/* Per-Candidate Interview & Final Marksheet Input */}
          <div className="p-5 rounded-2xl bg-[#f2f2f0]/70 border border-black/[0.06] dark:border-white/10 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-black/[0.06] dark:border-white/10 pb-3">
              <div>
                <h3 className="text-sm font-bold text-[#111111] flex items-center gap-2">
                  <Award className="w-4 h-4 text-[#111111]" />
                  Per-Candidate Interview &amp; Final Marksheet
                </h3>
                <p className="text-[11px] text-[#6b6b66]">
                  Enter rubric marks (0–25 each) for {candidateName}. Combined score averages Assessment ({Math.round(percentage)}%) &amp; Interview ({totalInterviewScore}%).
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-1 rounded-full bg-white border border-black/[0.06] dark:border-white/10 text-xs font-bold text-[#111111]">
                  Interview: {totalInterviewScore}/100
                </span>
                <span className="px-2.5 py-1 rounded-full bg-[#111111] text-white text-xs font-bold">
                  Combined: {combinedScore}%
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {[
                { label: 'Technical & Coding', value: techScore, setter: setTechScore },
                { label: 'Problem Solving', value: problemScore, setter: setProblemScore },
                { label: 'Communication', value: commScore, setter: setCommScore },
                { label: 'System / Domain', value: domainScore, setter: setDomainScore },
              ].map((item) => (
                <div key={item.label} className="bg-white p-3 rounded-xl border border-black/[0.06] dark:border-white/10 space-y-1.5">
                  <label className="text-[11px] font-semibold text-[#6b6b66] block">
                    {item.label} (0–25)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={25}
                    value={item.value}
                    onChange={(e) => item.setter(Math.min(25, Math.max(0, Number(e.target.value) || 0)))}
                    className="w-full px-2.5 py-1.5 rounded-full bg-[#eef2f7] text-sm font-bold text-[#111111] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#111111]/20"
                  />
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="text-[11px] font-semibold text-[#6b6b66] block mb-1">
                  Recommendation
                </label>
                <select
                  value={recommendation}
                  onChange={(e) => setRecommendation(e.target.value)}
                  className="w-full px-3 py-2 rounded-full bg-white border border-black/[0.06] dark:border-white/10 text-xs font-semibold text-[#111111] focus:outline-none focus:ring-2 focus:ring-[#111111]/20"
                >
                  <option value="RECOMMENDED">RECOMMENDED</option>
                  <option value="HOLD">HOLD</option>
                  <option value="REJECTED">REJECTED</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="text-[11px] font-semibold text-[#6b6b66] block mb-1">
                  Evaluator Notes
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Key strengths, coding clarity, or interview remarks..."
                  className="w-full px-3 py-2 rounded-full bg-white border border-black/[0.06] dark:border-white/10 text-xs text-[#111111] focus:outline-none focus:ring-2 focus:ring-[#111111]/20"
                />
              </div>
            </div>

            <div className="flex items-center justify-between pt-1">
              <div className="text-xs">
                {marksSavedMsg && (
                  <span className="text-emerald-700 font-semibold">{marksSavedMsg}</span>
                )}
                {!interviewId && (
                  <span className="text-amber-700">
                    Schedule an interview for this candidate first to persist interview marks.
                  </span>
                )}
              </div>
              {interviewId && onSaveInterviewMarks && (
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  disabled={isSavingMarks}
                  onClick={async () => {
                    setIsSavingMarks(true);
                    setMarksSavedMsg('');
                    try {
                      await onSaveInterviewMarks({
                        interviewId,
                        rating: totalInterviewScore,
                        recommendation,
                        comments: notes.trim() || undefined,
                      });
                      setMarksSavedMsg('Marksheet saved!');
                    } finally {
                      setIsSavingMarks(false);
                    }
                  }}
                >
                  {isSavingMarks ? 'Saving...' : 'Save Marksheet'}
                </Button>
              )}
            </div>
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
