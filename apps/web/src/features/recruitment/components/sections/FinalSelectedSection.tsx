import React, { useState, useMemo } from 'react';
import {
  CheckCircle2,
  ShieldCheck,
  UserCheck,
  Sparkles,
  AlertTriangle,
  Copy,
  Check,
} from 'lucide-react';
import type { RecruitmentDrive, ApplicationItem } from '../../types';
import { DriveContextSelector } from '../DriveContextSelector';
import {
  useDriveMeritQualification,
  useBatchRecruitCandidates,
} from '../../hooks/useRecruitment';
import { useAllEvaluations } from '@/features/assessments/hooks/useAssessments';

interface FinalSelectedSectionProps {
  drives: RecruitmentDrive[];
  selectedDriveId: string;
  onSelectDrive: (driveId: string) => void;
  applications: ApplicationItem[];
  isLoading: boolean;
  isAdmin: boolean;
}

export const FinalSelectedSection: React.FC<FinalSelectedSectionProps> = ({
  drives,
  selectedDriveId,
  onSelectDrive,
  applications,
  isAdmin,
}) => {
  const [selectedAppIds, setSelectedAppIds] = useState<string[]>([]);
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
  const [provisionSuccessMsg, setProvisionSuccessMsg] = useState('');
  const [copiedEmail, setCopiedEmail] = useState<string | null>(null);

  const { data: meritConfigData } = useDriveMeritQualification(selectedDriveId);
  const { data: allEvaluations = [] } = useAllEvaluations();
  const { mutate: batchRecruit, isPending: isRecruiting } = useBatchRecruitCandidates();

  const activeRule = meritConfigData?.activeRule;
  const activeDrive = drives.find((d) => d.id === selectedDriveId);

  // Compute eligible qualified candidates and already provisioned candidates
  const { eligibleCandidates, provisionedCandidates } = useMemo(() => {
    if (!selectedDriveId) return { eligibleCandidates: [], provisionedCandidates: [] };

    const effectiveCutoffType = activeRule?.cutoffType || 'PERCENTAGE';
    const effectiveCutoffValue = activeRule?.cutoffValue !== undefined ? activeRule.cutoffValue : 60;

    const driveApps = applications.filter((app) => app.drive_id === selectedDriveId);

    const eligible: any[] = [];
    const provisioned: any[] = [];

    for (const app of driveApps) {
      const candidate = app.candidates;
      const isAlreadyRecruited = app.status === 'SELECTED';
      const selection = (app as any).selections;
      const provRecord = selection?.provisioning_records;

      if (isAlreadyRecruited || provRecord) {
        provisioned.push({
          applicationId: app.id,
          candidateName: candidate?.full_name || 'Candidate',
          candidateEmail: candidate?.email || '',
          officialEmail: provRecord?.official_email || null,
          developerCode: provRecord?.developer_code || 'DEV-INTERNAL',
          provisionedAt: provRecord?.completed_at || app.updated_at,
          application: app,
        });
        continue;
      }

      // Check qualification status for unrecruited candidates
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

      let finalScore = 0;
      let finalPercentage = 0;
      let hasScore = false;

      if (assessmentMarks !== null && interviewMarks !== null) {
        finalScore = Number(((assessmentMarks + interviewMarks) / 2).toFixed(1));
        finalPercentage = Number(finalScore.toFixed(1));
        hasScore = true;
      } else if (assessmentMarks !== null) {
        finalScore = Number(assessmentMarks.toFixed(1));
        finalPercentage = Number(((assessmentMarks / maxAssessmentMarks) * 100).toFixed(1));
        hasScore = true;
      } else if (interviewMarks !== null) {
        finalScore = Number(interviewMarks.toFixed(1));
        finalPercentage = Number(interviewMarks.toFixed(1));
        hasScore = true;
      }

      const metric = effectiveCutoffType === 'PERCENTAGE' ? finalPercentage : finalScore;
      const isQualified = hasScore && metric >= effectiveCutoffValue;

      if (isQualified && app.status !== 'REJECTED' && app.status !== 'NOT_SELECTED') {
        eligible.push({
          applicationId: app.id,
          candidateName: candidate?.full_name || 'Candidate',
          candidateEmail: candidate?.email || '',
          finalScore,
          finalPercentage,
          application: app,
        });
      }
    }

    return { eligibleCandidates: eligible, provisionedCandidates: provisioned };
  }, [applications, selectedDriveId, activeRule, allEvaluations]);

  // Selection Checkbox logic
  const handleToggleSelectAll = () => {
    if (selectedAppIds.length === eligibleCandidates.length) {
      setSelectedAppIds([]);
    } else {
      setSelectedAppIds(eligibleCandidates.map((c) => c.applicationId));
    }
  };

  const handleToggleCandidate = (id: string) => {
    setSelectedAppIds((prev) =>
      prev.includes(id) ? prev.filter((appId) => appId !== id) : [...prev, id]
    );
  };

  const handleExecuteRecruitment = () => {
    if (selectedAppIds.length === 0 || !selectedDriveId) return;

    batchRecruit(
      {
        driveId: selectedDriveId,
        applicationIds: selectedAppIds,
      },
      {
        onSuccess: (res) => {
          setIsConfirmModalOpen(false);
          setSelectedAppIds([]);
          setProvisionSuccessMsg(
            `Successfully recruited and provisioned ${res.recruitedCount || selectedAppIds.length} Developer accounts!`
          );
          setTimeout(() => setProvisionSuccessMsg(''), 5000);
        },
      }
    );
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedEmail(text);
    setTimeout(() => setCopiedEmail(null), 2000);
  };

  return (
    <div className="space-y-5">
      {/* Drive Context Selector */}
      <DriveContextSelector
        drives={drives}
        selectedDriveId={selectedDriveId}
        onSelectDrive={onSelectDrive}
      />

      {/* Recruitment Status Header Bar */}
      <div className="rounded-3xl border border-black/[0.05] dark:border-white/10 bg-white dark:bg-[#161619] border border-emerald-200 bg-gradient-to-r from-emerald-50/40 via-white to-sky-50/40 p-5 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-600 text-white shadow-2xs">
                <CheckCircle2 className="w-4 h-4" />
              </div>
              <h2 className="text-sm font-semibold tracking-[-0.02em] text-[#111111] dark:text-stone-100 tracking-tight">
                Final Selection & Developer Provisioning
              </h2>
            </div>
            <p className="text-xs text-[#6b6b66] dark:text-zinc-400 mt-1 max-w-xl">
              Confirm final recruitment of qualified merit candidates. Authorized execution provisions official internal Developer accounts and updates the Members directory.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            {isAdmin && eligibleCandidates.length > 0 && (
              <button
                type="button"
                onClick={() => setIsConfirmModalOpen(true)}
                disabled={selectedAppIds.length === 0 || isRecruiting}
                className="inline-flex items-center gap-2 px-5 py-2 text-xs font-semibold tracking-[-0.02em] text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 rounded-xl shadow-xs transition-all cursor-pointer"
              >
                <UserCheck className="w-4 h-4" />
                <span>
                  Recruit Selected ({selectedAppIds.length})
                </span>
              </button>
            )}
          </div>
        </div>

        {provisionSuccessMsg && (
          <div className="mt-3 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-800 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{provisionSuccessMsg}</span>
          </div>
        )}

        {/* Counter summary */}
        <div className="mt-4 pt-4 border-t border-emerald-100 grid grid-cols-2 sm:grid-cols-3 gap-3">
          <div className="p-3 rounded-xl bg-white/80 border border-slate-200/80">
            <span className="text-[10px] font-bold text-slate-400 uppercase">Eligible for Selection</span>
            <div className="text-lg font-semibold tracking-[-0.02em] text-[#111111] dark:text-stone-100 mt-0.5">{eligibleCandidates.length}</div>
          </div>
          <div className="p-3 rounded-xl bg-[#f2f2f0] border border-black/[0.06] dark:border-white/10/80">
            <span className="text-[10px] font-bold text-[#111111] uppercase">Selected via Checkbox</span>
            <div className="text-lg font-semibold tracking-[-0.02em] text-[#111111] mt-0.5">{selectedAppIds.length}</div>
          </div>
          <div className="p-3 rounded-xl bg-[#f2f2f0] border border-black/[0.06] dark:border-white/10/80">
            <span className="text-[10px] font-bold text-[#111111] uppercase">Active Recruited Developers</span>
            <div className="text-lg font-semibold tracking-[-0.02em] text-[#111111] mt-0.5">{provisionedCandidates.length}</div>
          </div>
        </div>
      </div>

      {/* Part A: Eligible Qualified Candidates Awaiting Recruitment */}
      <div className="rounded-3xl border border-black/[0.05] dark:border-white/10 bg-white dark:bg-[#161619] overflow-hidden shadow-xs">
        <div className="px-5 py-3.5 bg-[#f2f2f0]/70 dark:bg-white/[0.06] border-b border-black/[0.06] dark:border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#111111]" />
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
              Merit-Qualified Candidates Awaiting Final Confirmation ({eligibleCandidates.length})
            </h3>
          </div>
          {eligibleCandidates.length > 0 && isAdmin && (
            <label className="flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={selectedAppIds.length === eligibleCandidates.length && eligibleCandidates.length > 0}
                onChange={handleToggleSelectAll}
                className="w-4 h-4 text-[#111111] rounded-sm focus:ring-0 cursor-pointer"
              />
              <span>Select All Eligible ({eligibleCandidates.length})</span>
            </label>
          )}
        </div>

        {eligibleCandidates.length === 0 ? (
          <div className="p-8 text-center text-xs text-[#6b6b66] dark:text-zinc-400">
            No candidates awaiting final confirmation. Candidates must score &ge; cutoff in Merit List to qualify.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50/60 border-b border-slate-100 text-[#6b6b66] dark:text-zinc-400 font-bold uppercase text-[10px]">
                <tr>
                  <th className="py-2.5 px-4 w-10">Select</th>
                  <th className="py-2.5 px-4">Candidate Profile</th>
                  <th className="py-2.5 px-4">Final Score</th>
                  <th className="py-2.5 px-4">Final Percentage</th>
                  <th className="py-2.5 px-4">Merit Qualification</th>
                  <th className="py-2.5 px-4 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {eligibleCandidates.map((c) => {
                  const isChecked = selectedAppIds.includes(c.applicationId);
                  return (
                    <tr
                      key={c.applicationId}
                      className={`hover:bg-slate-50/70 transition-colors ${
                        isChecked ? 'bg-[#f2f2f0]' : ''
                      }`}
                    >
                      <td className="py-3 px-4">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => handleToggleCandidate(c.applicationId)}
                          className="w-4 h-4 text-[#111111] rounded-sm cursor-pointer"
                        />
                      </td>
                      <td className="py-3 px-4 font-bold text-[#111111] dark:text-stone-100">
                        <div>{c.candidateName}</div>
                        <div className="text-[11px] font-normal text-slate-400 font-mono">
                          {c.candidateEmail}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <span className="font-medium tracking-[-0.015em] text-[#111111]">{c.finalScore}</span>
                      </td>
                      <td className="py-3 px-4 font-bold text-slate-700">
                        {c.finalPercentage}%
                      </td>
                      <td className="py-3 px-4">
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#ecfccb] text-[#3f6212] border border-[#d9f99d] dark:bg-lime-400/15 dark:text-lime-300 dark:border-lime-400/20">
                          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                          QUALIFIED
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <span className="text-[11px] font-semibold text-[#6b6b66] dark:text-zinc-400">
                          Ready for Provisioning
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Part B: Already Recruited & Provisioned Developers */}
      <div className="rounded-3xl border border-black/[0.05] dark:border-white/10 bg-white dark:bg-[#161619] overflow-hidden shadow-xs">
        <div className="px-5 py-3.5 bg-[#f2f2f0] border-b border-black/[0.06] dark:border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#111111]" />
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#111111]">
              Confirmed Recruits & Provisioned Developers ({provisionedCandidates.length})
            </h3>
          </div>
          <span className="text-[11px] font-semibold text-[#111111]">
            Active in Members Directory
          </span>
        </div>

        {provisionedCandidates.length === 0 ? (
          <div className="p-8 text-center text-xs text-[#6b6b66] dark:text-zinc-400">
            No candidates recruited yet from this drive. Select eligible candidates above to recruit.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50/60 border-b border-slate-100 text-[#6b6b66] dark:text-zinc-400 font-bold uppercase text-[10px]">
                <tr>
                  <th className="py-2.5 px-4">Developer</th>
                  <th className="py-2.5 px-4">Candidate Origin Email</th>
                  <th className="py-2.5 px-4">Official Internal Email</th>
                  <th className="py-2.5 px-4">Developer Code</th>
                  <th className="py-2.5 px-4">Recruited On</th>
                  <th className="py-2.5 px-4 text-right">Account State</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {provisionedCandidates.map((dev) => (
                  <tr key={dev.applicationId} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-4 font-bold text-[#111111] dark:text-stone-100">
                      <div className="flex items-center gap-2">
                        <div className="flex h-6 w-6 items-center justify-center rounded-full bg-[#e8e8e4] text-[#111111] font-medium tracking-[-0.015em] text-[10px]">
                          {dev.candidateName.charAt(0)}
                        </div>
                        <span>{dev.candidateName}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4 font-mono text-[#6b6b66] dark:text-zinc-400 text-[11px]">
                      {dev.candidateEmail}
                    </td>
                    <td className="py-3 px-4 font-mono font-bold text-[#111111] text-[11px]">
                      <div className="flex items-center gap-1.5">
                        <span>{dev.officialEmail || `${dev.candidateName.toLowerCase().replace(/[^a-z0-9]/g, '')}@collaborators.org`}</span>
                        <button
                          type="button"
                          onClick={() =>
                            copyToClipboard(
                              dev.officialEmail ||
                                `${dev.candidateName.toLowerCase().replace(/[^a-z0-9]/g, '')}@collaborators.org`
                            )
                          }
                          className="text-slate-400 hover:text-slate-700"
                          title="Copy email"
                        >
                          {copiedEmail === dev.officialEmail ? (
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    </td>
                    <td className="py-3 px-4 font-mono font-bold text-slate-700">
                      {dev.developerCode}
                    </td>
                    <td className="py-3 px-4 text-[#6b6b66] dark:text-zinc-400 text-[11px]">
                      {new Date(dev.provisionedAt).toLocaleDateString()}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#e8e8e4] text-[#111111] border border-black/[0.06] dark:border-white/10">
                        <CheckCircle2 className="w-3 h-3 text-[#111111]" />
                        PROVISIONED
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Explicit Final Confirmation Modal */}
      {isConfirmModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="w-full max-w-lg rounded-2xl bg-white border border-black/[0.06] dark:border-white/10 shadow-2xl p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 border border-emerald-200 shadow-xs">
                <UserCheck className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-medium tracking-[-0.015em] text-base text-[#111111] dark:text-stone-100">
                  Confirm Final Recruitment & Provisioning
                </h3>
                <p className="text-xs text-[#6b6b66] dark:text-zinc-400 mt-0.5">
                  Drive:{' '}
                  <span className="font-bold text-slate-800">
                    {activeDrive?.name || 'Recruitment Drive'}
                  </span>
                </p>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-amber-800">
                <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600" />
                <span>Consequential Operation Warning</span>
              </div>
              <p className="text-xs text-amber-700 leading-relaxed">
                You are about to recruit{' '}
                <strong className="font-semibold tracking-[-0.02em] text-amber-900">{selectedAppIds.length} candidate(s)</strong>.
                Internal Developer accounts with official organization credentials will be provisioned, and they will immediately become visible in the Members directory.
              </p>
            </div>

            <div className="space-y-1.5 max-h-48 overflow-y-auto border border-slate-200 rounded-xl p-3 bg-slate-50">
              <span className="text-[10px] font-bold text-slate-400 uppercase">
                Candidates selected for onboarding ({selectedAppIds.length}):
              </span>
              {eligibleCandidates
                .filter((c) => selectedAppIds.includes(c.applicationId))
                .map((c) => (
                  <div
                    key={c.applicationId}
                    className="flex items-center justify-between text-xs py-1 border-b border-slate-100 last:border-none"
                  >
                    <span className="font-bold text-slate-800">{c.candidateName}</span>
                    <span className="text-[#6b6b66] dark:text-zinc-400 font-mono text-[11px]">{c.candidateEmail}</span>
                  </div>
                ))}
            </div>

            <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsConfirmModalOpen(false)}
                className="px-4 py-2 text-xs font-bold text-[#6b6b66] dark:text-zinc-300 hover:bg-slate-100 rounded-xl"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleExecuteRecruitment}
                disabled={isRecruiting}
                className="px-5 py-2 text-xs font-semibold tracking-[-0.02em] text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl shadow-xs transition-colors"
              >
                {isRecruiting ? 'Provisioning Accounts...' : 'Confirm & Recruit Developer(s)'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
