import React, { useState, useMemo } from 'react';
import {
  Trophy,
  Filter,
  Search,
  Sliders,
  CheckCircle2,
  XCircle,
  Clock,
  ArrowRight,
  Save,
} from 'lucide-react';
import type { RecruitmentDrive, ApplicationItem } from '../../types';
import { DriveContextSelector } from '../DriveContextSelector';
import {
  useDriveMeritQualification,
  useApplyMeritQualification,
} from '../../hooks/useRecruitment';
import { useAllEvaluations } from '@/features/assessments/hooks/useAssessments';
import { EmptyState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';

interface MeritListSectionProps {
  drives: RecruitmentDrive[];
  selectedDriveId: string;
  onSelectDrive: (driveId: string) => void;
  applications: ApplicationItem[];
  isLoading: boolean;
  onNavigateToSelection: (driveId: string) => void;
  isAdmin: boolean;
}

export interface RankedMeritCandidate {
  rank: number;
  applicationId: string;
  candidateName: string;
  candidateEmail: string;
  assessmentMarks: number | null;
  interviewMarks: number | null;
  finalScore: number;
  finalPercentage: number;
  qualificationStatus: 'QUALIFIED' | 'NOT_QUALIFIED' | 'PENDING_EVALUATION';
  application: ApplicationItem;
}

export const MeritListSection: React.FC<MeritListSectionProps> = ({
  drives,
  selectedDriveId,
  onSelectDrive,
  applications,
  isLoading,
  onNavigateToSelection,
  isAdmin,
}) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'QUALIFIED' | 'NOT_QUALIFIED' | 'PENDING'>('ALL');

  // Admin Merit Configuration State
  const [cutoffType, setCutoffType] = useState<'PERCENTAGE' | 'SCORE'>('PERCENTAGE');
  const [cutoffValue, setCutoffValue] = useState<number>(60);
  const [saveSuccessMessage, setSaveSuccessMessage] = useState('');

  // Live queries & mutations
  const { data: meritConfigData } = useDriveMeritQualification(selectedDriveId);
  const { mutate: applyMeritRule, isPending: isSavingRule } = useApplyMeritQualification();
  const { data: allEvaluations = [] } = useAllEvaluations();

  // Active saved rule from backend
  const activeRule = meritConfigData?.activeRule;

  // Initialize input values when active rule loads
  React.useEffect(() => {
    if (activeRule) {
      if (activeRule.cutoffType) setCutoffType(activeRule.cutoffType);
      if (activeRule.cutoffValue !== undefined) setCutoffValue(activeRule.cutoffValue);
    }
  }, [activeRule]);

  // Compute final merit score and rank for candidates of this drive
  const rankedCandidates = useMemo(() => {
    if (!selectedDriveId) return [];

    const effectiveCutoffType = activeRule?.cutoffType || cutoffType;
    const effectiveCutoffValue = activeRule?.cutoffValue !== undefined ? activeRule.cutoffValue : cutoffValue;

    const driveApps = applications.filter((app) => app.drive_id === selectedDriveId);

    const candidatesList = driveApps.map((app) => {
      const candidate = app.candidates;
      const assignments = app.assessment_assignments || [];
      const latestAssignment = assignments[0];
      const attempts = latestAssignment?.assessment_attempts || [];
      const latestAttempt = attempts[0];
      const assessmentResult = latestAttempt?.assessment_results;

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
          : 100;

      const interviews: any[] = (app as any).interviews || [];
      const latestInterview = interviews[0];
      const interviewFeedback = latestInterview?.interview_feedback?.[0];
      const interviewMarks = interviewFeedback?.rating !== undefined ? Number(interviewFeedback.rating) : null;

      // Calculate final composite score
      let finalScore = 0;
      let finalPercentage = 0;
      let hasValidScore = false;

      if (assessmentMarks !== null && interviewMarks !== null) {
        finalScore = Number(((assessmentMarks + interviewMarks) / 2).toFixed(1));
        finalPercentage = Number(finalScore.toFixed(1));
        hasValidScore = true;
      } else if (assessmentMarks !== null) {
        finalScore = Number(assessmentMarks.toFixed(1));
        finalPercentage = Number(((assessmentMarks / maxAssessmentMarks) * 100).toFixed(1));
        hasValidScore = true;
      } else if (interviewMarks !== null) {
        finalScore = Number(interviewMarks.toFixed(1));
        finalPercentage = Number(interviewMarks.toFixed(1));
        hasValidScore = true;
      }

      let qualificationStatus: 'QUALIFIED' | 'NOT_QUALIFIED' | 'PENDING_EVALUATION' = 'PENDING_EVALUATION';

      if (hasValidScore) {
        const thresholdMetric = effectiveCutoffType === 'PERCENTAGE' ? finalPercentage : finalScore;
        if (thresholdMetric >= effectiveCutoffValue) {
          qualificationStatus = 'QUALIFIED';
        } else {
          qualificationStatus = 'NOT_QUALIFIED';
        }
      }

      return {
        applicationId: app.id,
        candidateName: candidate?.full_name || 'Candidate',
        candidateEmail: candidate?.email || '',
        assessmentMarks,
        interviewMarks,
        finalScore,
        finalPercentage,
        qualificationStatus,
        application: app,
      };
    });

    // Sort descending by finalScore
    candidatesList.sort((a, b) => b.finalScore - a.finalScore);

    // Assign rank
    return candidatesList.map((c, index) => ({
      ...c,
      rank: index + 1,
    }));
  }, [applications, selectedDriveId, allEvaluations, activeRule, cutoffType, cutoffValue]);

  // Filter candidates by search and qualification status
  const filteredRanked = useMemo(() => {
    return rankedCandidates.filter((c) => {
      const matchesSearch =
        search.trim() === '' ||
        c.candidateName.toLowerCase().includes(search.toLowerCase()) ||
        c.candidateEmail.toLowerCase().includes(search.toLowerCase());

      const matchesStatus =
        statusFilter === 'ALL' ||
        (statusFilter === 'QUALIFIED' && c.qualificationStatus === 'QUALIFIED') ||
        (statusFilter === 'NOT_QUALIFIED' && c.qualificationStatus === 'NOT_QUALIFIED') ||
        (statusFilter === 'PENDING' && c.qualificationStatus === 'PENDING_EVALUATION');

      return matchesSearch && matchesStatus;
    });
  }, [rankedCandidates, search, statusFilter]);

  // Qualification Summary
  const summary = useMemo(() => {
    let qualified = 0;
    let notQualified = 0;
    let pending = 0;
    for (const c of rankedCandidates) {
      if (c.qualificationStatus === 'QUALIFIED') qualified++;
      else if (c.qualificationStatus === 'NOT_QUALIFIED') notQualified++;
      else pending++;
    }
    return {
      total: rankedCandidates.length,
      qualified,
      notQualified,
      pending,
    };
  }, [rankedCandidates]);

  const handleSaveCutoffRule = () => {
    if (!selectedDriveId) return;
    applyMeritRule(
      {
        driveId: selectedDriveId,
        cutoffType,
        cutoffValue: Number(cutoffValue),
      },
      {
        onSuccess: () => {
          setSaveSuccessMessage('Merit qualification rule applied successfully for this drive.');
          setTimeout(() => setSaveSuccessMessage(''), 4000);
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

      {/* Admin Merit Qualification Configuration Bar */}
      <div className="rounded-3xl border border-black/[0.05] dark:border-white/10 bg-white dark:bg-[#161619] bg-gradient-to-r from-indigo-50/40 via-white to-sky-50/40 p-5 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[#111111] text-white shadow-2xs">
                <Sliders className="w-4 h-4" />
              </div>
              <h3 className="text-sm font-semibold tracking-[-0.02em] text-[#111111] dark:text-stone-100 tracking-tight">
                Admin Merit Qualification Rule
              </h3>
              {activeRule && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#ecfccb] text-[#3f6212] border border-[#d9f99d] dark:bg-lime-400/15 dark:text-lime-300 dark:border-lime-400/20">
                  Applied: Cutoff &ge; {activeRule.cutoffValue}
                  {activeRule.cutoffType === 'PERCENTAGE' ? '%' : ' Marks'}
                </span>
              )}
            </div>
          </div>

          {/* Config Controls */}
          {isAdmin && (
            <div className="flex items-center gap-3 flex-wrap">
              <div className="flex items-center gap-1.5 bg-white px-2.5 py-1.5 rounded-xl border border-slate-200 shadow-2xs">
                <span className="text-xs font-bold text-[#6b6b66] dark:text-zinc-300">Metric:</span>
                <select
                  value={cutoffType}
                  onChange={(e) => setCutoffType(e.target.value as any)}
                  className="text-xs font-bold text-[#111111] dark:text-stone-100 bg-transparent focus:outline-hidden"
                >
                  <option value="PERCENTAGE">Percentage (%)</option>
                  <option value="SCORE">Raw Score Marks</option>
                </select>
              </div>

              <div className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-xl border border-slate-200 shadow-2xs">
                <span className="text-xs font-bold text-[#6b6b66] dark:text-zinc-300">Cutoff:</span>
                <input
                  type="number"
                  min="0"
                  max={cutoffType === 'PERCENTAGE' ? 100 : 500}
                  step="1"
                  value={cutoffValue}
                  onChange={(e) => setCutoffValue(Number(e.target.value))}
                  className="w-16 text-xs font-semibold tracking-[-0.02em] text-[#111111] focus:outline-hidden text-center border-b border-black/[0.06] dark:border-white/10"
                />
                <span className="text-xs font-bold text-slate-400">
                  {cutoffType === 'PERCENTAGE' ? '%' : 'pts'}
                </span>
              </div>

              <button
                type="button"
                onClick={handleSaveCutoffRule}
                disabled={isSavingRule}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-[#111111] hover:bg-[#111111] rounded-xl shadow-xs transition-colors cursor-pointer disabled:opacity-50"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{isSavingRule ? 'Saving...' : 'Apply Cutoff Rule'}</span>
              </button>
            </div>
          )}
        </div>

        {saveSuccessMessage && (
          <div className="mt-3 p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-800 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{saveSuccessMessage}</span>
          </div>
        )}

        {/* Qualification Summary Counter Cards */}
        <div className="mt-4 pt-4 border-t border-black/[0.06] dark:border-white/10/80 grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="p-2.5 rounded-xl bg-white/80 border border-slate-200/80">
            <span className="text-[10px] font-bold text-slate-400 uppercase">Total Evaluated</span>
            <div className="text-base font-semibold tracking-[-0.02em] text-[#111111] dark:text-stone-100">{summary.total}</div>
          </div>
          <div className="p-2.5 rounded-xl bg-emerald-50/80 border border-emerald-200/80">
            <span className="text-[10px] font-bold text-emerald-600 uppercase">Qualified</span>
            <div className="text-base font-semibold tracking-[-0.02em] text-emerald-700">{summary.qualified}</div>
          </div>
          <div className="p-2.5 rounded-xl bg-rose-50/80 border border-rose-200/80">
            <span className="text-[10px] font-bold text-rose-600 uppercase">Not Qualified</span>
            <div className="text-base font-semibold tracking-[-0.02em] text-rose-700">{summary.notQualified}</div>
          </div>
          <div className="p-2.5 rounded-xl bg-slate-50/80 border border-slate-200/80">
            <span className="text-[10px] font-bold text-slate-400 uppercase">Pending Marks</span>
            <div className="text-base font-semibold tracking-[-0.02em] text-[#6b6b66] dark:text-zinc-400">{summary.pending}</div>
          </div>
        </div>
      </div>

      {/* Toolbar: Search, Filters & Selection CTA */}
      <div className="rounded-3xl border border-black/[0.05] dark:border-white/10 bg-white dark:bg-[#161619] p-4 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Trophy className="w-4.5 h-4.5 text-amber-500" />
          <h2 className="text-sm font-medium tracking-[-0.015em] text-[#111111] dark:text-stone-100">
            Official Merit Ranking List ({filteredRanked.length})
          </h2>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <div className="relative min-w-[200px]">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search candidate..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 text-xs rounded-xl border border-slate-200 bg-white focus:outline-hidden focus:border-[#111111]"
            />
          </div>

          <div className="flex items-center gap-1.5">
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as any)}
              className="text-xs font-bold text-slate-700 bg-white border border-slate-200 rounded-xl px-2.5 py-1.5 focus:outline-hidden focus:border-[#111111]"
            >
              <option value="ALL">All Candidates ({rankedCandidates.length})</option>
              <option value="QUALIFIED">Qualified Only ({summary.qualified})</option>
              <option value="NOT_QUALIFIED">Not Qualified ({summary.notQualified})</option>
              <option value="PENDING">Pending Evaluation ({summary.pending})</option>
            </select>
          </div>

          <button
            type="button"
            onClick={() => onNavigateToSelection(selectedDriveId)}
            className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-bold text-white bg-[#111111] hover:bg-[#27272a] rounded-xl shadow-xs transition-colors cursor-pointer"
          >
            <span>Proceed to Selection ({summary.qualified})</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Merit List Table */}
      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="p-4 rounded-xl border border-slate-200 bg-white dark:bg-[#161619] border border-black/[0.05] dark:border-white/10">
              <Skeleton className="h-5 w-1/3 rounded-md" />
              <Skeleton className="h-4 w-1/2 mt-2 rounded-md" />
            </div>
          ))}
        </div>
      ) : filteredRanked.length === 0 ? (
        <EmptyState
          title="No candidates ranked in merit list yet"
          description="Complete assessment evaluation and interview scoring to generate merit rankings."
          icon={<Trophy className="w-6 h-6 text-amber-500" />}
        />
      ) : (
        <div className="rounded-3xl border border-black/[0.05] dark:border-white/10 bg-white dark:bg-[#161619] overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#e8e8e4]/40 border-b border-black/[0.06] dark:border-white/10 text-[#6b6b66] dark:text-zinc-300 font-bold uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="py-3 px-4">Rank</th>
                  <th className="py-3 px-4">Candidate</th>
                  <th className="py-3 px-4">Assessment Marks</th>
                  <th className="py-3 px-4">Interview Marks</th>
                  <th className="py-3 px-4">Final Composite Score</th>
                  <th className="py-3 px-4">Final Percentage</th>
                  <th className="py-3 px-4 text-right">Qualification Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredRanked.map((c) => (
                  <tr
                    key={c.applicationId}
                    className={`hover:bg-slate-50/70 transition-colors ${
                      c.rank === 1
                        ? 'bg-amber-50/30'
                        : c.qualificationStatus === 'NOT_QUALIFIED'
                        ? 'opacity-60 bg-slate-50/20'
                        : ''
                    }`}
                  >
                    {/* Rank */}
                    <td className="py-3 px-4 font-semibold tracking-[-0.02em]">
                      <div className="flex items-center gap-1.5">
                        {c.rank === 1 && <Trophy className="w-4 h-4 text-amber-500" />}
                        <span
                          className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold tracking-[-0.02em] ${
                            c.rank === 1
                              ? 'bg-amber-100 text-amber-800'
                              : c.rank === 2
                              ? 'bg-slate-200 text-slate-700'
                              : c.rank === 3
                              ? 'bg-amber-50 text-amber-700'
                              : 'bg-slate-100 text-[#6b6b66] dark:text-zinc-400'
                          }`}
                        >
                          #{c.rank}
                        </span>
                      </div>
                    </td>

                    {/* Candidate */}
                    <td className="py-3 px-4 font-bold text-[#111111] dark:text-stone-100">
                      <div>{c.candidateName}</div>
                      <div className="text-[11px] font-normal text-slate-400 font-mono">
                        {c.candidateEmail}
                      </div>
                    </td>

                    {/* Assessment Marks */}
                    <td className="py-3 px-4">
                      {c.assessmentMarks !== null ? (
                        <span className="font-medium tracking-[-0.015em] text-slate-800">{c.assessmentMarks}</span>
                      ) : (
                        <span className="text-slate-400 italic">-</span>
                      )}
                    </td>

                    {/* Interview Marks */}
                    <td className="py-3 px-4">
                      {c.interviewMarks !== null ? (
                        <span className="font-medium tracking-[-0.015em] text-slate-800">{c.interviewMarks}</span>
                      ) : (
                        <span className="text-slate-400 italic">-</span>
                      )}
                    </td>

                    {/* Final Score */}
                    <td className="py-3 px-4">
                      <span className="font-semibold tracking-[-0.02em] text-[#111111] text-sm bg-[#f2f2f0] px-2 py-0.5 rounded-md border border-black/[0.06] dark:border-white/10">
                        {c.finalScore}
                      </span>
                    </td>

                    {/* Final Percentage */}
                    <td className="py-3 px-4 font-bold text-slate-700">
                      {c.finalPercentage > 0 ? `${c.finalPercentage}%` : '-'}
                    </td>

                    {/* Qualification Status Badge */}
                    <td className="py-3 px-4 text-right">
                      {c.qualificationStatus === 'QUALIFIED' ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-[#ecfccb] text-[#3f6212] border border-[#d9f99d] dark:bg-lime-400/15 dark:text-lime-300 dark:border-lime-400/20">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                          QUALIFIED
                        </span>
                      ) : c.qualificationStatus === 'NOT_QUALIFIED' ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-[#ffe4e6] text-[#be123c] border border-[#fecdd3] dark:bg-rose-400/15 dark:text-rose-300 dark:border-rose-400/20">
                          <XCircle className="w-3.5 h-3.5 text-rose-600" />
                          NOT QUALIFIED
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-[#6b6b66] dark:text-zinc-300 border border-slate-300">
                          <Clock className="w-3.5 h-3.5" />
                          PENDING EVAL
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
