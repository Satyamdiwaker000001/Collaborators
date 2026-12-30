import React, { useState, useMemo } from 'react';
import {
  Award,
  Calendar,
  Search,
  X,
  Sparkles,
} from 'lucide-react';
import type { RecruitmentDrive, ApplicationItem } from '../../types';
import { DriveContextSelector } from '../DriveContextSelector';
import { ScorecardModal } from '../ScorecardModal';
import {
  useScheduleInterview,
  useSubmitInterviewMarks,
} from '../../hooks/useRecruitment';
import { useAllEvaluations } from '@/features/assessments/hooks/useAssessments';
import { EmptyState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';

interface EvaluationSectionProps {
  drives: RecruitmentDrive[];
  selectedDriveId: string;
  onSelectDrive: (driveId: string) => void;
  applications: ApplicationItem[];
  isLoading: boolean;
  onNavigateToMerit: (driveId: string) => void;
  isAdmin: boolean;
}

export const EvaluationSection: React.FC<EvaluationSectionProps> = ({
  drives,
  selectedDriveId,
  onSelectDrive,
  applications,
  isLoading,
  onNavigateToMerit,
}) => {
  const [search, setSearch] = useState('');

  // Scorecard modal state
  const [selectedEvaluation, setSelectedEvaluation] = useState<any | null>(null);

  // Schedule Interview modal state
  const [schedulingApp, setSchedulingApp] = useState<ApplicationItem | null>(null);
  const [interviewDate, setInterviewDate] = useState('');
  const [interviewDuration, setInterviewDuration] = useState(45);
  const [interviewMode, setInterviewMode] = useState('VIRTUAL');
  const [interviewUrl, setInterviewUrl] = useState('');

  // Interview Marking modal state
  const [markingInterview, setMarkingInterview] = useState<{
    interviewId: string;
    candidateName: string;
    currentRating?: number;
  } | null>(null);
  const [interviewRating, setInterviewRating] = useState<number>(80);
  const [interviewRecommendation, setInterviewRecommendation] = useState('RECOMMENDED');
  const [interviewNotes, setInterviewNotes] = useState('');

  // API hooks
  const { data: allEvaluations = [] } = useAllEvaluations();
  const { mutate: scheduleInterview, isPending: isScheduling } = useScheduleInterview();
  const { mutate: submitInterviewMarks, isPending: isSubmittingMarks } = useSubmitInterviewMarks();

  // Filter applications for the active drive that have reached the evaluation stage
  const driveApplications = useMemo(() => {
    if (!selectedDriveId) return [];
    return applications.filter((app) => {
      if (app.drive_id !== selectedDriveId) return false;
      const hasAssessment = app.assessment_assignments && app.assessment_assignments.length > 0;
      const hasInterviews = (app as any).interviews && (app as any).interviews.length > 0;
      const isEligibleStatus =
        app.status === 'ASSESSMENT_COMPLETED' ||
        app.status === 'ASSESSMENT_PENDING' ||
        app.status === 'SHORTLISTED' ||
        app.status === 'SELECTED';

      return hasAssessment || hasInterviews || isEligibleStatus;
    });
  }, [applications, selectedDriveId]);

  const filteredCandidates = useMemo(() => {
    return driveApplications.filter((app) => {
      const candidate = app.candidates;
      const matchesSearch =
        search.trim() === '' ||
        (candidate?.full_name && candidate.full_name.toLowerCase().includes(search.toLowerCase())) ||
        (candidate?.email && candidate.email.toLowerCase().includes(search.toLowerCase()));

      return matchesSearch;
    });
  }, [driveApplications, search]);

  const handleScheduleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!schedulingApp || !interviewDate) return;

    scheduleInterview(
      {
        applicationId: schedulingApp.id,
        scheduledAt: new Date(interviewDate).toISOString(),
        durationMinutes: Number(interviewDuration),
        mode: interviewMode,
        locationOrUrl: interviewUrl.trim() || undefined,
      },
      {
        onSuccess: () => {
          setSchedulingApp(null);
          setInterviewDate('');
          setInterviewUrl('');
        },
      }
    );
  };

  const handleMarkingSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!markingInterview) return;

    submitInterviewMarks(
      {
        interviewId: markingInterview.interviewId,
        rating: Number(interviewRating),
        recommendation: interviewRecommendation,
        feedback: interviewNotes.trim() || undefined,
      },
      {
        onSuccess: () => {
          setMarkingInterview(null);
          setInterviewNotes('');
        },
      }
    );
  };

  return (
    <div className="space-y-5">
      {/* Drive Context Selector */}
      <DriveContextSelector
        drives={drives}
        selectedDriveId={selectedDriveId}
        onSelectDrive={onSelectDrive}
      />

      {/* Toolbar: Heading, Search & Merit CTA */}
      <div className="rounded-3xl border border-black/[0.05] dark:border-white/10 bg-white dark:bg-[#161619] p-4 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#f2f2f0] text-[#111111] border border-black/[0.06] dark:border-white/10">
            <Award className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#6b6b66] dark:text-zinc-400">
              Evaluation & Interview Workspace
            </h2>
            <span className="text-sm font-medium tracking-[-0.015em] text-[#111111] dark:text-stone-100">
              Technical Assessment & Interview Marks ({filteredCandidates.length})
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="relative min-w-[220px]">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search candidate name or email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 text-xs rounded-xl border border-slate-200 bg-white focus:outline-hidden focus:border-[#111111]"
            />
            {search && (
              <button
                onClick={() => setSearch('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#6b6b66] dark:text-zinc-300"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => onNavigateToMerit(selectedDriveId)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold text-white bg-[#111111] hover:bg-[#111111] rounded-xl shadow-xs transition-colors cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>View Merit List</span>
          </button>
        </div>
      </div>

      {/* Evaluation Table */}
      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="p-4 rounded-xl border border-slate-200 bg-white dark:bg-[#161619] border border-black/[0.05] dark:border-white/10">
              <Skeleton className="h-5 w-1/3 rounded-md" />
              <Skeleton className="h-4 w-1/2 mt-2 rounded-md" />
            </div>
          ))}
        </div>
      ) : filteredCandidates.length === 0 ? (
        <EmptyState
          title="No candidates in evaluation stage"
          description="Candidates will appear here after shortlisting and completing their technical assessments or interview scheduling."
          icon={<Award className="w-6 h-6 text-[#111111]" />}
        />
      ) : (
        <div className="rounded-3xl border border-black/[0.05] dark:border-white/10 bg-white dark:bg-[#161619] overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#e8e8e4]/40 border-b border-black/[0.06] dark:border-white/10 text-[#6b6b66] dark:text-zinc-300 font-bold uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="py-3 px-4">Candidate</th>
                  <th className="py-3 px-4">Assessment Score</th>
                  <th className="py-3 px-4">Exam Status</th>
                  <th className="py-3 px-4">Interview Status</th>
                  <th className="py-3 px-4">Interview Marks</th>
                  <th className="py-3 px-4">Final Combined Marks</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredCandidates.map((app) => {
                  const candidate = app.candidates;
                  const assignments = app.assessment_assignments || [];
                  const latestAssignment = assignments[0];
                  const attempts = latestAssignment?.assessment_attempts || [];
                  const latestAttempt = attempts[0];
                  const assessmentResult = latestAttempt?.assessment_results;

                  // Find evaluation in allEvaluations by candidate email
                  const matchingEval = allEvaluations.find(
                    (ev: any) =>
                      ev.candidateEmail?.toLowerCase() === candidate?.email?.toLowerCase() ||
                      ev.candidateId === candidate?.id
                  );

                  const assessmentMarks =
                    assessmentResult?.obtained_marks !== undefined
                      ? Number(assessmentResult.obtained_marks)
                      : matchingEval?.obtainedMarks !== undefined
                      ? Number(matchingEval.obtainedMarks)
                      : null;

                  const maxAssessmentMarks =
                    assessmentResult?.maximum_marks !== undefined
                      ? Number(assessmentResult.maximum_marks)
                      : matchingEval?.maximumMarks !== undefined
                      ? Number(matchingEval.maximumMarks)
                      : null;

                  const assessmentPercentage =
                    assessmentMarks !== null && maxAssessmentMarks
                      ? ((assessmentMarks / maxAssessmentMarks) * 100).toFixed(1)
                      : null;

                  // Interview Details
                  const interviews: any[] = (app as any).interviews || [];
                  const latestInterview = interviews[0];
                  const interviewFeedback = latestInterview?.interview_feedback?.[0];
                  const interviewMarks = interviewFeedback?.rating !== undefined ? Number(interviewFeedback.rating) : null;

                  // Combined marks
                  const finalMarks =
                    assessmentMarks !== null && interviewMarks !== null
                      ? ((assessmentMarks + interviewMarks) / 2).toFixed(1)
                      : assessmentMarks !== null
                      ? assessmentMarks.toFixed(1)
                      : interviewMarks !== null
                      ? interviewMarks.toFixed(1)
                      : 'Pending';

                  return (
                    <tr key={app.id} className="hover:bg-slate-50/70 transition-colors">
                      {/* Candidate Column */}
                      <td className="py-3 px-4 font-bold text-[#111111] dark:text-stone-100">
                        <div>{candidate?.full_name || 'Anonymous Candidate'}</div>
                        <div className="text-[11px] font-normal text-slate-400 font-mono">
                          {candidate?.email}
                        </div>
                      </td>

                      {/* Assessment Score */}
                      <td className="py-3 px-4">
                        {assessmentMarks !== null ? (
                          <div>
                            <span className="font-medium tracking-[-0.015em] text-[#111111] dark:text-stone-100 text-sm">
                              {assessmentMarks}
                            </span>
                            <span className="text-[11px] text-slate-400"> / {maxAssessmentMarks}</span>
                            {assessmentPercentage && (
                              <div className="text-[10px] font-bold text-emerald-600">
                                {assessmentPercentage}%
                              </div>
                            )}
                          </div>
                        ) : (
                          <span className="text-slate-400 italic text-[11px]">Not Attempted</span>
                        )}
                      </td>

                      {/* Exam Status Badge */}
                      <td className="py-3 px-4">
                        {latestAssignment ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#f2f2f0] text-[#111111] border border-black/[0.06] dark:border-white/10">
                            {latestAssignment.status}
                          </span>
                        ) : (
                          <span className="text-slate-400 text-[11px]">Unassigned</span>
                        )}
                      </td>

                      {/* Interview Status */}
                      <td className="py-3 px-4">
                        {latestInterview ? (
                          <div>
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                latestInterview.status === 'COMPLETED'
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                  : 'bg-amber-50 text-amber-700 border border-amber-200'
                              }`}
                            >
                              {latestInterview.status}
                            </span>
                            {latestInterview.scheduled_at && (
                              <div className="text-[10px] text-slate-400 mt-0.5">
                                {new Date(latestInterview.scheduled_at).toLocaleDateString()}
                              </div>
                            )}
                          </div>
                        ) : (
                          <span className="text-slate-400 text-[11px] italic">Not Scheduled</span>
                        )}
                      </td>

                      {/* Interview Marks */}
                      <td className="py-3 px-4">
                        {interviewMarks !== null ? (
                          <span className="font-medium tracking-[-0.015em] text-[#111111] dark:text-stone-100 text-sm">
                            {interviewMarks} / 100
                          </span>
                        ) : latestInterview ? (
                          <span className="text-amber-600 font-semibold text-[11px]">Pending Marks</span>
                        ) : (
                          <span className="text-slate-400 text-[11px]">-</span>
                        )}
                      </td>

                      {/* Final Combined Marks */}
                      <td className="py-3 px-4">
                        <span className="font-semibold tracking-[-0.02em] text-[#111111] text-sm bg-[#f2f2f0] px-2.5 py-1 rounded-lg border border-black/[0.06] dark:border-white/10">
                          {finalMarks}
                        </span>
                      </td>

                      {/* Actions */}
                      <td className="py-3 px-4 text-right space-x-1.5">
                        {/* Scorecard action */}
                        {matchingEval && (
                          <button
                            type="button"
                            onClick={() => setSelectedEvaluation(matchingEval)}
                            className="px-2.5 py-1 text-xs font-bold text-[#111111] bg-[#f2f2f0] hover:bg-[#e8e8e4] border border-black/[0.06] dark:border-white/10 rounded-lg transition-colors cursor-pointer"
                          >
                            Scorecard
                          </button>
                        )}

                        {/* Interview Actions */}
                        {!latestInterview && (
                          <button
                            type="button"
                            onClick={() => {
                              setSchedulingApp(app);
                              setInterviewDate(new Date().toISOString().slice(0, 16));
                            }}
                            className="px-2.5 py-1 text-xs font-bold text-slate-700 bg-white hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors cursor-pointer"
                          >
                            Schedule Interview
                          </button>
                        )}

                        {latestInterview && latestInterview.status !== 'COMPLETED' && (
                          <button
                            type="button"
                            onClick={() =>
                              setMarkingInterview({
                                interviewId: latestInterview.id,
                                candidateName: candidate?.full_name || 'Candidate',
                                currentRating: interviewMarks || 80,
                              })
                            }
                            className="px-2.5 py-1 text-xs font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg transition-colors cursor-pointer"
                          >
                            Mark Interview
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Scorecard Modal */}
      {selectedEvaluation && (() => {
        const matchedApp = applications.find(
          (a) =>
            a.candidates?.email?.toLowerCase() ===
            selectedEvaluation.candidateEmail?.toLowerCase()
        ) as any;
        const latestInterview = matchedApp?.interviews?.[0];
        const latestFeedback = latestInterview?.interview_feedback?.[0];

        return (
          <ScorecardModal
            evaluation={selectedEvaluation}
            interviewId={latestInterview?.id}
            initialInterviewMarks={
              latestFeedback
                ? {
                    rating: latestFeedback.overall_rating,
                    recommendation: latestFeedback.recommendation,
                    notes: latestFeedback.comments,
                  }
                : undefined
            }
            onSaveInterviewMarks={async (payload) => {
              await new Promise<void>((resolve, reject) => {
                submitInterviewMarks(payload, {
                  onSuccess: () => resolve(),
                  onError: (err) => reject(err),
                });
              });
            }}
            onClose={() => setSelectedEvaluation(null)}
            onShortlistSelection={() => {
              setSelectedEvaluation(null);
              onNavigateToMerit(selectedDriveId);
            }}
          />
        );
      })()}

      {/* Schedule Interview Modal */}
      {schedulingApp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-white border border-black/[0.06] dark:border-white/10 shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Calendar className="w-5 h-5 text-[#111111]" />
                <h3 className="font-medium tracking-[-0.015em] text-sm text-[#111111] dark:text-stone-100">Schedule Candidate Interview</h3>
              </div>
              <button
                type="button"
                onClick={() => setSchedulingApp(null)}
                className="text-slate-400 hover:text-[#6b6b66] dark:text-zinc-300"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="text-xs text-[#6b6b66] dark:text-zinc-400">
              Candidate:{' '}
              <span className="font-bold text-slate-800">
                {schedulingApp.candidates?.full_name} ({schedulingApp.candidates?.email})
              </span>
            </div>

            <form onSubmit={handleScheduleSubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Interview Date & Time <span className="text-red-500">*</span>
                </label>
                <input
                  type="datetime-local"
                  value={interviewDate}
                  onChange={(e) => setInterviewDate(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-hidden focus:border-[#111111]"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Duration (Mins)</label>
                  <input
                    type="number"
                    min="15"
                    max="180"
                    value={interviewDuration}
                    onChange={(e) => setInterviewDuration(Number(e.target.value))}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-hidden focus:border-[#111111]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Mode</label>
                  <select
                    value={interviewMode}
                    onChange={(e) => setInterviewMode(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-hidden focus:border-[#111111]"
                  >
                    <option value="VIRTUAL">Virtual / Online Meeting</option>
                    <option value="IN_PERSON">In Person / On-site</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Meeting Link or Location URL
                </label>
                <input
                  type="text"
                  placeholder="e.g. https://meet.google.com/xyz-abc"
                  value={interviewUrl}
                  onChange={(e) => setInterviewUrl(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-hidden focus:border-[#111111]"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setSchedulingApp(null)}
                  className="px-3 py-1.5 text-xs font-bold text-[#6b6b66] dark:text-zinc-300 hover:bg-slate-100 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isScheduling}
                  className="px-4 py-1.5 text-xs font-bold text-white bg-[#111111] hover:bg-[#27272a] rounded-xl shadow-xs"
                >
                  {isScheduling ? 'Scheduling...' : 'Save Schedule'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Interview Marking Modal */}
      {markingInterview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-white border border-black/[0.06] dark:border-white/10 shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Award className="w-5 h-5 text-emerald-600" />
                <h3 className="font-medium tracking-[-0.015em] text-sm text-[#111111] dark:text-stone-100">Record Interview Marks</h3>
              </div>
              <button
                type="button"
                onClick={() => setMarkingInterview(null)}
                className="text-slate-400 hover:text-[#6b6b66] dark:text-zinc-300"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="text-xs text-[#6b6b66] dark:text-zinc-400">
              Candidate: <span className="font-bold text-slate-800">{markingInterview.candidateName}</span>
            </div>

            <form onSubmit={handleMarkingSubmit} className="space-y-3.5">
              <div>
                <div className="flex items-center justify-between text-xs font-bold text-slate-700 mb-1">
                  <span>Interview Marks / Score (Scale 0 - 100)</span>
                  <span className="text-sm font-semibold tracking-[-0.02em] text-emerald-600">{interviewRating} / 100</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  step="1"
                  value={interviewRating}
                  onChange={(e) => setInterviewRating(Number(e.target.value))}
                  className="w-full accent-emerald-600 cursor-pointer"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Recommendation</label>
                <select
                  value={interviewRecommendation}
                  onChange={(e) => setInterviewRecommendation(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-hidden focus:border-[#111111]"
                >
                  <option value="STRONG_HIRE">Strong Hire</option>
                  <option value="RECOMMENDED">Recommended</option>
                  <option value="BORDERLINE">Borderline / Neutral</option>
                  <option value="NOT_RECOMMENDED">Not Recommended</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Interviewer Assessment Feedback Notes
                </label>
                <textarea
                  placeholder="Candidate demonstrated clean problem solving and clear communication..."
                  value={interviewNotes}
                  onChange={(e) => setInterviewNotes(e.target.value)}
                  rows={3}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-hidden focus:border-[#111111]"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setMarkingInterview(null)}
                  className="px-3 py-1.5 text-xs font-bold text-[#6b6b66] dark:text-zinc-300 hover:bg-slate-100 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingMarks}
                  className="px-4 py-1.5 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl shadow-xs"
                >
                  {isSubmittingMarks ? 'Saving...' : 'Submit Marks'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
