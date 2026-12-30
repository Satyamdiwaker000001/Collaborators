import React, { useState, useMemo } from 'react';
import {
  Users,
  Search,
  Filter,
  CheckCircle2,
  XCircle,
  FileText,
  Eye,
  Clock,
  Sparkles,
  X,
  ArrowRight,
  ShieldCheck,
  Check,
  Briefcase,
} from 'lucide-react';
import type { RecruitmentDrive, ApplicationItem } from '../../types';
import { CandidateDetailView } from '../CandidateDetailView';
import { calculateCandidateATSScore } from '../../utils/atsCalculator';
import { useUpdateApplicationStatus } from '../../hooks/useRecruitment';
import { Skeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';

interface ApplicationsSectionProps {
  drives: RecruitmentDrive[];
  selectedDriveId: string;
  onSelectDrive: (driveId: string) => void;
  applications: ApplicationItem[];
  isLoading: boolean;
  onNavigateToAssessments: (driveId: string) => void;
  isAdmin: boolean;
  initialFilter?: string;
  title?: string;
  description?: string;
}

export const ApplicationsSection: React.FC<ApplicationsSectionProps> = ({
  drives,
  selectedDriveId,
  onSelectDrive,
  applications,
  isLoading,
  onNavigateToAssessments,
  initialFilter = 'ALL',
  title = 'Applications',
  description = 'Manage candidates and applications',
}) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState(initialFilter);
  const [selectedCandidateApp, setSelectedCandidateApp] = useState<ApplicationItem | null>(null);

  // Status Action Confirmation Modal
  const [confirmModal, setConfirmModal] = useState<{
    applicationId: string;
    targetStatus: string;
    candidateName: string;
  } | null>(null);
  const [actionNotes, setActionNotes] = useState('');

  const { mutate: updateStatus, isPending: isUpdating } = useUpdateApplicationStatus();

  // Strict drive-wise & Kanban-stage filtering:
  // Intake Applications section only shows candidates not yet moved to Shortlisted/Assessment/Evaluation/Selected/Onboarded/Rejected
  const INTAKE_STAGE_STATUSES = new Set(['SUBMITTED', 'UNDER_REVIEW']);

  const driveApplications = useMemo(() => {
    const byDrive = !selectedDriveId
      ? applications
      : applications.filter((app) => app.drive_id === selectedDriveId);

    if (initialFilter === 'ALL') {
      return byDrive.filter((app) => INTAKE_STAGE_STATUSES.has(app.status));
    }
    return byDrive;
  }, [applications, selectedDriveId, initialFilter]);

  // Search & Status filter
  const filteredApplications = useMemo(() => {
    return driveApplications.filter((app) => {
      const candidate = app.candidates;
      const matchesSearch =
        search.trim() === '' ||
        (candidate?.full_name && candidate.full_name.toLowerCase().includes(search.toLowerCase())) ||
        (candidate?.email && candidate.email.toLowerCase().includes(search.toLowerCase()));

      const matchesStatus = statusFilter === 'ALL' || app.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [driveApplications, search, statusFilter]);

  const activeDrive = drives.find((d) => d.id === selectedDriveId) || drives[0];

  const handleConfirmAction = () => {
    if (!confirmModal) return;
    updateStatus(
      {
        applicationId: confirmModal.applicationId,
        status: confirmModal.targetStatus,
        notes: actionNotes.trim() || undefined,
      },
      {
        onSuccess: () => {
          setConfirmModal(null);
          setActionNotes('');
          if (selectedCandidateApp?.id === confirmModal.applicationId) {
            setSelectedCandidateApp((prev) =>
              prev ? { ...prev, status: confirmModal.targetStatus as any } : null
            );
          }
        },
      }
    );
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'SHORTLISTED':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#ecfccb] text-[#3f6212] border border-[#d9f99d] dark:bg-lime-400/15 dark:text-lime-300 dark:border-lime-400/20">
            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
            Shortlisted
          </span>
        );
      case 'REJECTED':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#ffe4e6] text-[#be123c] border border-[#fecdd3] dark:bg-rose-400/15 dark:text-rose-300 dark:border-rose-400/20">
            <XCircle className="w-3 h-3 text-rose-600" />
            Rejected
          </span>
        );
      case 'ASSESSMENT_PENDING':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#e8e8e4] text-[#111111] border border-black/[0.06] dark:border-white/10">
            <Clock className="w-3 h-3 text-[#111111]" />
            Assessment Pending
          </span>
        );
      case 'ASSESSMENT_COMPLETED':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#e8e8e4] text-[#111111] border border-black/[0.06] dark:border-white/10">
            <ShieldCheck className="w-3 h-3 text-[#111111]" />
            Exam Submitted
          </span>
        );
      case 'SELECTED':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#e8e8e4] text-[#111111] border border-black/[0.06] dark:border-white/10">
            <Sparkles className="w-3 h-3 text-[#111111]" />
            Recruited
          </span>
        );
      case 'UNDER_REVIEW':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#fef3c7] text-[#b45309] border border-[#fde68a] dark:bg-amber-400/15 dark:text-amber-300 dark:border-amber-400/20">
            <Clock className="w-3 h-3 text-amber-600" />
            Under Review
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-700 border border-slate-300">
            Submitted
          </span>
        );
    }
  };

  const renderAtsScore = (app: ApplicationItem) => {
    const ats = calculateCandidateATSScore(app);
    const score = ats.totalScore;
    let badgeClass = 'bg-slate-100 text-slate-700 border-slate-200';
    if (score >= 75) badgeClass = 'bg-emerald-50 text-emerald-700 border-emerald-200 font-bold';
    else if (score >= 50) badgeClass = 'bg-[#f2f2f0] text-[#111111] border-black/[0.06] dark:border-white/10 font-bold';

    return (
      <span className={`px-2 py-0.5 rounded-md text-[10px] border ${badgeClass}`}>
        {score}% Match
      </span>
    );
  };

  return (
    <div className="space-y-5">
      {/* 1. Header & Context Selector Area */}
      <div className="rounded-3xl border border-black/[0.05] dark:border-white/10 bg-white dark:bg-[#161619] p-5 shadow-xs space-y-4">
        {/* Title and Subtitle */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-lg font-semibold tracking-[-0.02em] text-[#111111] dark:text-stone-100 tracking-tight flex items-center gap-2">
              <Users className="w-5 h-5 text-[#111111]" />
              {title}
            </h1>
            <p className="text-xs text-[#6b6b66] dark:text-zinc-400 font-medium mt-0.5">{description}</p>
          </div>

          {/* Selected Drive Selector */}
          <div className="flex flex-col sm:items-end">
            <span className="text-[10px] font-medium tracking-[-0.015em] uppercase tracking-wider text-slate-400">
              Selected Drive
            </span>
            <div className="relative mt-1">
              <div className="flex items-center gap-2 bg-white border border-black/[0.1] dark:border-white/15 rounded-xl px-3 py-1.5 shadow-2xs hover:border-[#111111] transition-colors">
                <Briefcase className="w-3.5 h-3.5 text-[#111111] shrink-0" />
                <select
                  value={selectedDriveId || activeDrive?.id || ''}
                  onChange={(e) => onSelectDrive(e.target.value)}
                  className="text-xs font-bold text-slate-800 bg-transparent focus:outline-hidden cursor-pointer pr-4"
                  aria-label="Selected Drive"
                >
                  {drives.length === 0 ? (
                    <option value="">Current Recruitment Drive</option>
                  ) : (
                    drives.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name} {d.status ? `(${d.status})` : ''}
                      </option>
                    ))
                  )}
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* 2. Search & Filter Bar */}
        <div className="pt-3 border-t border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex-1 max-w-md">
            <label className="block text-[11px] font-bold text-[#6b6b66] dark:text-zinc-300 mb-1">
              Search candidates
            </label>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search by name or email"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-8 pr-8 py-1.5 text-xs rounded-xl border border-slate-200 bg-white focus:outline-hidden focus:border-[#111111] text-slate-800"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#6b6b66] dark:text-zinc-300 cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
          </div>

          <div className="flex items-end gap-2">
            <div>
              <label className="block text-[11px] font-bold text-[#6b6b66] dark:text-zinc-300 mb-1">
                Filter Status
              </label>
              <div className="flex items-center gap-1.5">
                <Filter className="w-3.5 h-3.5 text-slate-400" />
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="text-xs font-bold text-slate-700 bg-white border border-slate-200 rounded-xl px-2.5 py-1.5 focus:outline-hidden focus:border-[#111111]"
                >
                  <option value="ALL">All Statuses</option>
                  <option value="SUBMITTED">Submitted</option>
                  <option value="UNDER_REVIEW">Under Review</option>
                  <option value="SHORTLISTED">Shortlisted</option>
                  <option value="ASSESSMENT_PENDING">Assessment Pending</option>
                  <option value="ASSESSMENT_COMPLETED">Exam Submitted</option>
                  <option value="SELECTED">Recruited</option>
                  <option value="REJECTED">Rejected</option>
                </select>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 3. Candidate List Section */}
      <div className="rounded-3xl border border-black/[0.05] dark:border-white/10 bg-white dark:bg-[#161619] overflow-hidden shadow-xs">
        <div className="px-5 py-3.5 bg-gradient-to-r from-[#e8e8e4]/50 to-white border-b border-black/[0.06] dark:border-white/10 flex items-center justify-between">
          <div>
            <h2 className="text-xs font-semibold tracking-[-0.02em] uppercase tracking-wider text-slate-800">
              Candidate list
            </h2>
            <p className="text-[11px] text-[#6b6b66] dark:text-zinc-400 font-medium">Profile · Status · Action</p>
          </div>
          <span className="text-[11px] font-bold text-[#111111] bg-white px-2.5 py-0.5 rounded-full border border-black/[0.1] dark:border-white/15 shadow-2xs">
            {filteredApplications.length} candidates
          </span>
        </div>

        {isLoading ? (
          <div className="p-5 space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="p-4 rounded-xl border border-slate-200 bg-white space-y-2">
                <Skeleton className="h-5 w-1/3 rounded-md" />
                <Skeleton className="h-4 w-1/2 rounded-md" />
              </div>
            ))}
          </div>
        ) : filteredApplications.length === 0 ? (
          <div className="p-8">
            <EmptyState
              title={search ? 'No candidates matching search' : 'No applications in this drive yet'}
              description={
                search
                  ? 'Try adjusting your search keywords or status filter.'
                  : 'Share the public drive link with candidates to collect applications.'
              }
              icon={<Users className="w-6 h-6 text-[#111111]" />}
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#f2f2f0]/70 dark:bg-white/[0.06] border-b border-black/[0.06] dark:border-white/10 text-[#6b6b66] dark:text-zinc-300 font-medium tracking-[-0.015em] uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="py-3 px-4">Profile</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredApplications.map((app) => {
                  const candidate = app.candidates;
                  const hasResume = candidate?.candidate_files?.some(
                    (f: any) => f.file_kind === 'RESUME'
                  );
                  const isShortlisted =
                    app.status === 'SHORTLISTED' ||
                    app.status === 'ASSESSMENT_PENDING' ||
                    app.status === 'ASSESSMENT_COMPLETED' ||
                    app.status === 'SELECTED';
                  const isRejected = app.status === 'REJECTED' || app.status === 'NOT_SELECTED';

                  return (
                    <tr
                      key={app.id}
                      className={`hover:bg-slate-50/80 transition-colors ${
                        isRejected ? 'opacity-65 bg-slate-50/30' : ''
                      }`}
                    >
                      {/* 1. Profile Column */}
                      <td className="py-3.5 px-4">
                        <div className="space-y-1">
                          <div className="font-semibold tracking-[-0.02em] text-[#111111] dark:text-stone-100 text-xs flex items-center gap-2">
                            <span>{candidate?.full_name || 'Anonymous Candidate'}</span>
                            {renderAtsScore(app)}
                          </div>
                          <div className="text-[11px] text-[#6b6b66] dark:text-zinc-400 font-medium">
                            {candidate?.email}
                          </div>
                          <div className="flex items-center gap-2 pt-0.5 text-[10px] text-slate-400">
                            <span>Applied: {new Date(app.submitted_at).toLocaleDateString()}</span>
                            {hasResume && (
                              <span className="inline-flex items-center gap-0.5 text-[#111111] font-semibold">
                                • <FileText className="w-2.5 h-2.5" /> Resume
                              </span>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* 2. Status Column */}
                      <td className="py-3.5 px-4">
                        <div className="space-y-1">{getStatusBadge(app.status)}</div>
                      </td>

                      {/* 3. Action Column */}
                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex items-center gap-2 flex-wrap justify-end">
                          {/* Candidate details → Review CTA */}
                          <button
                            type="button"
                            onClick={() => setSelectedCandidateApp(app)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium tracking-[-0.015em] text-[#111111] bg-[#f2f2f0] dark:bg-white/10 hover:bg-[#e8e8e4] border border-black/[0.1] dark:border-white/15 rounded-xl transition-all cursor-pointer shadow-2xs"
                          >
                            <Eye className="w-3.5 h-3.5 text-[#111111]" />
                            <span>Candidate details → Review</span>
                          </button>

                          {/* Screening Decision Actions */}
                          {isShortlisted ? (
                            <button
                              type="button"
                              onClick={() => onNavigateToAssessments(selectedDriveId || app.drive_id)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold text-white bg-[#111111] hover:bg-[#27272a] rounded-xl shadow-xs transition-colors cursor-pointer"
                            >
                              <span>Assign Exam</span>
                              <ArrowRight className="w-3 h-3" />
                            </button>
                          ) : isRejected ? (
                            <span className="text-[10px] font-bold text-rose-600 bg-rose-50 px-2 py-1 rounded-lg border border-rose-200">
                              Screening Rejected
                            </span>
                          ) : (
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() =>
                                  setConfirmModal({
                                    applicationId: app.id,
                                    targetStatus: 'SHORTLISTED',
                                    candidateName: candidate?.full_name || 'Candidate',
                                  })
                                }
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 rounded-xl transition-colors cursor-pointer"
                              >
                                <Check className="w-3.5 h-3.5" />
                                <span>Shortlist</span>
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setConfirmModal({
                                    applicationId: app.id,
                                    targetStatus: 'REJECTED',
                                    candidateName: candidate?.full_name || 'Candidate',
                                  })
                                }
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-xl transition-colors cursor-pointer"
                              >
                                <X className="w-3.5 h-3.5" />
                                <span>Reject</span>
                              </button>
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Candidate Detail View Modal / Drawer */}
      {selectedCandidateApp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-900/40 backdrop-blur-xs overflow-y-auto">
          <div className="w-full max-w-4xl max-h-[92vh] rounded-2xl bg-white border border-black/[0.06] dark:border-white/10 shadow-2xl overflow-y-auto">
            <CandidateDetailView
              application={selectedCandidateApp}
              onClose={() => setSelectedCandidateApp(null)}
              onConfirmStatus={(targetStatus) => {
                setConfirmModal({
                  applicationId: selectedCandidateApp.id,
                  targetStatus,
                  candidateName: selectedCandidateApp.candidates?.full_name || 'Candidate',
                });
              }}
              getApplicationStatusBadge={getStatusBadge}
            />
          </div>
        </div>
      )}

      {/* Status Confirmation Dialog with Reviewer Notes */}
      {confirmModal && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-white border border-black/[0.06] dark:border-white/10 shadow-2xl p-6 space-y-4 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center gap-3">
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${
                  confirmModal.targetStatus === 'SHORTLISTED'
                    ? 'bg-emerald-50 text-emerald-600 border-emerald-200'
                    : 'bg-rose-50 text-rose-600 border-rose-200'
                }`}
              >
                {confirmModal.targetStatus === 'SHORTLISTED' ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                ) : (
                  <XCircle className="w-5 h-5 text-rose-600" />
                )}
              </div>
              <div>
                <h3 className="text-sm font-medium tracking-[-0.015em] text-[#111111] dark:text-stone-100">
                  {confirmModal.targetStatus === 'SHORTLISTED'
                    ? 'Shortlist Candidate'
                    : 'Reject Candidate'}
                </h3>
                <p className="text-xs text-[#6b6b66] dark:text-zinc-400 font-medium">
                  {confirmModal.candidateName}
                </p>
              </div>
            </div>

            <p className="text-xs text-[#6b6b66] dark:text-zinc-300">
              {confirmModal.targetStatus === 'SHORTLISTED'
                ? 'Candidate will be approved for assessment assignment in this drive.'
                : 'Candidate will be marked as rejected and excluded from further recruitment rounds.'}
            </p>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Decision Notes (Optional)
              </label>
              <textarea
                value={actionNotes}
                onChange={(e) => setActionNotes(e.target.value)}
                placeholder="Add screening remarks or evaluation notes..."
                rows={3}
                className="w-full text-xs rounded-xl border border-slate-200 p-2.5 focus:outline-hidden focus:border-[#111111] text-slate-800"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setConfirmModal(null)}
                disabled={isUpdating}
                className="px-3.5 py-1.5 text-xs font-semibold text-[#6b6b66] dark:text-zinc-300 hover:text-slate-800 rounded-xl hover:bg-slate-100 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmAction}
                disabled={isUpdating}
                className={`px-4 py-1.5 text-xs font-bold text-white rounded-xl shadow-xs transition-colors cursor-pointer ${
                  confirmModal.targetStatus === 'SHORTLISTED'
                    ? 'bg-emerald-600 hover:bg-emerald-700'
                    : 'bg-rose-600 hover:bg-rose-700'
                }`}
              >
                {isUpdating ? 'Saving...' : 'Confirm Decision'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
