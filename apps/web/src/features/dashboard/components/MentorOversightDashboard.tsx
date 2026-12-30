import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, CheckCircle2, ClipboardCheck, FileBarChart2, Trophy } from 'lucide-react';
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

function TickBar() {
  return (
    <div className="flex items-end gap-[3px] h-5 opacity-75" aria-hidden="true">
      {Array.from({ length: 24 }).map((_, i) => (
        <span
          key={i}
          className="w-[2px] rounded-full bg-white/80"
          style={{ height: `${i % 4 === 0 ? 100 : 48 + ((i * 11) % 35)}%` }}
        />
      ))}
    </div>
  );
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
    <div className="space-y-4 pb-10">
      <header className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3 px-1">
        <div>
          <p className="text-xs text-[#6b6b66] dark:text-zinc-400">
            {new Date().toLocaleDateString('en-US', { weekday: 'long', day: 'numeric', month: 'long' })} · Mentor Oversight
          </p>
          <h1 className="text-3xl sm:text-[34px] font-normal tracking-[-0.03em] text-[#111111] dark:text-white leading-tight mt-0.5">
            {user?.displayName || user?.firstName || 'Mentor'}’s Review Desk
          </h1>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            to="/reviews"
            className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#111111] dark:bg-white px-4 text-xs font-semibold text-white dark:text-[#111111] hover:opacity-90 transition-opacity"
          >
            <ClipboardCheck className="w-3.5 h-3.5" />
            Review Queue ({prQueue.length})
          </Link>
          <Link
            to="/reports"
            className="inline-flex h-10 items-center gap-1.5 rounded-full bg-white dark:bg-[#161619] border border-black/[0.08] dark:border-white/10 px-4 text-xs font-semibold text-[#111111] dark:text-white hover:bg-[#f2f2f0] dark:hover:bg-white/5 transition-colors"
          >
            <FileBarChart2 className="w-3.5 h-3.5" />
            Reports
          </Link>
        </div>
      </header>

      {/* Top Row: Two Atrium Gradient Tiles + Needs Your Approval Queue */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-5 grid grid-cols-2 gap-4">
          <div className="atrium-grad-green rounded-3xl p-5 text-white flex flex-col justify-between min-h-[205px] shadow-xs">
            <span className="text-xs font-semibold">Verified Rate</span>
            <div className="text-center space-y-2 py-2">
              <p className="atrium-dot-num text-5xl sm:text-6xl font-bold leading-none">{verificationPct}</p>
              <span className="inline-flex rounded-full bg-white px-2.5 py-0.5 text-[10px] font-bold text-[#15803d]">
                % Done
              </span>
            </div>
            <TickBar />
          </div>

          <div className="atrium-grad-orange rounded-3xl p-5 text-white flex flex-col justify-between min-h-[205px] shadow-xs">
            <span className="text-xs font-semibold">Pending PRs</span>
            <div className="text-center space-y-2 py-2">
              <p className="atrium-dot-num text-5xl sm:text-6xl font-bold leading-none">{prQueue.length}</p>
              <span className="inline-flex rounded-full bg-white px-2.5 py-0.5 text-[10px] font-bold text-[#c2410c]">
                {overdue.length} overdue
              </span>
            </div>
            <TickBar />
          </div>
        </div>

        <section className="lg:col-span-7 rounded-3xl bg-white dark:bg-[#161619] border border-black/[0.05] dark:border-white/10 p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-semibold text-[#111111] dark:text-white">Needs your approval</h2>
              <span className="h-5 min-w-[20px] rounded-full bg-[#ede9fe] dark:bg-violet-500/20 px-1.5 text-[10px] font-bold text-[#6d28d9] dark:text-violet-300 inline-flex items-center justify-center">
                {prQueue.length}
              </span>
            </div>
            <Link to="/reviews" className="text-[11px] font-medium text-[#6b6b66] dark:text-zinc-400 hover:text-[#111111] dark:hover:text-white">
              View all
            </Link>
          </div>

          {prQueue.length === 0 ? (
            <div className="rounded-2xl bg-[#f7f7f5] dark:bg-white/[0.04] p-8 text-center space-y-1.5">
              <CheckCircle2 className="w-6 h-6 text-[#49b65b] mx-auto" />
              <p className="text-xs font-semibold text-[#111111] dark:text-white">All PR submissions reviewed</p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {prQueue.slice(0, 3).map((task) => {
                const assignee =
                  task?.task_assignments?.[0]?.users_task_assignments_developer_user_idTousers?.full_name ||
                  'Contributor';
                return (
                  <div
                    key={task.id}
                    className="rounded-2xl bg-[#f7f7f5] dark:bg-white/[0.04] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="h-8 w-8 rounded-full atrium-grad-violet shrink-0" />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[#111111] dark:text-white truncate">{task.title}</p>
                        <p className="text-[11px] text-[#6b6b66] dark:text-zinc-400 truncate">
                          {task?.projects?.name || 'Project'} · {assignee}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Link
                        to={`/tasks/${task.id}`}
                        className="h-8 rounded-full bg-[#111111] dark:bg-white px-4 text-[11px] font-semibold text-white dark:text-[#111111] inline-flex items-center justify-center hover:opacity-90"
                      >
                        Review PR
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Squad Progress Mini Cards */}
      <section className="rounded-3xl bg-white dark:bg-[#161619] border border-black/[0.05] dark:border-white/10 p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-[#111111] dark:text-white">Assigned Squads</h2>
          <div className="flex items-center gap-2">
            <Link to="/leaderboard" className="inline-flex items-center gap-1 rounded-full border border-black/[0.08] dark:border-white/10 px-3 py-1 text-[11px] font-medium text-[#111111] dark:text-white">
              <Trophy className="w-3 h-3" /> Leaderboard
            </Link>
            <Link to="/teams" className="inline-flex items-center gap-1 rounded-full border border-black/[0.08] dark:border-white/10 px-3 py-1 text-[11px] font-medium text-[#111111] dark:text-white">
              Manage Leaders
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {squadTracker.length === 0 ? (
            <p className="text-xs text-[#6b6b66] dark:text-zinc-400">No projects assigned yet.</p>
          ) : (
            squadTracker.map((s, idx) => (
              <Link
                key={s.projectId}
                to={`/projects/${s.projectId}`}
                className="rounded-2xl bg-[#f7f7f5] dark:bg-white/[0.04] p-4 flex items-center justify-between gap-3 hover:bg-[#efefec] dark:hover:bg-white/[0.07] transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`h-8 w-8 rounded-full shrink-0 ${
                      idx % 3 === 0 ? 'atrium-grad-green' : idx % 3 === 1 ? 'atrium-grad-violet' : 'atrium-grad-orange'
                    }`}
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#111111] dark:text-white truncate">{s.projectName}</p>
                    <p className="text-[11px] text-[#6b6b66] dark:text-zinc-400 truncate">
                      {s.team?.name || 'Squad'} · {s.completedTasks}/{s.totalTasks} verified
                    </p>
                  </div>
                </div>
                <ArrowUpRight className="w-4 h-4 text-[#6b6b66] shrink-0" />
              </Link>
            ))
          )}
        </div>
      </section>

      <TeamChangeRequestsPanel teams={teams.map((t) => ({ id: t.id, name: t.name }))} />
    </div>
  );
};
