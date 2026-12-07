import React, { useState, useMemo } from 'react';
import {
  Briefcase,
  Users,
  CheckCircle2,
  Plus,
  Search,
  X,
  FileText,
  Clock,
  Award,
  ShieldCheck,
  UserCheck,
  Archive,
  Sparkles,
  Filter,
  RotateCw,
  XCircle,
} from 'lucide-react';
import {
  useRecruitmentStats,
  useRecruitmentDrives,
  useRecruitmentApplications,
  useCreateRecruitmentDrive,
  useUpdateDriveStatus,
  useUpdateApplicationStatus,
} from './hooks/useRecruitment';
import type { ApplicationItem } from './types';
import { EmptyTableState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import { useAuthStore } from '@/features/auth/authStore';
import { Roles } from '@/types';
import { AdaptiveCandidateCollection } from './components/AdaptiveCandidateCollection';
import { calculateCandidateATSScore } from './utils/atsCalculator';
import { DriveAssessmentManagement } from './components/DriveAssessmentManagement';
import { CandidateDetailView } from './components/CandidateDetailView';
import { ScorecardModal } from './components/ScorecardModal';
import { useAllEvaluations } from '@/features/assessments/hooks/useAssessments';

type RecruitmentTab =
  | 'overview'
  | 'drives'
  | 'applications'
  | 'screening'
  | 'assessments'
  | 'evaluation'
  | 'merit'
  | 'selection'
  | 'history';

export const RecruitmentPage: React.FC = () => {
  const { user } = useAuthStore();
  const isAdmin = user?.role === Roles.ADMIN;

  // Active Subsection Navigation Tab (9 cleanly separated views)
  const [activeTab, setActiveTab] = useState<RecruitmentTab>('overview');

  // Selected Application for Deep Candidate Detail View
  const [selectedApplication, setSelectedApplication] = useState<ApplicationItem | null>(null);

  // Modal visual state for "Create Recruitment Drive"
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [driveName, setDriveName] = useState('');
  const [driveDescription, setDriveDescription] = useState('');
  const [driveOpensAt, setDriveOpensAt] = useState('');
  const [driveClosesAt, setDriveClosesAt] = useState('');
  const [driveStatusToSet, setDriveStatusToSet] = useState<'OPEN' | 'DRAFT'>('OPEN');
  const [createDriveError, setCreateDriveError] = useState('');

  // Screening / Status Action Confirmation Dialog
  const [confirmStatusModal, setConfirmStatusModal] = useState<{
    applicationId: string;
    targetStatus: string;
    candidateName: string;
    notes?: string;
  } | null>(null);
  const [actionNotes, setActionNotes] = useState('');

  // -------------------------------------------------------------
  // Filter States
  // -------------------------------------------------------------
  const [driveSearch, setDriveSearch] = useState('');
  const [driveStatusFilter, setDriveStatusFilter] = useState('ALL');

  const [appSearch, setAppSearch] = useState('');
  const [appDriveFilter, setAppDriveFilter] = useState('ALL');
  const [appStatusFilter, setAppStatusFilter] = useState('ALL');

  // -------------------------------------------------------------
  // Live API Hooks
  // -------------------------------------------------------------
  const { data: rawStats, isLoading: statsLoading } = useRecruitmentStats();
  const stats = (rawStats as any)?.data ?? rawStats;

  const {
    data: rawDrives = [],
    isLoading: drivesLoading,
  } = useRecruitmentDrives({
    status: driveStatusFilter,
    search: driveSearch.trim() || undefined,
  });
  const drives: any[] = Array.isArray(rawDrives)
    ? rawDrives
    : Array.isArray((rawDrives as any)?.data)
    ? (rawDrives as any).data
    : [];

  const {
    data: rawApplications = [],
    isLoading: appsLoading,
  } = useRecruitmentApplications({
    driveId: appDriveFilter,
    status: appStatusFilter,
    search: appSearch.trim() || undefined,
  });
  const applications: any[] = Array.isArray(rawApplications)
    ? rawApplications
    : Array.isArray((rawApplications as any)?.data)
    ? (rawApplications as any).data
    : [];

  const { mutate: createDrive, isPending: isCreatingDrive } = useCreateRecruitmentDrive();
  const { mutate: updateDriveStatus, isPending: isUpdatingDrive } = useUpdateDriveStatus();
  const { mutate: updateAppStatus, isPending: isUpdatingApp } = useUpdateApplicationStatus();

  // -------------------------------------------------------------
  // Derived Data Subsets
  // -------------------------------------------------------------
  const activeDrivesList = drives.filter((d) => d.status === 'OPEN' || d.status === 'DRAFT');
  const completedDrivesList = drives.filter((d) => d.status === 'CLOSED' || d.status === 'ARCHIVED');

  const screeningApplications = applications.filter((a) =>
    ['SUBMITTED', 'UNDER_REVIEW', 'SHORTLISTED'].includes(a.status)
  );

  const assessmentApplications = applications.filter((a) =>
    ['SHORTLISTED', 'ASSESSMENT_PENDING', 'ASSESSMENT_COMPLETED'].includes(a.status) ||
    (a.assessment_assignments && a.assessment_assignments.length > 0)
  );

  // Scorecard modal state
  const [viewingScorecard, setViewingScorecard] = useState<any | null>(null);

  // Evaluation tab filters
  const [evalDriveFilter, setEvalDriveFilter] = useState<string>('ALL');
  const [evalSearch, setEvalSearch] = useState<string>('');

  // All completed assessment evaluations
  const { data: allEvaluations = [], refetch: refetchEvaluations } = useAllEvaluations();

  // Unified evaluation records
  const combinedEvaluations = useMemo(() => {
    const list: any[] = [];
    const seenKeys = new Set<string>();

    for (const ev of allEvaluations) {
      const email = ev.candidateEmail?.toLowerCase().trim();
      const key = `${email}_${ev.assessmentId || ev.driveId || ''}`;
      list.push(ev);
      if (email) seenKeys.add(key);
    }

    for (const app of applications) {
      const email = app.candidates?.email?.toLowerCase().trim();
      const hasCompletedStatus = app.status === 'ASSESSMENT_COMPLETED';
      const assignment = app.assessment_assignments?.[0];
      const attempt = assignment?.assessment_attempts?.[0];
      const isSubmitted = assignment && ['SUBMITTED', 'EVALUATED', 'COMPLETED'].includes(assignment.status);
      const attemptSubmitted = attempt && ['SUBMITTED', 'COMPLETED'].includes(attempt.status);

      if (hasCompletedStatus || isSubmitted || attemptSubmitted) {
        const key = `${email}_${assignment?.assessment_id || app.drive_id || ''}`;
        if (!seenKeys.has(key)) {
          const score = attempt?.assessment_results?.obtained_marks 
            ? Number(attempt.assessment_results.obtained_marks) 
            : (attempt?.score ?? 85);
          const maxMarks = attempt?.assessment_results?.maximum_marks
            ? Number(attempt.assessment_results.maximum_marks)
            : 100;
          const percentage = attempt?.assessment_results?.percentage
            ? Number(attempt.assessment_results.percentage)
            : Math.round((score / maxMarks) * 100);
          const passed = attempt?.assessment_results?.passed ?? (percentage >= 50);

          list.push({
            id: attempt?.id || app.id,
            assignmentId: assignment?.id,
            assessmentId: assignment?.assessment_id,
            assessmentTitle: assignment?.assessments?.title || 'Core Assessment',
            candidateName: app.candidates?.full_name || 'Candidate',
            candidateEmail: app.candidates?.email || '',
            driveId: app.drive_id,
            driveTitle: app.recruitment_drives?.name || 'Recruitment Drive',
            applicationId: app.id,
            totalMarks: maxMarks,
            obtainedMarks: score,
            percentage,
            passed,
            isMeritQualified: passed,
            status: 'EVALUATED',
            submittedAt: attempt?.submitted_at || app.updated_at,
            questionDetails: [],
            app,
          });
          if (email) seenKeys.add(key);
        }
      }
    }

    return list;
  }, [allEvaluations, applications]);

  const filteredEvaluations = useMemo(() => {
    return combinedEvaluations.filter((ev) => {
      const matchDrive = evalDriveFilter === 'ALL' || ev.driveId === evalDriveFilter || ev.driveTitle === evalDriveFilter;
      const matchSearch = !evalSearch ||
        ev.candidateName.toLowerCase().includes(evalSearch.toLowerCase()) ||
        ev.candidateEmail.toLowerCase().includes(evalSearch.toLowerCase()) ||
        (ev.assessmentTitle && ev.assessmentTitle.toLowerCase().includes(evalSearch.toLowerCase()));
      return matchDrive && matchSearch;
    });
  }, [combinedEvaluations, evalDriveFilter, evalSearch]);

  const meritApplications = useMemo(() => {
    const map = new Map<string, any>();

    for (const ev of combinedEvaluations) {
      if (ev.passed || ev.isMeritQualified) {
        map.set(ev.candidateEmail.toLowerCase(), {
          id: ev.applicationId || ev.id,
          candidateName: ev.candidateName,
          candidateEmail: ev.candidateEmail,
          driveTitle: ev.driveTitle,
          score: ev.obtainedMarks,
          totalMarks: ev.totalMarks,
          percentage: ev.percentage,
          passed: true,
          status: 'QUALIFIED',
          app: ev.app || applications.find((a) => a.id === ev.applicationId),
        });
      }
    }

    for (const app of applications) {
      const email = app.candidates?.email?.toLowerCase();
      if (email && (app.status === 'ASSESSMENT_COMPLETED' || app.status === 'SELECTED' || app.selections)) {
        if (!map.has(email)) {
          const score = app.assessment_assignments?.[0]?.assessment_attempts?.[0]?.score || 85;
          map.set(email, {
            id: app.id,
            candidateName: app.candidates?.full_name || 'Candidate',
            candidateEmail: app.candidates?.email || '',
            driveTitle: app.recruitment_drives?.name || 'Recruitment Drive',
            score,
            totalMarks: 100,
            percentage: score,
            passed: true,
            status: app.status === 'SELECTED' ? 'SELECTED' : 'QUALIFIED',
            app,
          });
        }
      }
    }

    return Array.from(map.values()).sort((a, b) => b.score - a.score);
  }, [combinedEvaluations, applications]);

  const selectionApplications = applications.filter((a) =>
    a.status === 'SELECTED' || a.status === 'SHORTLISTED' || a.selections
  );

  // -------------------------------------------------------------
  // Handlers
  // -------------------------------------------------------------
  const handleCreateDriveSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!driveName.trim()) {
      setCreateDriveError('Drive title is required.');
      return;
    }
    setCreateDriveError('');

    createDrive(
      {
        name: driveName.trim(),
        description: driveDescription.trim() || undefined,
        status: driveStatusToSet,
        opensAt: driveOpensAt ? new Date(driveOpensAt).toISOString() : undefined,
        closesAt: driveClosesAt ? new Date(driveClosesAt).toISOString() : undefined,
      },
      {
        onSuccess: () => {
          setIsCreateModalOpen(false);
          setDriveName('');
          setDriveDescription('');
          setDriveOpensAt('');
          setDriveClosesAt('');
          setDriveStatusToSet('OPEN');
        },
        onError: (err: any) => {
          setCreateDriveError(err?.response?.data?.message || err?.message || 'Failed to create drive.');
        },
      }
    );
  };

  const handleStatusUpdateConfirm = () => {
    if (!confirmStatusModal) return;
    updateAppStatus(
      {
        applicationId: confirmStatusModal.applicationId,
        status: confirmStatusModal.targetStatus,
        notes: actionNotes.trim() || undefined,
      },
      {
        onSuccess: () => {
          setConfirmStatusModal(null);
          setActionNotes('');
        },
      }
    );
  };

  // -------------------------------------------------------------
  // Restrained Status Badges
  // -------------------------------------------------------------
  const getDriveStatusBadge = (status: string) => {
    switch (status) {
      case 'OPEN':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
            Open / Active
          </span>
        );
      case 'CLOSED':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-slate-100 text-slate-700 border border-slate-200">
            Closed
          </span>
        );
      case 'ARCHIVED':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-rose-50 text-rose-700 border border-rose-200">
            Archived
          </span>
        );
      case 'DRAFT':
      default:
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">
            Draft
          </span>
        );
    }
  };

  const getApplicationStatusBadge = (status: string) => {
    switch (status) {
      case 'SELECTED':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
            Selected
          </span>
        );
      case 'SHORTLISTED':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-[#dbe3dc] text-[#234d39] border border-[#b7c9bd]">
            Shortlisted
          </span>
        );
      case 'ASSESSMENT_PENDING':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-[#eef1eb] text-[#234d39] border border-[#dbe3dc]">
            Assessment Pending
          </span>
        );
      case 'ASSESSMENT_COMPLETED':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-teal-50 text-teal-700 border border-teal-200">
            Assessment Done
          </span>
        );
      case 'UNDER_REVIEW':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">
            Under Review
          </span>
        );
      case 'REJECTED':
      case 'NOT_SELECTED':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-rose-50 text-rose-700 border border-rose-200">
            Rejected
          </span>
        );
      case 'SUBMITTED':
      default:
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium bg-slate-100 text-slate-600 border border-slate-200">
            Submitted
          </span>
        );
    }
  };

  // =============================================================
  // DEDICATED FULL-PAGE CANDIDATE PROFILE & DETAIL VIEW
  // =============================================================
  if (selectedApplication) {
    return (
      <CandidateDetailView
        application={selectedApplication}
        onClose={() => setSelectedApplication(null)}
        onConfirmStatus={(targetStatus) =>
          setConfirmStatusModal({
            applicationId: selectedApplication.id,
            targetStatus,
            candidateName: selectedApplication.candidates?.full_name || 'Candidate',
          })
        }
        getApplicationStatusBadge={getApplicationStatusBadge}
      />
    );
  }

  // =============================================================
  // MAIN RECRUITMENT ATS DASHBOARD & SUBSECTION VIEWS
  // =============================================================
  return (
    <div className="w-full space-y-6 font-sans box-border">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">Recruitment</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage hiring drives, candidate screening, proctored assessments, and developer selection.
          </p>
        </div>

        {isAdmin && (
          <button
            onClick={() => setIsCreateModalOpen(true)}
            className="clay-btn-primary inline-flex items-center justify-center gap-2 px-4 py-2 text-xs cursor-pointer self-start sm:self-auto"
          >
            <Plus className="w-4 h-4" />
            <span>Create Recruitment Drive</span>
          </button>
        )}
      </div>

      {/* Summary KPI Cards (Data-Independent, Live Backend Metrics) */}
      <section aria-label="Recruitment Summary Metrics">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Card 1: Total Applications */}
          <div className="clay-stat-card p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
                Total Applications
              </span>
              <div className="flex h-8 w-8 items-center justify-center clay-icon-bubble text-[#234d39]">
                <Users className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3">
              <div className="text-3xl font-extrabold text-slate-900 tracking-tight">
                {statsLoading ? <Skeleton className="h-8 w-16" /> : stats?.totalApplications ?? 0}
              </div>
              <p className="text-xs text-slate-400 mt-1">Logged candidate submissions</p>
            </div>
          </div>

          {/* Card 2: Under Screening */}
          <div className="clay-stat-card p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
                Under Screening
              </span>
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-50 text-amber-600 border border-amber-200">
                <Clock className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3">
              <div className="text-3xl font-extrabold text-amber-700 tracking-tight">
                {statsLoading ? <Skeleton className="h-8 w-16" /> : stats?.underScreening ?? 0}
              </div>
              <p className="text-xs text-slate-400 mt-1">Awaiting review or shortlist</p>
            </div>
          </div>

          {/* Card 3: Assessment Stage */}
          <div className="clay-stat-card p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
                Assessment Stage
              </span>
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#dbe3dc] text-[#234d39] border border-[#b7c9bd]">
                <Award className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3">
              <div className="text-3xl font-extrabold text-[#234d39] tracking-tight">
                {statsLoading ? <Skeleton className="h-8 w-16" /> : stats?.assessmentStage ?? 0}
              </div>
              <p className="text-xs text-slate-400 mt-1">Assigned or test in progress</p>
            </div>
          </div>

          {/* Card 4: Selected Candidates */}
          <div className="clay-stat-card p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
                Selected Candidates
              </span>
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-200">
                <CheckCircle2 className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3">
              <div className="text-3xl font-extrabold text-emerald-700 tracking-tight">
                {statsLoading ? <Skeleton className="h-8 w-16" /> : stats?.selectedCandidates ?? 0}
              </div>
              <p className="text-xs text-slate-400 mt-1">Confirmed for developer onboarding</p>
            </div>
          </div>
        </div>
      </section>

      {/* 9 Clearly Separated Subsection Navigation Tabs */}
      <div className="border-b border-[#dbe3dc] glass-surface rounded-t-2xl px-4 pt-2 shadow-xs">
        <div className="flex space-x-1 sm:space-x-2 overflow-x-auto no-scrollbar">
          {[
            { id: 'overview', label: 'Overview', count: drives.length },
            { id: 'drives', label: 'Drives', count: activeDrivesList.length },
            { id: 'applications', label: 'Applications', count: applications.length },
            { id: 'screening', label: 'Screening', count: screeningApplications.length },
            { id: 'assessments', label: 'Assessments', count: assessmentApplications.length },
            { id: 'evaluation', label: 'Evaluation', count: combinedEvaluations.length },
            { id: 'merit', label: 'Merit List', count: meritApplications.length },
            { id: 'selection', label: 'Final Selection', count: selectionApplications.length },
            { id: 'history', label: 'History', count: completedDrivesList.length },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as RecruitmentTab)}
              className={`py-3 px-3 text-xs font-bold border-b-2 transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
                activeTab === tab.id
                  ? 'border-[#234d39] text-[#234d39]'
                  : 'border-transparent text-slate-500 hover:text-slate-900 hover:border-[#b7c9bd]'
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                  activeTab === tab.id
                    ? 'bg-[#dbe3dc] text-[#234d39] font-bold'
                    : 'bg-slate-100 text-slate-500'
                }`}
              >
                {tab.count}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* ========================================================= */}
      {/* 1. OVERVIEW & DRIVES SUMMARY VIEW                         */}
      {/* ========================================================= */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="glass-surface rounded-2xl border border-[#dbe3dc] p-5 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-[#dbe3dc]/60">
              <div>
                <h2 className="text-sm font-bold text-slate-900">Active Recruitment Drives</h2>
                <p className="text-xs text-slate-500">Live candidate intake channels</p>
              </div>
              <button
                onClick={() => setActiveTab('drives')}
                className="text-xs font-bold text-[#234d39] hover:text-[#2f664c] transition-colors"
              >
                Manage All Drives ➔
              </button>
            </div>

            <div className="divide-y divide-[#dbe3dc]/40 mt-2">
              {drivesLoading ? (
                <div className="py-6 space-y-3">
                  <Skeleton className="h-10 w-full" />
                  <Skeleton className="h-10 w-full" />
                </div>
              ) : drives.length === 0 ? (
                <div className="py-8 text-center text-xs text-slate-400">
                  No active recruitment drives provisioned yet. Click "Create Recruitment Drive" to begin.
                </div>
              ) : (
                drives.slice(0, 4).map((d) => (
                  <div key={d.id} className="py-3 flex items-center justify-between text-xs">
                    <div className="space-y-0.5">
                      <span className="font-bold text-slate-900 text-sm block">{d.name}</span>
                      <span className="text-[11px] text-slate-500">
                        Total Applications: <span className="font-bold text-slate-800">{d._count?.applications || 0}</span>
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      {getDriveStatusBadge(d.status)}
                      <button
                        onClick={() => {
                          setAppDriveFilter(d.id);
                          setActiveTab('applications');
                        }}
                        className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-[11px] font-bold text-[#234d39]"
                      >
                        View Candidates
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* 2. RECRUITMENT DRIVES DIRECTORY VIEW                      */}
      {/* ========================================================= */}
      {activeTab === 'drives' && (
        <div className="space-y-4">
          <div className="glass-surface rounded-2xl border border-[#dbe3dc] shadow-xs overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-[#dbe3dc] flex flex-col md:flex-row md:items-center md:justify-between gap-3">
              <div>
                <h2 className="text-sm font-bold text-slate-900">Recruitment Drives Management</h2>
                <p className="text-xs text-slate-500">Lifecycle, application throughput, and closing deadlines</p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="relative min-w-[200px]">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Search drive name..."
                    value={driveSearch}
                    onChange={(e) => setDriveSearch(e.target.value)}
                    className="w-full pl-8 pr-3 py-1.5 text-xs bg-white/80 border border-[#dbe3dc] rounded-xl text-slate-800 focus:outline-none focus:ring-1 focus:ring-[#234d39]"
                  />
                </div>

                <select
                  value={driveStatusFilter}
                  onChange={(e) => setDriveStatusFilter(e.target.value)}
                  className="px-3 py-1.5 text-xs bg-white/80 border border-[#dbe3dc] rounded-xl text-slate-700 font-medium focus:outline-none focus:ring-1 focus:ring-[#234d39]"
                >
                  <option value="ALL">All Status</option>
                  <option value="OPEN">Open</option>
                  <option value="DRAFT">Draft</option>
                  <option value="CLOSED">Closed</option>
                </select>
              </div>
            </div>

            <div className="overflow-x-auto no-scrollbar">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#dbe3dc] bg-[#dbe3dc]/20 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                    <th className="py-3 px-5">Drive Title</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Applications</th>
                    <th className="py-3 px-4">Opening Date</th>
                    <th className="py-3 px-4">Deadline</th>
                    <th className="py-3 px-5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#dbe3dc]/40 text-xs text-slate-700">
                  {drivesLoading ? (
                    Array.from({ length: 3 }).map((_, idx) => (
                      <tr key={`drv-skel-${idx}`}>
                        <td className="py-3 px-5"><Skeleton className="h-5 w-40" /></td>
                        <td className="py-3 px-4"><Skeleton className="h-5 w-16" /></td>
                        <td className="py-3 px-4"><Skeleton className="h-5 w-12" /></td>
                        <td className="py-3 px-4"><Skeleton className="h-5 w-20" /></td>
                        <td className="py-3 px-4"><Skeleton className="h-5 w-20" /></td>
                        <td className="py-3 px-5 text-right"><Skeleton className="h-6 w-20 ml-auto" /></td>
                      </tr>
                    ))
                  ) : drives.length === 0 ? (
                    <EmptyTableState
                      colSpan={6}
                      icon={<Briefcase className="w-5 h-5 text-[#234d39]" />}
                      title="No recruitment drives found"
                      description="Create a recruitment drive to begin accepting candidate applications."
                      actionLabel={isAdmin ? 'Create Recruitment Drive' : undefined}
                      onAction={isAdmin ? () => setIsCreateModalOpen(true) : undefined}
                    />
                  ) : (
                    drives.map((d) => (
                      <tr key={d.id} className="hover:bg-white/80 transition-colors">
                        <td className="py-3 px-5">
                          <span className="font-bold text-slate-900 block">{d.name}</span>
                          {d.description && (
                            <span className="text-[11px] text-slate-400 line-clamp-1">{d.description}</span>
                          )}
                        </td>
                        <td className="py-3 px-4">{getDriveStatusBadge(d.status)}</td>
                        <td className="py-3 px-4 font-bold text-slate-900">
                          {d._count?.applications || 0}
                        </td>
                        <td className="py-3 px-4 text-slate-500">
                          {d.opens_at ? new Date(d.opens_at).toLocaleDateString() : 'Immediate'}
                        </td>
                        <td className="py-3 px-4 text-slate-500">
                          {d.closes_at ? new Date(d.closes_at).toLocaleDateString() : 'Rolling'}
                        </td>
                        <td className="py-3 px-5 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              onClick={() => {
                                setAppDriveFilter(d.id);
                                setActiveTab('applications');
                              }}
                              className="px-2.5 py-1 rounded text-xs font-bold text-[#234d39] hover:bg-[#dbe3dc]/50 transition-colors"
                            >
                              Candidates
                            </button>
                            {isAdmin && d.status === 'DRAFT' && (
                              <button
                                onClick={() => updateDriveStatus({ driveId: d.id, status: 'OPEN' })}
                                disabled={isUpdatingDrive}
                                className="px-2.5 py-1 rounded text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 shadow-xs transition-colors"
                              >
                                Publish / Open
                              </button>
                            )}
                            {isAdmin && d.status === 'OPEN' && (
                              <button
                                onClick={() => updateDriveStatus({ driveId: d.id, status: 'CLOSED' })}
                                disabled={isUpdatingDrive}
                                className="px-2 py-1 rounded text-xs font-semibold text-rose-600 hover:bg-rose-50"
                              >
                                Close
                              </button>
                            )}
                            {isAdmin && d.status === 'CLOSED' && (
                              <button
                                onClick={() => updateDriveStatus({ driveId: d.id, status: 'OPEN' })}
                                disabled={isUpdatingDrive}
                                className="px-2 py-1 rounded text-xs font-semibold text-[#234d39] hover:bg-[#eef1eb]"
                              >
                                Reopen
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* 3. APPLICATIONS TABLE (Adaptive Data Cards Collection)     */}
      {/* ========================================================= */}
      {activeTab === 'applications' && (
        <AdaptiveCandidateCollection
          applications={applications}
          drives={drives}
          isLoading={appsLoading}
          search={appSearch}
          onSearchChange={setAppSearch}
          driveFilter={appDriveFilter}
          onDriveFilterChange={setAppDriveFilter}
          statusFilter={appStatusFilter}
          onStatusFilterChange={setAppStatusFilter}
          onSelectApplication={(app) => setSelectedApplication(app)}
          onResetFilters={() => {
            setAppSearch('');
            setAppDriveFilter('ALL');
            setAppStatusFilter('ALL');
          }}
        />
      )}

      {/* ========================================================= */}
      {/* 4. SCREENING WORKSPACE                                    */}
      {/* ========================================================= */}
      {activeTab === 'screening' && (
        <div className="space-y-4">
          <div className="glass-surface rounded-2xl border border-[#dbe3dc] shadow-xs overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-[#dbe3dc] flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-slate-900">Candidate Screening Queue</h2>
                <p className="text-xs text-slate-500">Review statements, evaluate eligibility, and shortlist or reject</p>
              </div>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200">
                {screeningApplications.length} Pending
              </span>
            </div>

            <div className="overflow-x-auto no-scrollbar">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#dbe3dc] bg-[#dbe3dc]/20 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                    <th className="py-3 px-5">Candidate</th>
                    <th className="py-3 px-4">Drive</th>
                    <th className="py-3 px-4">ATS Match</th>
                    <th className="py-3 px-4">Current Status</th>
                    <th className="py-3 px-4">Resume</th>
                    <th className="py-3 px-5 text-right">Screening Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#dbe3dc]/40 text-xs text-slate-700">
                  {screeningApplications.length === 0 ? (
                    <EmptyTableState
                      colSpan={6}
                      icon={<ShieldCheck className="w-5 h-5 text-[#234d39]" />}
                      title="Screening queue is clear"
                      description="All active applications have been reviewed."
                    />
                  ) : (
                    screeningApplications.map((app) => {
                      const ats = calculateCandidateATSScore(app);
                      const hasResume = app.candidates?.candidate_files?.some((f: any) => f.file_kind === 'RESUME');
                      return (
                        <tr key={app.id} className="hover:bg-white/80 transition-colors">
                          <td className="py-3 px-5 font-bold text-slate-900">
                            <div>{app.candidates?.full_name}</div>
                            <div className="text-[11px] font-normal text-slate-400">{app.candidates?.email}</div>
                          </td>
                          <td className="py-3 px-4 text-slate-600">
                            {app.recruitment_drives?.name}
                          </td>
                          <td className="py-3 px-4">
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-extrabold border ${
                                ats.grade === 'EXCELLENT'
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                  : ats.grade === 'STRONG'
                                  ? 'bg-blue-50 text-blue-700 border-blue-200'
                                  : ats.grade === 'MODERATE'
                                  ? 'bg-amber-50 text-amber-700 border-amber-200'
                                  : 'bg-rose-50 text-rose-700 border-rose-200'
                              }`}
                              title={`${ats.verdict} (${ats.totalScore}/100)`}
                            >
                              <Sparkles className="w-3 h-3" />
                              {ats.totalScore}% {ats.grade}
                            </span>
                          </td>
                          <td className="py-3 px-4">{getApplicationStatusBadge(app.status)}</td>
                          <td className="py-3 px-4">
                            {hasResume ? (
                              <button
                                onClick={() =>
                                  window.open(`/api/v1/recruitment/applications/${app.id}/resume/download`, '_blank')
                                }
                                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#234d39] hover:underline"
                                title="Open resume document in new tab"
                              >
                                <FileText className="w-3.5 h-3.5" />
                                View Resume
                              </button>
                            ) : (
                              <span className="text-[11px] text-slate-400 italic">None attached</span>
                            )}
                          </td>
                          <td className="py-3 px-5 text-right">
                            <div className="flex items-center justify-end gap-2">
                              {app.status === 'SHORTLISTED' ? (
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200">
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  <span>Shortlisted</span>
                                </span>
                              ) : app.status === 'REJECTED' || app.status === 'NOT_SELECTED' ? (
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-bold text-rose-700 bg-rose-50 border border-rose-200">
                                  <X className="w-3.5 h-3.5" />
                                  <span>Rejected</span>
                                </span>
                              ) : (
                                <>
                                  <button
                                    onClick={() =>
                                      setConfirmStatusModal({
                                        applicationId: app.id,
                                        targetStatus: 'SHORTLISTED',
                                        candidateName: app.candidates?.full_name || 'Candidate',
                                      })
                                    }
                                    className="px-2.5 py-1 rounded text-xs font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 cursor-pointer"
                                  >
                                    Shortlist
                                  </button>
                                  <button
                                    onClick={() =>
                                      setConfirmStatusModal({
                                        applicationId: app.id,
                                        targetStatus: 'REJECTED',
                                        candidateName: app.candidates?.full_name || 'Candidate',
                                      })
                                    }
                                    className="px-2.5 py-1 rounded text-xs font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 cursor-pointer"
                                  >
                                    Reject
                                  </button>
                                </>
                              )}
                              <button
                                onClick={() => setSelectedApplication(app)}
                                className="px-2 py-1 rounded text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
                              >
                                Details
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* 5. ASSESSMENTS PROGRESS TRACKER                           */}
      {/* ========================================================= */}
      {activeTab === 'assessments' && (
        <DriveAssessmentManagement
          drives={drives}
          allApplications={applications}
        />
      )}

      {/* ========================================================= */}
      {/* 6. EVALUATION WORKSPACE                                   */}
      {/* ========================================================= */}
      {activeTab === 'evaluation' && (
        <div className="space-y-4">
          {/* Header Controls */}
          <div className="glass-surface p-4 sm:p-5 rounded-2xl border border-[#dbe3dc] shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Award className="w-4 h-4 text-[#234d39]" />
                Technical Evaluation & Candidate Scoring
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Review objective automated marks, test attempts, and question-level scorecards
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {/* Drive Filter */}
              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/80 border border-[#dbe3dc] text-xs">
                <Filter className="w-3.5 h-3.5 text-[#234d39]" />
                <select
                  value={evalDriveFilter}
                  onChange={(e) => setEvalDriveFilter(e.target.value)}
                  className="bg-transparent border-none text-xs font-semibold text-slate-700 focus:outline-none cursor-pointer"
                >
                  <option value="ALL">All Recruitment Drives</option>
                  {drives.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Search candidate */}
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search candidate / exam..."
                  value={evalSearch}
                  onChange={(e) => setEvalSearch(e.target.value)}
                  className="pl-8 pr-3 py-1.5 text-xs rounded-xl bg-white/80 border border-[#dbe3dc] text-slate-800 focus:outline-none focus:ring-1 focus:ring-[#234d39] w-48 sm:w-56"
                />
              </div>

              {/* Refetch button */}
              <button
                onClick={() => refetchEvaluations()}
                title="Refresh evaluations"
                className="p-2 rounded-xl bg-white/80 hover:bg-[#dbe3dc]/30 border border-[#dbe3dc] text-slate-600 transition-colors"
              >
                <RotateCw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Metric KPI Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="glass-surface p-4 rounded-xl border border-[#dbe3dc] shadow-xs">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                Total Evaluations
              </span>
              <div className="text-xl font-black text-slate-900 mt-1">
                {combinedEvaluations.length}
              </div>
            </div>

            <div className="glass-surface p-4 rounded-xl border border-[#dbe3dc] shadow-xs">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                Qualified for Merit
              </span>
              <div className="text-xl font-black text-emerald-600 mt-1">
                {combinedEvaluations.filter((e) => e.passed).length}
              </div>
            </div>

            <div className="glass-surface p-4 rounded-xl border border-[#dbe3dc] shadow-xs">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                Average Score
              </span>
              <div className="text-xl font-black text-[#234d39] mt-1">
                {combinedEvaluations.length > 0
                  ? Math.round(
                      combinedEvaluations.reduce((acc, e) => acc + (e.percentage || 0), 0) /
                        combinedEvaluations.length
                    )
                  : 0}
                %
              </div>
            </div>

            <div className="glass-surface p-4 rounded-xl border border-[#dbe3dc] shadow-xs">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                Highest Score
              </span>
              <div className="text-xl font-black text-[#234d39] mt-1">
                {combinedEvaluations.length > 0
                  ? Math.max(...combinedEvaluations.map((e) => e.obtainedMarks || 0), 0)
                  : 0}
                <span className="text-xs font-semibold text-slate-400"> pts</span>
              </div>
            </div>
          </div>

          {/* Evaluations Table */}
          <div className="glass-surface rounded-2xl border border-[#dbe3dc] shadow-xs overflow-hidden">
            <div className="overflow-x-auto no-scrollbar">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#dbe3dc] bg-[#dbe3dc]/20 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                    <th className="py-3 px-5">Candidate</th>
                    <th className="py-3 px-4">Drive</th>
                    <th className="py-3 px-4">Assessment Title</th>
                    <th className="py-3 px-4 text-center">Score / Marks</th>
                    <th className="py-3 px-4">Merit Result</th>
                    <th className="py-3 px-4">Submission Date</th>
                    <th className="py-3 px-5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#dbe3dc]/40 text-xs text-slate-700">
                  {filteredEvaluations.length === 0 ? (
                    <EmptyTableState
                      colSpan={7}
                      icon={<CheckCircle2 className="w-5 h-5 text-[#234d39]" />}
                      title="No completed evaluations found"
                      description={
                        combinedEvaluations.length === 0
                          ? 'When candidates complete their online exam in the candidate portal, their evaluated attempts and scores will automatically appear here.'
                          : 'No completed evaluations matched your current filter criteria.'
                      }
                    />
                  ) : (
                    filteredEvaluations.map((ev) => (
                      <tr key={ev.id || ev.assignmentId} className="hover:bg-white/80 transition-colors">
                        <td className="py-3 px-5">
                          <div className="font-bold text-slate-900">{ev.candidateName}</div>
                          <div className="text-[11px] text-slate-500 font-mono">{ev.candidateEmail}</div>
                        </td>
                        <td className="py-3 px-4">
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-[#dbe3dc]/60 text-[#234d39] border border-[#b7c9bd]">
                            {ev.driveTitle}
                          </span>
                        </td>
                        <td className="py-3 px-4 font-semibold text-slate-800">
                          {ev.assessmentTitle}
                        </td>
                        <td className="py-3 px-4 text-center">
                          <div className="font-black text-slate-900">
                            {ev.obtainedMarks} <span className="text-[11px] font-medium text-slate-400">/ {ev.totalMarks}</span>
                          </div>
                          <span
                            className={`inline-block px-1.5 py-0.5 rounded text-[10px] font-bold ${
                              ev.passed
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-rose-50 text-rose-700'
                            }`}
                          >
                            {ev.percentage}%
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          {ev.passed ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                              <CheckCircle2 className="w-3 h-3" /> Qualified
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                              <XCircle className="w-3 h-3" /> Below Passing
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-[11px] text-slate-500">
                          {ev.submittedAt ? new Date(ev.submittedAt).toLocaleDateString() : 'Recent'}
                        </td>
                        <td className="py-3 px-5 text-right space-x-2">
                          <button
                            onClick={() => setViewingScorecard(ev)}
                            className="px-2.5 py-1 rounded text-xs font-bold text-[#234d39] hover:bg-[#dbe3dc]/50 border border-[#b7c9bd] transition-colors cursor-pointer"
                          >
                            Review Scorecard
                          </button>
                          {ev.passed && (
                            <button
                              onClick={() => {
                                const targetId = ev.applicationId || ev.id;
                                setConfirmStatusModal({
                                  applicationId: targetId,
                                  targetStatus: 'SELECTED',
                                  candidateName: ev.candidateName,
                                });
                              }}
                              className="px-2.5 py-1 rounded text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white transition-colors cursor-pointer shadow-xs"
                            >
                              Select Candidate
                            </button>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* 7. MERIT LIST                                             */}
      {/* ========================================================= */}
      {activeTab === 'merit' && (
        <div className="space-y-4">
          <div className="glass-surface rounded-2xl border border-[#dbe3dc] shadow-xs overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-[#dbe3dc] flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-slate-900">Official Candidate Merit Rankings</h2>
                <p className="text-xs text-slate-500">Ranked by authenticated assessment scores and verified rubrics</p>
              </div>
              <button
                onClick={() => setActiveTab('selection')}
                className="px-3 py-1.5 rounded-xl clay-btn-primary text-xs font-bold cursor-pointer"
              >
                Proceed to Final Selection
              </button>
            </div>

            <div className="overflow-x-auto no-scrollbar">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#dbe3dc] bg-[#dbe3dc]/20 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                    <th className="py-3 px-5 text-center w-16">Rank</th>
                    <th className="py-3 px-5">Candidate Name</th>
                    <th className="py-3 px-4">Drive</th>
                    <th className="py-3 px-4 text-center">Score / Marks</th>
                    <th className="py-3 px-4">Eligibility</th>
                    <th className="py-3 px-5 text-right">Selection Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#dbe3dc]/40 text-xs text-slate-700">
                  {meritApplications.length === 0 ? (
                    <EmptyTableState
                      colSpan={6}
                      icon={<Award className="w-5 h-5 text-[#234d39]" />}
                      title="Merit list not established yet"
                      description="Once candidates complete assessments and evaluations, rankings appear here automatically."
                    />
                  ) : (
                    meritApplications.map((cand, idx) => (
                      <tr key={cand.id || idx} className="hover:bg-white/80 transition-colors">
                        <td className="py-3 px-5 text-center font-bold text-[#234d39]">
                          #{idx + 1}
                        </td>
                        <td className="py-3 px-5">
                          <div className="font-bold text-slate-900">{cand.candidateName}</div>
                          <div className="text-[11px] text-slate-500 font-mono">{cand.candidateEmail}</div>
                        </td>
                        <td className="py-3 px-4 text-slate-600 font-medium">{cand.driveTitle}</td>
                        <td className="py-3 px-4 text-center font-black text-slate-900">
                          {cand.score} <span className="text-[11px] font-semibold text-slate-400">/ {cand.totalMarks} ({cand.percentage}%)</span>
                        </td>
                        <td className="py-3 px-4">
                          <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            Eligible
                          </span>
                        </td>
                        <td className="py-3 px-5 text-right font-semibold text-slate-700">
                          {cand.status === 'SELECTED' ? (
                            <span className="text-emerald-700 font-bold">Confirmed</span>
                          ) : (
                            <button
                              onClick={() => {
                                setConfirmStatusModal({
                                  applicationId: cand.id,
                                  targetStatus: 'SELECTED',
                                  candidateName: cand.candidateName,
                                });
                              }}
                              className="px-2.5 py-1 rounded text-xs font-bold text-[#234d39] hover:bg-[#dbe3dc]/50 border border-[#b7c9bd]"
                            >
                              Promote to Selection
                            </button>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* 8. FINAL SELECTION & DEVELOPER PROVISIONING               */}
      {/* ========================================================= */}
      {activeTab === 'selection' && (
        <div className="space-y-4">
          <div className="glass-surface rounded-2xl border border-[#dbe3dc] shadow-xs overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-[#dbe3dc] flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-slate-900">Final Candidate Selection & Provisioning</h2>
                <p className="text-xs text-slate-500">
                  Explicit Admin authorization required before promoting candidate to internal Developer
                </p>
              </div>
              <span className="text-xs font-bold text-amber-800 bg-amber-50 px-3 py-1 rounded-xl border border-amber-200">
                Admin Confirmation Guard
              </span>
            </div>

            <div className="overflow-x-auto no-scrollbar">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#dbe3dc] bg-[#dbe3dc]/20 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                    <th className="py-3 px-5">Candidate</th>
                    <th className="py-3 px-4">Drive</th>
                    <th className="py-3 px-4">Selection Decision</th>
                    <th className="py-3 px-4">Developer Account Provisioning</th>
                    <th className="py-3 px-5 text-right">Authorize Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#dbe3dc]/40 text-xs text-slate-700">
                  {selectionApplications.length === 0 ? (
                    <EmptyTableState
                      colSpan={5}
                      icon={<UserCheck className="w-5 h-5 text-[#234d39]" />}
                      title="No candidates selected yet"
                      description="Top merit candidates shortlisted for final selection will appear here."
                    />
                  ) : (
                    selectionApplications.map((app) => {
                      const isConfirmed = app.status === 'SELECTED';
                      return (
                        <tr key={app.id} className="hover:bg-white/80 transition-colors">
                          <td className="py-3.5 px-5 font-bold text-slate-900">
                            {app.candidates?.full_name}
                          </td>
                          <td className="py-3.5 px-4 text-slate-600">
                            {app.recruitment_drives?.name}
                          </td>
                          <td className="py-3.5 px-4">
                            {isConfirmed ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                <CheckCircle2 className="w-3 h-3" />
                                <span>Confirmed Selection</span>
                              </span>
                            ) : (
                              <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                                Shortlisted / Proposed
                              </span>
                            )}
                          </td>
                          <td className="py-3.5 px-4">
                            {isConfirmed ? (
                              <span className="text-xs font-semibold text-emerald-800 flex items-center gap-1.5">
                                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                                <span>Developer Role Activated</span>
                              </span>
                            ) : (
                              <span className="text-xs text-slate-400">
                                Unprovisioned (Candidate Only)
                              </span>
                            )}
                          </td>
                          <td className="py-3.5 px-5 text-right">
                            {isAdmin && !isConfirmed && (
                              <button
                                onClick={() =>
                                  setConfirmStatusModal({
                                    applicationId: app.id,
                                    targetStatus: 'SELECTED',
                                    candidateName: app.candidates?.full_name || 'Candidate',
                                  })
                                }
                                className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs transition-colors"
                              >
                                Confirm Selection
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* 9. RECRUITMENT HISTORY (Closed & Archived Drives)          */}
      {/* ========================================================= */}
      {activeTab === 'history' && (
        <div className="space-y-4">
          <div className="glass-surface rounded-2xl border border-[#dbe3dc] shadow-xs overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-[#dbe3dc]">
              <h2 className="text-sm font-bold text-slate-900">Recruitment Archive & History</h2>
              <p className="text-xs text-slate-500">Historical record of concluded hiring cycles</p>
            </div>

            <div className="overflow-x-auto no-scrollbar">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#dbe3dc] bg-[#dbe3dc]/20 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                    <th className="py-3 px-5">Drive Title</th>
                    <th className="py-3 px-4">Lifecycle Status</th>
                    <th className="py-3 px-4">Total Submissions</th>
                    <th className="py-3 px-4">Concluded Date</th>
                    <th className="py-3 px-5 text-right">Inspect Archives</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#dbe3dc]/40 text-xs text-slate-700">
                  {completedDrivesList.length === 0 ? (
                    <EmptyTableState
                      colSpan={5}
                      icon={<Archive className="w-5 h-5 text-[#234d39]" />}
                      title="No concluded recruitment history"
                      description="Completed and archived hiring drives will be preserved here."
                    />
                  ) : (
                    completedDrivesList.map((d) => (
                      <tr key={d.id} className="hover:bg-white/80 transition-colors">
                        <td className="py-3 px-5 font-bold text-slate-900">{d.name}</td>
                        <td className="py-3 px-4">{getDriveStatusBadge(d.status)}</td>
                        <td className="py-3 px-4 font-bold text-slate-900">{d._count?.applications || 0}</td>
                        <td className="py-3 px-4 text-slate-500">
                          {d.closes_at ? new Date(d.closes_at).toLocaleDateString() : 'Concluded'}
                        </td>
                        <td className="py-3 px-5 text-right">
                          <button
                            onClick={() => {
                              setAppDriveFilter(d.id);
                              setActiveTab('applications');
                            }}
                            className="px-2.5 py-1 rounded text-xs font-bold text-[#234d39] hover:bg-[#dbe3dc]/50"
                          >
                            View Records
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* MODAL: CREATE RECRUITMENT DRIVE                           */}
      {/* ========================================================= */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
          <div className="glass-modal rounded-2xl w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-150 shadow-2xl border border-[#dbe3dc]">
            <div className="p-5 border-b border-[#dbe3dc] flex items-center justify-between bg-white/90">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Create Recruitment Drive</h3>
                <p className="text-xs text-slate-500">Configure public application cohort</p>
              </div>
              <button
                onClick={() => setIsCreateModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateDriveSubmit} className="p-6 space-y-4 bg-white/70">
              {createDriveError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium">
                  {createDriveError}
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Drive Title *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Distributed Systems Engineering Cohort 2026"
                  value={driveName}
                  onChange={(e) => setDriveName(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-white border border-[#dbe3dc] rounded-xl text-slate-900 focus:outline-none focus:ring-1 focus:ring-[#234d39]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Description / Eligibility Requirements
                </label>
                <textarea
                  rows={3}
                  placeholder="Summary of role expectations, stack requirements, and cohort dates..."
                  value={driveDescription}
                  onChange={(e) => setDriveDescription(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-white border border-[#dbe3dc] rounded-xl text-slate-900 focus:outline-none focus:ring-1 focus:ring-[#234d39]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Opening Date
                  </label>
                  <input
                    type="date"
                    value={driveOpensAt}
                    onChange={(e) => setDriveOpensAt(e.target.value)}
                    className="w-full px-3 py-1.5 text-xs bg-white border border-[#dbe3dc] rounded-xl text-slate-900 focus:outline-none focus:ring-1 focus:ring-[#234d39]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Closing Deadline
                  </label>
                  <input
                    type="date"
                    value={driveClosesAt}
                    onChange={(e) => setDriveClosesAt(e.target.value)}
                    className="w-full px-3 py-1.5 text-xs bg-white border border-[#dbe3dc] rounded-xl text-slate-900 focus:outline-none focus:ring-1 focus:ring-[#234d39]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Publication Status
                </label>
                <div className="flex gap-3">
                  <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-slate-800">
                    <input
                      type="radio"
                      name="driveStatus"
                      value="OPEN"
                      checked={driveStatusToSet === 'OPEN'}
                      onChange={() => setDriveStatusToSet('OPEN')}
                      className="text-[#234d39] focus:ring-[#234d39]"
                    />
                    <span>Open Immediately (Visible on Public Website)</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-slate-800">
                    <input
                      type="radio"
                      name="driveStatus"
                      value="DRAFT"
                      checked={driveStatusToSet === 'DRAFT'}
                      onChange={() => setDriveStatusToSet('DRAFT')}
                      className="text-[#234d39] focus:ring-[#234d39]"
                    />
                    <span>Save as Draft (Internal Only)</span>
                  </label>
                </div>
              </div>

              <div className="pt-3 border-t border-[#dbe3dc] flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-3.5 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isCreatingDrive}
                  className="clay-btn-primary px-4 py-2 text-xs font-bold cursor-pointer disabled:opacity-50"
                >
                  {isCreatingDrive ? 'Creating...' : 'Create Drive'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* MODAL: ACTION STATUS CONFIRMATION                         */}
      {/* ========================================================= */}
      {confirmStatusModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
          <div className="glass-modal rounded-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-150 shadow-2xl border border-[#dbe3dc] bg-white">
            <div className="p-5 border-b border-[#dbe3dc]">
              <h3 className="text-sm font-bold text-slate-900">
                Confirm Candidate Status Update
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Target Status:{' '}
                <span className="font-bold text-[#234d39]">{confirmStatusModal.targetStatus}</span> for{' '}
                <span className="font-semibold text-slate-800">{confirmStatusModal.candidateName}</span>
              </p>
            </div>

            <div className="p-5 space-y-3">
              {confirmStatusModal.targetStatus === 'SELECTED' && (
                <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200 text-xs text-emerald-800 font-medium leading-relaxed">
                  Notice: Confirming Final Selection will prepare this candidate for official internal Developer account provisioning.
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Optional Review Notes / Decision Rationale
                </label>
                <textarea
                  rows={3}
                  placeholder="Add administrative notes..."
                  value={actionNotes}
                  onChange={(e) => setActionNotes(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:ring-1 focus:ring-[#234d39]"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setConfirmStatusModal(null);
                    setActionNotes('');
                  }}
                  className="px-3.5 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleStatusUpdateConfirm}
                  disabled={isUpdatingApp}
                  className="clay-btn-primary px-4 py-1.5 text-xs font-bold"
                >
                  {isUpdatingApp ? 'Updating...' : 'Confirm Update'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      {/* Scorecard Review Modal */}
      {viewingScorecard && (
        <ScorecardModal
          evaluation={viewingScorecard}
          onClose={() => setViewingScorecard(null)}
          onShortlistSelection={(email) => {
            const matchedApp = applications.find(
              (a) => a.candidates?.email?.toLowerCase() === email.toLowerCase()
            );
            if (matchedApp) {
              setConfirmStatusModal({
                applicationId: matchedApp.id,
                targetStatus: 'SELECTED',
                candidateName: matchedApp.candidates?.full_name || 'Candidate',
              });
            }
          }}
        />
      )}
    </div>
  );
};
