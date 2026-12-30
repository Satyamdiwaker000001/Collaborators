import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FileBarChart2,
  FolderKanban,
  Search,
  Send,
  Sparkles,
  Target,
  Trophy,
  Users,
  Users2,
  AlertTriangle,
  PlusCircle,
  UserPlus,
  FileText,
  XCircle,
} from 'lucide-react';
import { useAuthStore } from '@/features/auth/authStore';
import {
  useProjects,
  useMyProjects,
  useProgressTracker,
} from '@/features/projects/hooks/useProjects';
import { useTeams, useMyTeams } from '@/features/teams/hooks/useTeams';
import { useTasks, useMyLeadScope } from '@/features/tasks/hooks/useTasks';
import { useUsers } from '@/features/users/hooks/useUsers';
import { useRecruitmentStats } from '@/features/recruitment/hooks/useRecruitment';
import { Roles } from '@/types';
import { AdminChangeRequestsPanel } from './AdminChangeRequestsPanel';
import { TeamChangeRequestsPanel } from './TeamChangeRequestsPanel';

interface QuickJumpItem {
  label: string;
  desc: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
}

function getTaskDueDate(t: any): Date | null {
  const raw = t?.due_at || t?.dueDate;
  if (!raw) return null;
  const d = new Date(raw);
  return Number.isNaN(d.getTime()) ? null : d;
}

function getTaskProjectId(t: any): string | undefined {
  return t?.project_id || t?.projectId;
}

function getTaskProjectName(t: any): string {
  return t?.projects?.name || t?.project?.name || t?.projectName || 'Active Project';
}

function getTaskAssigneeName(t: any): string {
  return (
    t?.task_assignments?.[0]?.users_task_assignments_developer_user_idTousers?.full_name ||
    t?.assignee?.name ||
    t?.assigneeName ||
    'Unassigned'
  );
}

function isTaskAssignedTo(t: any, userId?: string): boolean {
  if (!userId) return false;
  if (t?.assigneeId === userId || t?.developerId === userId) return true;
  if (Array.isArray(t?.task_assignments)) {
    return t.task_assignments.some(
      (a: any) =>
        a?.developer_user_id === userId ||
        a?.users_task_assignments_developer_user_idTousers?.id === userId,
    );
  }
  return false;
}

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

function StatusPill({ status }: { status: string }) {
  const cls =
    status === 'VERIFIED' || status === 'COMPLETED'
      ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-300 dark:border-emerald-500/20'
      : status === 'SUBMITTED'
      ? 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/10 dark:text-amber-300 dark:border-amber-500/20'
      : status === 'REJECTED'
      ? 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-500/10 dark:text-rose-300 dark:border-rose-500/20'
      : 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-white/5 dark:text-slate-300 dark:border-white/10';

  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ${cls}`}>
      {status.replace('_', ' ')}
    </span>
  );
}

export const AtriumCommandDashboard: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const role = user?.role || Roles.DEVELOPER;
  const isAdmin = role === Roles.ADMIN;
  const isMentor = role === Roles.MENTOR;

  const { data: leadScopeData } = useMyLeadScope();
  const isTeamLead = Boolean(leadScopeData?.data?.isTeamLead);
  const ledProjectIds = leadScopeData?.data?.ledProjectIds ?? [];

  const [commandQuery, setCommandQuery] = useState('');

  // Live data queries (scoped cleanly by role)
  const { data: allProjectsData } = useProjects({ limit: 100 });
  const { data: myProjectsData } = useMyProjects();
  const { data: allTeamsData } = useTeams({ limit: 100 });
  const { data: myTeamsData } = useMyTeams();
  const { data: tasksData } = useTasks({ limit: 200 });
  const { data: trackerData } = useProgressTracker();
  const { data: usersData } = useUsers({ limit: 100 });
  const { data: recruitmentStats } = useRecruitmentStats();

  const extractList = (res: any): any[] => {
    const raw = res?.data;
    if (Array.isArray(raw)) return raw;
    if (Array.isArray(raw?.data)) return raw.data;
    return [];
  };

  const projects = isAdmin ? extractList(allProjectsData) : extractList(myProjectsData);
  const teams = isAdmin ? extractList(allTeamsData) : extractList(myTeamsData);
  const allTasks = extractList(tasksData);
  const allUsers = isAdmin ? extractList(usersData) : [];
  const trackerItems = trackerData?.data ?? [];

  const projectIds = useMemo(() => new Set(projects.map((p) => p.id)), [projects]);

  const scopedTasks = useMemo(() => {
    if (isAdmin) return allTasks;
    if (isMentor || isTeamLead) {
      if (projectIds.size === 0) return allTasks;
      return allTasks.filter((t) => {
        const pid = getTaskProjectId(t);
        return pid ? projectIds.has(pid) : false;
      });
    }
    return allTasks.filter((t) => isTaskAssignedTo(t, user?.id));
  }, [isAdmin, isMentor, isTeamLead, allTasks, projectIds, user?.id]);

  const now = new Date();
  const submittedTasks = useMemo(() => scopedTasks.filter((t) => t.status === 'SUBMITTED'), [scopedTasks]);
  const verifiedTasks = useMemo(() => scopedTasks.filter((t) => t.status === 'VERIFIED'), [scopedTasks]);
  const rejectedTasks = useMemo(() => scopedTasks.filter((t) => t.status === 'REJECTED'), [scopedTasks]);
  const overdueTasks = useMemo(
    () =>
      scopedTasks.filter((t) => {
        if (t.status === 'VERIFIED' || t.status === 'CANCELLED') return false;
        const due = getTaskDueDate(t);
        return Boolean(due && due < now);
      }),
    [scopedTasks],
  );
  const avgProgress = useMemo(() => {
    const relevant = isAdmin ? trackerItems : trackerItems.filter((i) => projectIds.has(i.projectId));
    if (relevant.length === 0) return 0;
    return Math.round(relevant.reduce((sum, i) => sum + i.progressPercent, 0) / relevant.length);
  }, [isAdmin, trackerItems, projectIds]);

  const effectiveRoleLabel = isAdmin
    ? 'Executive · Admin'
    : isMentor
    ? 'Oversight · Mentor'
    : isTeamLead
    ? 'Sprint Lead · Team Lead'
    : 'Focus · Developer';

  const displayName =
    user?.displayName ||
    user?.firstName ||
    user?.email?.split('@')[0] ||
    'Teammate';

  // Atrium 10-second Morning Brief summary line
  const briefSummary = isAdmin
    ? `${projects.length} active projects and ${teams.length} squads are running at ${avgProgress}% avg progress. ${submittedTasks.length} PRs are in mentor review and ${recruitmentStats?.totalApplications ?? 0} total applications are logged.`
    : isMentor
    ? `${submittedTasks.length} PR ${submittedTasks.length === 1 ? 'submission needs' : 'submissions need'} your verification right now, with ${overdueTasks.length} overdue ${overdueTasks.length === 1 ? 'task' : 'tasks'} across ${teams.length} assigned squads.`
    : isTeamLead
    ? `Your squad is at ${avgProgress}% goal completion. ${submittedTasks.length} PRs await mentor review, ${rejectedTasks.length} need rework, and ${overdueTasks.length} are overdue.`
    : `You have ${scopedTasks.length - verifiedTasks.length} active ${scopedTasks.length - verifiedTasks.length === 1 ? 'task' : 'tasks'} (${submittedTasks.length} submitted for review, ${rejectedTasks.length} needing fixes, ${overdueTasks.length} overdue).`;

  // Role-scoped Quick Command items (strictly hides Admin-only links)
  const quickCommands: QuickJumpItem[] = useMemo(() => {
    const base: QuickJumpItem[] = [
      { label: 'Progress Tracker', desc: 'Shared live goal completion', href: '/tracker', icon: Target },
      { label: 'Leaderboard', desc: 'Live verified rankings', href: '/leaderboard', icon: Trophy },
      { label: 'Projects', desc: 'Workspaces, docs & reports', href: '/projects', icon: FolderKanban },
      { label: 'Tasks', desc: 'Active deliverables & PRs', href: '/tasks', icon: ClipboardCheck },
      { label: 'Reports', desc: 'Team Lead progress reports', href: '/reports', icon: FileBarChart2 },
    ];
    if (isAdmin) {
      return [
        { label: 'Recruitment', desc: 'Drives, screening & exams', href: '/recruitment', icon: UserPlus },
        { label: 'Members Directory', desc: 'Create users & reset passwords', href: '/members', icon: Users },
        { label: 'Analytics', desc: 'Diagnostics & bottlenecks', href: '/analytics', icon: BarChart3 },
        ...base,
      ];
    }
    if (isMentor) {
      return [
        { label: 'Review Queue', desc: `${submittedTasks.length} PRs awaiting verification`, href: '/reviews', icon: ClipboardCheck },
        { label: 'Analytics', desc: 'Velocity & rework diagnostics', href: '/analytics', icon: BarChart3 },
        { label: 'Assigned Teams', desc: 'Rosters & leader assignment', href: '/teams', icon: Users2 },
        ...base,
      ];
    }
    return [
      { label: 'Submissions', desc: 'Track your submitted PR links', href: '/submissions', icon: Send },
      { label: 'My Team', desc: 'Squad members & mentor', href: '/teams', icon: Users2 },
      ...base,
    ];
  }, [isAdmin, isMentor, submittedTasks.length]);

  const matchedCommands = useMemo(() => {
    const q = commandQuery.trim().toLowerCase();
    if (!q) return [];
    return quickCommands.filter(
      (c) => c.label.toLowerCase().includes(q) || c.desc.toLowerCase().includes(q),
    );
  }, [commandQuery, quickCommands]);

  // 4 Atrium Health Metrics per role
  const healthMetrics = isAdmin
    ? [
        { label: 'Active Projects', value: projects.length, sub: `${avgProgress}% avg progress`, href: '/projects', icon: FolderKanban },
        { label: 'Squads / Teams', value: teams.length, sub: `${allUsers.length} total members`, href: '/teams', icon: Users2 },
        { label: 'Applications', value: recruitmentStats?.totalApplications ?? 0, sub: 'Recruitment pipeline', href: '/recruitment', icon: UserPlus },
        { label: 'Overdue Risk', value: overdueTasks.length, sub: `${submittedTasks.length} awaiting mentor`, href: '/tracker', icon: AlertTriangle },
      ]
    : isMentor
    ? [
        { label: 'PRs to Verify', value: submittedTasks.length, sub: 'Action required', href: '/reviews', icon: ClipboardCheck },
        { label: 'Assigned Squads', value: teams.length, sub: `${projects.length} active projects`, href: '/teams', icon: Users2 },
        { label: 'Verified Tasks', value: verifiedTasks.length, sub: `${avgProgress}% squad progress`, href: '/tracker', icon: CheckCircle2 },
        { label: 'Overdue Watch', value: overdueTasks.length, sub: `${rejectedTasks.length} rejected / rework`, href: '/analytics', icon: AlertTriangle },
      ]
    : isTeamLead
    ? [
        { label: 'Squad Progress', value: `${avgProgress}%`, sub: `${verifiedTasks.length}/${scopedTasks.length} verified`, href: '/tracker', icon: Target },
        { label: 'Awaiting Review', value: submittedTasks.length, sub: 'Sent to mentor', href: '/submissions', icon: Send },
        { label: 'Rework Needed', value: rejectedTasks.length, sub: 'Address feedback', href: '/tasks', icon: XCircle },
        { label: 'Overdue Tasks', value: overdueTasks.length, sub: 'Check squad load', href: '/tasks', icon: AlertTriangle },
      ]
    : [
        { label: 'My Active Tasks', value: scopedTasks.length - verifiedTasks.length, sub: `${scopedTasks.length} total assigned`, href: '/tasks', icon: ClipboardCheck },
        { label: 'Submitted PRs', value: submittedTasks.length, sub: 'Awaiting mentor review', href: '/submissions', icon: Send },
        { label: 'Verified Done', value: verifiedTasks.length, sub: 'Approved deliverables', href: '/leaderboard', icon: CheckCircle2 },
        { label: 'Overdue Tasks', value: overdueTasks.length, sub: `${rejectedTasks.length} need rework`, href: '/tasks', icon: Clock },
      ];

  // Primary Action Pills inside Morning Brief
  const briefPills = isAdmin
    ? [
        { label: 'New Project', href: '/projects', icon: PlusCircle },
        { label: 'Review Escalations', href: '/tracker', icon: Target },
        { label: 'Invite Member', href: '/members', icon: UserPlus },
      ]
    : isMentor
    ? [
        { label: `Verify ${submittedTasks.length} PRs`, href: '/reviews', icon: ClipboardCheck },
        { label: 'Read Reports', href: '/reports', icon: FileBarChart2 },
        { label: 'Open Analytics', href: '/analytics', icon: BarChart3 },
      ]
    : isTeamLead
    ? [
        { label: 'Assign Task', href: '/tasks', icon: PlusCircle },
        { label: 'Upload Spec (.md)', href: ledProjectIds[0] ? `/projects/${ledProjectIds[0]}` : '/projects', icon: FileText },
        { label: 'Submit Report', href: '/reports', icon: FileBarChart2 },
      ]
    : [
        { label: 'Open My Tasks', href: '/tasks', icon: ClipboardCheck },
        { label: 'My Submissions', href: '/submissions', icon: Send },
        { label: 'Project Progress', href: '/tracker', icon: Target },
      ];

  // Main action queue list (right-sized for "Run your day in 10 seconds")
  const actionQueue = useMemo(() => {
    if (isMentor) return submittedTasks.slice(0, 6);
    if (isAdmin) return overdueTasks.length > 0 ? overdueTasks.slice(0, 6) : submittedTasks.slice(0, 6);
    const prioritized = [
      ...rejectedTasks,
      ...overdueTasks.filter((t) => t.status !== 'REJECTED'),
      ...scopedTasks.filter((t) => t.status === 'IN_PROGRESS' || t.status === 'PENDING' || t.status === 'SUBMITTED'),
    ];
    const seen = new Set<string>();
    return prioritized.filter((t) => {
      if (seen.has(t.id)) return false;
      seen.add(t.id);
      return true;
    }).slice(0, 6);
  }, [isAdmin, isMentor, submittedTasks, overdueTasks, rejectedTasks, scopedTasks]);

  const displayedTracker = useMemo(() => {
    const list = isAdmin ? trackerItems : trackerItems.filter((i) => projectIds.has(i.projectId));
    return list.slice(0, 5);
  }, [isAdmin, trackerItems, projectIds]);

  return (
    <div className="space-y-5 pb-10">
      {/* 1. ATRIUM MORNING BRIEF & COMMAND BAR */}
      <section className="rounded-2xl border border-slate-200/90 dark:border-white/10 bg-white dark:bg-[#111614] p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-[#dbe3dc]/70 dark:bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#234d39] dark:text-emerald-300">
              <Sparkles className="w-3 h-3" />
              <span>{effectiveRoleLabel}</span>
            </div>
            <h1 className="text-2xl sm:text-[26px] font-black tracking-tight text-slate-900 dark:text-slate-100">
              {getGreeting()}, {displayName}
            </h1>
            <p className="text-xs sm:text-[13px] leading-relaxed text-slate-600 dark:text-slate-400">
              {briefSummary}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {briefPills.map((pill, idx) => {
              const Icon = pill.icon;
              return (
                <Link
                  key={pill.label}
                  to={pill.href}
                  className={
                    idx === 0
                      ? 'inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#234d39] dark:bg-emerald-500 px-3.5 text-xs font-semibold text-white dark:text-[#062118] hover:bg-[#1c3e2e] dark:hover:bg-emerald-400 transition-colors shadow-xs'
                      : 'inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 px-3 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10 transition-colors'
                  }
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{pill.label}</span>
                </Link>
              );
            })}
          </div>
        </div>

        {/* Atrium Action Command Bar */}
        <div className="relative">
          <div className="flex items-center gap-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50/80 dark:bg-black/30 px-3.5 h-11 focus-within:border-[#234d39] dark:focus-within:border-emerald-400 transition-colors">
            <Search className="w-4 h-4 text-slate-400 shrink-0" />
            <input
              type="text"
              value={commandQuery}
              onChange={(e) => setCommandQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && matchedCommands[0]) {
                  navigate(matchedCommands[0].href);
                  setCommandQuery('');
                }
              }}
              placeholder="Quick jump — search Projects, Tasks, Reports, Tracker, Leaderboard…"
              className="flex-1 bg-transparent text-xs sm:text-sm text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none"
            />
            <span className="hidden sm:inline-flex rounded-md border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 px-1.5 py-0.5 font-mono text-[10px] text-slate-500 dark:text-slate-400">
              Enter ↵
            </span>
          </div>

          {matchedCommands.length > 0 && (
            <div className="absolute left-0 right-0 top-12 z-20 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#141a18] shadow-lg overflow-hidden divide-y divide-slate-100 dark:divide-white/5">
              {matchedCommands.map((cmd) => {
                const Icon = cmd.icon;
                return (
                  <button
                    key={cmd.href}
                    type="button"
                    onClick={() => {
                      navigate(cmd.href);
                      setCommandQuery('');
                    }}
                    className="w-full px-4 py-2.5 flex items-center justify-between gap-3 text-left hover:bg-slate-50 dark:hover:bg-white/5 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="p-1.5 rounded-lg bg-[#dbe3dc]/70 dark:bg-emerald-500/10 text-[#234d39] dark:text-emerald-300">
                        <Icon className="w-3.5 h-3.5" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">{cmd.label}</p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{cmd.desc}</p>
                      </div>
                    </div>
                    <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* 2. FOUR HEALTH METRICS STRIP */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {healthMetrics.map((m) => {
          const Icon = m.icon;
          return (
            <Link
              key={m.label}
              to={m.href}
              className="group rounded-2xl border border-slate-200/90 dark:border-white/10 bg-white dark:bg-[#111614] p-4 sm:p-5 shadow-xs hover:border-[#234d39]/40 dark:hover:border-emerald-400/40 transition-all"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">{m.label}</span>
                <span className="p-1.5 rounded-lg bg-slate-100 dark:bg-white/5 text-[#234d39] dark:text-emerald-300 group-hover:bg-[#dbe3dc]/70 dark:group-hover:bg-emerald-500/15 transition-colors">
                  <Icon className="w-4 h-4" />
                </span>
              </div>
              <p className="mt-2 text-2xl sm:text-3xl font-black tracking-tight text-slate-900 dark:text-slate-100 tabular-nums">
                {m.value}
              </p>
              <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">{m.sub}</p>
            </Link>
          );
        })}
      </section>

      {/* 3. ATRIUM ASYMMETRIC BENTO GRID (65% DECISIONS / 35% TRACKER) */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Primary Decision / Action Queue */}
        <div className="lg:col-span-8 rounded-2xl border border-slate-200/90 dark:border-white/10 bg-white dark:bg-[#111614] shadow-xs overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-slate-100 dark:border-white/5 flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                {isMentor
                  ? 'Decision Queue — PRs Awaiting Verification'
                  : isAdmin
                  ? 'Attention Watchlist — Risks & Active Submissions'
                  : isTeamLead
                  ? 'Sprint Execution — Squad Deliverables'
                  : 'My Focus Today — Priority Tasks'}
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                {isMentor
                  ? 'Click Review PR to inspect link, leave feedback, and approve or reject.'
                  : isAdmin
                  ? 'Observer overview of overdue items and deliverables moving through squads.'
                  : isTeamLead
                  ? 'Monitor progress, reassign blockers, and keep your team unblocked.'
                  : 'Start pending tasks, address feedback, and submit your PR link.'}
              </p>
            </div>
            <Link
              to={isMentor ? '/reviews' : '/tasks'}
              className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-[#234d39] dark:text-emerald-300 hover:underline"
            >
              View All
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {actionQueue.length === 0 ? (
            <div className="p-10 text-center space-y-2 flex-1 flex flex-col items-center justify-center">
              <CheckCircle2 className="w-8 h-8 text-emerald-500" />
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">All clear for now</p>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm">
                Nothing urgent is waiting on you. Use the quick actions above or check the tracker.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-white/5">
              {actionQueue.map((task) => {
                const due = getTaskDueDate(task);
                const isOverdue = Boolean(due && due < now && task.status !== 'VERIFIED');
                return (
                  <div
                    key={task.id}
                    className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70 dark:hover:bg-white/[0.03] transition-colors"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                          {task.title}
                        </span>
                        <StatusPill status={task.status} />
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {getTaskProjectName(task)} · {getTaskAssigneeName(task)}
                        {due && (
                          <span className={isOverdue ? ' text-rose-600 dark:text-rose-400 font-semibold' : ''}>
                            {' '}· Due {due.toLocaleDateString()}
                          </span>
                        )}
                      </p>
                    </div>

                    <Link
                      to={`/tasks/${task.id}`}
                      className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg bg-[#234d39] dark:bg-emerald-500 px-3 text-xs font-semibold text-white dark:text-[#062118] hover:bg-[#1c3e2e] dark:hover:bg-emerald-400 transition-colors self-start sm:self-auto"
                    >
                      {isMentor && task.status === 'SUBMITTED'
                        ? 'Review PR'
                        : task.status === 'REJECTED'
                        ? 'Resubmit PR'
                        : 'Open'}
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Live Progress Tracker Card */}
        <div className="lg:col-span-4 rounded-2xl border border-slate-200/90 dark:border-white/10 bg-white dark:bg-[#111614] shadow-xs overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-slate-100 dark:border-white/5 flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">Live Goal Tracker</h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">Verified progress %</p>
            </div>
            <Link
              to="/tracker"
              className="text-xs font-semibold text-[#234d39] dark:text-emerald-300 hover:underline"
            >
              Tracker →
            </Link>
          </div>

          <div className="p-5 space-y-4 flex-1">
            {displayedTracker.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400 py-6 text-center">
                No tracked projects yet.
              </p>
            ) : (
              displayedTracker.map((item) => (
                <div key={item.projectId} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-slate-800 dark:text-slate-200 truncate">
                      {item.projectName}
                    </span>
                    <span className="font-mono font-bold text-[#234d39] dark:text-emerald-300 tabular-nums">
                      {item.progressPercent}%
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-white/10 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#234d39] dark:bg-emerald-400 transition-all"
                      style={{ width: `${item.progressPercent}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                    <span className="truncate">{item.team?.name || 'Unassigned'}</span>
                    <span className="tabular-nums shrink-0">
                      {item.completedTasks}/{item.totalTasks} verified
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </section>

      {/* 4. ROLE GOVERNANCE PANELS (Preserved existing Admin / Mentor escalation workflows) */}
      {isAdmin && <AdminChangeRequestsPanel />}
      {isMentor && <TeamChangeRequestsPanel teams={teams.map((t) => ({ id: t.id, name: t.name }))} />}
    </div>
  );
};
