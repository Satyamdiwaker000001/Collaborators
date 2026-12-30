import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  ClipboardCheck,
  FileBarChart2,
  Sparkles,
  Trophy,
} from 'lucide-react';
import { useAuthStore } from '@/features/auth/authStore';
import { useMyProjects, useProgressTracker } from '@/features/projects/hooks/useProjects';
import { useMyTeams } from '@/features/teams/hooks/useTeams';
import { useTasks } from '@/features/tasks/hooks/useTasks';
import { TeamChangeRequestsPanel } from './TeamChangeRequestsPanel';

function extractList(res: any): any[] {
  const raw = res?.data;
  if (Array.isArray(raw)) return raw;
  if (Array.isArray(raw?.data)) return raw.data;
  return [];
}

export const MentorOversightDashboard: React.FC = () => {
  const { user } = useAuthStore();
  const { data: myTeamsData } = useMyTeams();
  const { data: myProjectsData } = useMyProjects();
  const { data: tasksData } = useTasks({ limit: 200 });
  const { data: trackerData } = useProgressTracker();

  const teams = extractList(myTeamsData);
  const projects = extractList(myProjectsData);
  const allTasks = extractList(tasksData);
  const trackerItems = trackerData?.data ?? [];

  const projectIds = useMemo(() => new Set(projects.map((p) => p.id)), [projects]);
  const tasks = useMemo(() => {
    if (projectIds.size === 0) return allTasks;
    return allTasks.filter((t) => {
      const pid = t?.project_id || t?.projectId;
      return pid ? projectIds.has(pid) : false;
    });
  }, [allTasks, projectIds]);

  const now = new Date();
  const prQueue = useMemo(() => tasks.filter((t) => t.status === 'SUBMITTED'), [tasks]);
  const rejected = useMemo(() => tasks.filter((t) => t.status === 'REJECTED'), [tasks]);
  const verified = useMemo(() => tasks.filter((t) => t.status === 'VERIFIED'), [tasks]);
  const overdue = useMemo(
    () =>
      tasks.filter((t) => {
        if (t.status === 'VERIFIED' || t.status === 'CANCELLED') return false;
        const raw = t?.due_at || t?.dueDate;
        return Boolean(raw && new Date(raw) < now);
      }),
    [tasks],
  );

  const verificationPct = tasks.length > 0 ? Math.round((verified.length / tasks.length) * 100) : 0;
  const squadTracker = trackerItems.filter((i) => projectIds.has(i.projectId));

  return (
    <div className="space-y-5 pb-10">
      {/* Compact Analytical Header */}
      <section className="rounded-2xl border border-slate-200/90 dark:border-white/10 bg-white/85 dark:bg-white/[0.04] backdrop-blur-md p-5 shadow-xs flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="space-y-1">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/20 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800 dark:text-amber-300">
            <Sparkles className="w-3 h-3" />
            Oversight &amp; Verification · Mentor
          </span>
          <h1 className="text-2xl font-black tracking-tight text-slate-900 dark:text-slate-100">
            {user?.displayName || user?.firstName || 'Mentor'} — Review Center
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {prQueue.length} PR submissions waiting for your approval · {overdue.length} overdue tasks across {teams.length} squads.
          </p>
        </div>

        <div className="flex flex-wrap gap-2 shrink-0">
          <Link
            to="/reviews"
            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#2563eb] dark:bg-blue-500 px-4 text-xs font-semibold text-white dark:text-white hover:bg-[#1d4ed8] dark:hover:bg-blue-400 transition-colors"
          >
            <ClipboardCheck className="w-3.5 h-3.5" />
            Open Review Queue ({prQueue.length})
          </Link>
          <Link
            to="/analytics"
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 px-3.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10 transition-colors"
          >
            <BarChart3 className="w-3.5 h-3.5" />
            Analytics
          </Link>
        </div>
      </section>

      {/* Top Split: Decision Cards (67%) + Risk Ratio Gauge (33%) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <section className="lg:col-span-8 rounded-2xl border border-slate-200/90 dark:border-white/10 bg-white/85 dark:bg-white/[0.04] backdrop-blur-md shadow-xs overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 dark:border-white/5 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">PR Approval Cards</h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">Inspect PR links and verify or request rework</p>
            </div>
            <span className="rounded-full bg-amber-50 dark:bg-amber-500/10 px-2.5 py-0.5 text-xs font-bold text-amber-700 dark:text-amber-300 tabular-nums">
              {prQueue.length} Pending
            </span>
          </div>

          {prQueue.length === 0 ? (
            <div className="p-10 text-center space-y-2">
              <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto" />
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">All PRs verified</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">No submissions are currently waiting on you.</p>
            </div>
          ) : (
            <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-3">
              {prQueue.slice(0, 6).map((task) => {
                const assignee =
                  task?.task_assignments?.[0]?.users_task_assignments_developer_user_idTousers?.full_name ||
                  'Contributor';
                return (
                  <div
                    key={task.id}
                    className="rounded-xl border border-slate-200/90 dark:border-white/10 bg-slate-50/60 dark:bg-white/[0.03] p-4 flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <p className="text-[11px] font-semibold text-[#2563eb] dark:text-blue-400">
                        {task?.projects?.name || 'Project'}
                      </p>
                      <h3 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100 line-clamp-2">
                        {task.title}
                      </h3>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">Submitted by {assignee}</p>
                    </div>
                    <Link
                      to={`/tasks/${task.id}`}
                      className="inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-lg bg-[#2563eb] dark:bg-blue-500 text-xs font-semibold text-white dark:text-white hover:bg-[#1d4ed8] dark:hover:bg-blue-400 transition-colors"
                    >
                      Review PR
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Risk & Verification Health Card */}
        <section className="lg:col-span-4 rounded-2xl border border-slate-200/90 dark:border-white/10 bg-white/85 dark:bg-white/[0.04] backdrop-blur-md p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">Quality Ratio</h2>
            <AlertTriangle className={`w-4 h-4 ${overdue.length > 0 ? 'text-rose-500' : 'text-emerald-500'}`} />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-baseline justify-between">
              <span className="text-xs text-slate-500 dark:text-slate-400">Verification Rate</span>
              <span className="text-2xl font-black text-slate-900 dark:text-slate-100 tabular-nums">
                {verificationPct}%
              </span>
            </div>
            <div className="h-2.5 w-full rounded-full bg-slate-100 dark:bg-white/10 overflow-hidden">
              <div
                className="h-full rounded-full bg-[#2563eb] dark:bg-emerald-400"
                style={{ width: `${verificationPct}%` }}
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 text-center pt-1">
            {[
              { label: 'Verified', value: verified.length, cls: 'text-emerald-600 dark:text-blue-400' },
              { label: 'Rework', value: rejected.length, cls: 'text-rose-600 dark:text-rose-400' },
              { label: 'Overdue', value: overdue.length, cls: 'text-amber-600 dark:text-amber-400' },
            ].map((s) => (
              <div key={s.label} className="rounded-xl border border-slate-200/80 dark:border-white/10 p-2.5">
                <p className={`text-lg font-black tabular-nums ${s.cls}`}>{s.value}</p>
                <p className="text-[10px] font-medium text-slate-500 dark:text-slate-400">{s.label}</p>
              </div>
            ))}
          </div>

          <div className="pt-2 border-t border-slate-100 dark:border-white/5 space-y-2">
            <Link to="/reports" className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-200 hover:text-[#2563eb] dark:hover:text-blue-300">
              <span className="inline-flex items-center gap-2"><FileBarChart2 className="w-3.5 h-3.5" /> Team Lead Reports</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
            <Link to="/leaderboard" className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-200 hover:text-[#2563eb] dark:hover:text-blue-300">
              <span className="inline-flex items-center gap-2"><Trophy className="w-3.5 h-3.5" /> Leaderboard</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </section>
      </div>

      {/* Squad Progress Comparison */}
      <section className="rounded-2xl border border-slate-200/90 dark:border-white/10 bg-white/85 dark:bg-white/[0.04] backdrop-blur-md p-5 shadow-xs space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">Assigned Squad Progress</h2>
          <Link to="/teams" className="text-xs font-semibold text-[#2563eb] dark:text-blue-400 hover:underline">
            Manage Leaders →
          </Link>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {squadTracker.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 py-4">No projects assigned to your squads yet.</p>
          ) : (
            squadTracker.map((s) => (
              <Link
                key={s.projectId}
                to={`/projects/${s.projectId}`}
                className="rounded-xl border border-slate-200/80 dark:border-white/10 p-4 space-y-2 hover:border-[#2563eb]/40 dark:hover:border-emerald-400/40 transition-colors"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-900 dark:text-slate-100 truncate">{s.projectName}</span>
                  <span className="font-mono font-bold text-[#2563eb] dark:text-blue-400">{s.progressPercent}%</span>
                </div>
                <div className="h-2 rounded-full bg-slate-100 dark:bg-white/10 overflow-hidden">
                  <div className="h-full rounded-full bg-[#2563eb] dark:bg-emerald-400" style={{ width: `${s.progressPercent}%` }} />
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {s.team?.name || 'Squad'} · {s.completedTasks}/{s.totalTasks} verified
                </p>
              </Link>
            ))
          )}
        </div>
      </section>

      <TeamChangeRequestsPanel teams={teams.map((t) => ({ id: t.id, name: t.name }))} />
    </div>
  );
};
