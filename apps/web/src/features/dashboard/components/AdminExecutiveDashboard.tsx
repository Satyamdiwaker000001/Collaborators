import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowUpRight,
  Search,
  Users2,
  FolderKanban,
} from 'lucide-react';
import { useAuthStore } from '@/features/auth/authStore';
import { useProjects, useProgressTracker } from '@/features/projects/hooks/useProjects';
import { useTeams } from '@/features/teams/hooks/useTeams';
import { useTasks } from '@/features/tasks/hooks/useTasks';
import { useUsers } from '@/features/users/hooks/useUsers';
import { useRecruitmentStats } from '@/features/recruitment/hooks/useRecruitment';
import { AdminChangeRequestsPanel } from './AdminChangeRequestsPanel';

function extractList(res: any): any[] {
  const raw = res?.data;
  if (Array.isArray(raw)) return raw;
  if (Array.isArray(raw?.data)) return raw.data;
  return [];
}

function getGreeting(): string {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

function formatToday(): string {
  return new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
}

function TickBar() {
  return (
    <div className="flex items-end gap-[3px] h-5 opacity-75" aria-hidden="true">
      {Array.from({ length: 24 }).map((_, i) => (
        <span
          key={i}
          className="w-[2px] rounded-full bg-white/80"
          style={{ height: `${i % 4 === 0 ? 100 : 48 + ((i * 13) % 35)}%` }}
        />
      ))}
    </div>
  );
}

export const AdminExecutiveDashboard: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const [query, setQuery] = useState('');

  const { data: projectsData } = useProjects({ limit: 100 });
  const { data: teamsData } = useTeams({ limit: 100 });
  const { data: tasksData } = useTasks({ limit: 200 });
  const { data: trackerData } = useProgressTracker();
  const { data: usersData } = useUsers({ limit: 100 });
  const { data: recruitmentStats } = useRecruitmentStats();

  const projects = extractList(projectsData);
  const teams = extractList(teamsData);
  const tasks = extractList(tasksData);
  const users = extractList(usersData);
  const trackerItems = trackerData?.data ?? [];

  const now = new Date();
  const submittedCount = useMemo(() => tasks.filter((t) => t.status === 'SUBMITTED').length, [tasks]);
  const overdueCount = useMemo(
    () =>
      tasks.filter((t) => {
        if (t.status === 'VERIFIED' || t.status === 'CANCELLED') return false;
        const raw = t?.due_at || t?.dueDate;
        return Boolean(raw && new Date(raw) < now);
      }).length,
    [tasks],
  );
  const avgProgress = useMemo(() => {
    if (trackerItems.length === 0) return 0;
    return Math.round(trackerItems.reduce((s, i) => s + i.progressPercent, 0) / trackerItems.length);
  }, [trackerItems]);

  const commands = [
    { label: 'Recruitment Drives', href: '/recruitment' },
    { label: 'Members Directory', href: '/members' },
    { label: 'Projects & Assignments', href: '/projects' },
    { label: 'Teams & Squads', href: '/teams' },
    { label: 'Progress Tracker', href: '/tracker' },
    { label: 'Analytics Diagnostics', href: '/analytics' },
    { label: 'Team Reports', href: '/reports' },
  ];
  const matched = query.trim()
    ? commands.filter((c) => c.label.toLowerCase().includes(query.trim().toLowerCase()))
    : [];

  const displayName = user?.displayName || user?.firstName || 'Admin';

  return (
    <div className="space-y-4 pb-10">
      {/* Atrium Top Greeting + Pill Search Row */}
      <header className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3 px-1">
        <div>
        <div className="flex items-center gap-2">
          <p className="text-xs font-medium text-[#6b6b66] dark:text-zinc-400">{formatToday()}</p>
          <span className="text-[#8c8c85] text-xs">·</span>
          <p className="text-xs text-[#8c8c85] dark:text-zinc-500">Admin Observer</p>
        </div>
          <h1 className="text-3xl sm:text-[34px] font-normal tracking-[-0.03em] text-[#111111] dark:text-white leading-tight mt-0.5">
            {getGreeting()}, {displayName}
          </h1>
        </div>

        <div className="relative w-full sm:w-72">
          <div className="flex items-center gap-2 rounded-full bg-white dark:bg-[#161619] border border-black/[0.06] dark:border-white/10 px-4 h-10 shadow-xs">
            <Search className="w-3.5 h-3.5 text-[#6b6b66] dark:text-zinc-400 shrink-0" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && matched[0]) {
                  navigate(matched[0].href);
                  setQuery('');
                }
              }}
              placeholder="Jump to anything…"
              className="flex-1 bg-transparent text-xs text-[#111111] dark:text-white placeholder:text-[#9a9a94] focus:outline-none"
            />
            <span className="hidden sm:inline-flex text-[10px] font-mono text-[#6b6b66] dark:text-zinc-400">⌘K</span>
          </div>
          {matched.length > 0 && (
            <div className="absolute left-0 right-0 top-12 z-20 rounded-2xl border border-black/[0.06] dark:border-white/10 bg-white dark:bg-[#161619] shadow-lg divide-y divide-black/[0.04] dark:divide-white/5 overflow-hidden">
              {matched.map((c) => (
                <button
                  key={c.href}
                  type="button"
                  onClick={() => {
                    navigate(c.href);
                    setQuery('');
                  }}
                  className="w-full px-4 py-2.5 text-left text-xs font-medium text-[#111111] dark:text-white hover:bg-[#f2f2f0] dark:hover:bg-white/5 flex items-center justify-between cursor-pointer"
                >
                  {c.label}
                  <ArrowUpRight className="w-3.5 h-3.5 text-[#6b6b66]" />
                </button>
              ))}
            </div>
          )}
        </div>
      </header>

      {/* Row 1: Compact Non-Duplicate KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Link
          to="/tracker"
          className="atrium-grad-green rounded-3xl p-5 text-white flex flex-col justify-between min-h-[176px] shadow-xs hover:scale-[1.01] transition-transform"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#111111]/85">Overall Progress</span>
            <span className="h-7 w-7 rounded-full bg-white/90 dark:bg-[#111111] text-[#111111] dark:text-white inline-flex items-center justify-center">
              <ArrowUpRight className="w-3.5 h-3.5 text-[#111111] dark:text-white" />
            </span>
          </div>
          <div className="space-y-1.5">
            <p className="atrium-dot-num text-5xl font-bold leading-none text-[#111111]">{avgProgress}%</p>
            <p className="text-[11px] font-medium text-[#111111]/75">
              {submittedCount} PRs in mentor review
            </p>
          </div>
          <TickBar />
        </Link>

        <Link
          to="/tasks"
          className="atrium-grad-orange rounded-3xl p-5 text-white flex flex-col justify-between min-h-[176px] shadow-xs hover:scale-[1.01] transition-transform"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#111111]/85">Overdue Risk</span>
            <span className="h-7 w-7 rounded-full bg-white/90 dark:bg-[#111111] text-[#111111] dark:text-white inline-flex items-center justify-center">
              <ArrowUpRight className="w-3.5 h-3.5 text-[#111111] dark:text-white" />
            </span>
          </div>
          <div className="space-y-1.5">
            <p className="atrium-dot-num text-5xl font-bold leading-none text-[#111111]">{overdueCount}</p>
            <p className="text-[11px] font-medium text-[#111111]/75">
              {overdueCount > 0 ? 'Tasks past due date' : 'All tasks on schedule'}
            </p>
          </div>
          <TickBar />
        </Link>

        <Link
          to="/members"
          className="rounded-3xl bg-white dark:bg-[#161619] border border-black/[0.05] dark:border-white/10 p-5 flex flex-col justify-between min-h-[176px] shadow-xs hover:border-black/[0.14] dark:hover:border-white/20 transition-colors"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#6b6b66] dark:text-zinc-400">Members</span>
            <span className="h-7 w-7 rounded-full bg-[#f2f2f0] dark:bg-white/10 text-[#111111] dark:text-white inline-flex items-center justify-center">
              <Users2 className="w-3.5 h-3.5" />
            </span>
          </div>
          <div>
            <p className="text-4xl font-normal tracking-[-0.03em] text-[#111111] dark:text-white tabular-nums">
              {users.length}
            </p>
            <p className="text-[11px] text-[#6b6b66] dark:text-zinc-400 mt-1">
              {recruitmentStats?.totalApplications ?? 0} recruitment applications
            </p>
          </div>
        </Link>

        <Link
          to="/projects"
          className="rounded-3xl bg-white dark:bg-[#161619] border border-black/[0.05] dark:border-white/10 p-5 flex flex-col justify-between min-h-[176px] shadow-xs hover:border-black/[0.14] dark:hover:border-white/20 transition-colors"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#6b6b66] dark:text-zinc-400">Projects &amp; Squads</span>
            <span className="h-7 w-7 rounded-full bg-[#f2f2f0] dark:bg-white/10 text-[#111111] dark:text-white inline-flex items-center justify-center">
              <FolderKanban className="w-3.5 h-3.5" />
            </span>
          </div>
          <div>
            <p className="text-4xl font-normal tracking-[-0.03em] text-[#111111] dark:text-white tabular-nums">
              {projects.length}
            </p>
            <p className="text-[11px] text-[#6b6b66] dark:text-zinc-400 mt-1">
              {teams.length} active squads
            </p>
          </div>
        </Link>
      </div>

      {/* Row 2: Active Squads & Projects */}
      <section className="rounded-3xl bg-white dark:bg-[#161619] border border-black/[0.05] dark:border-white/10 p-5 sm:p-6 shadow-xs flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-[#111111] dark:text-white">Active Squads &amp; Projects</h2>
            <p className="text-[11px] text-[#6b6b66] dark:text-zinc-400">Live progress across teams</p>
          </div>
          <Link
            to="/teams"
            className="rounded-full border border-black/[0.08] dark:border-white/10 px-3 py-1 text-[11px] font-medium text-[#111111] dark:text-white hover:bg-[#f2f2f0] dark:hover:bg-white/5"
          >
            View all
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {trackerItems.length === 0 ? (
            <p className="text-xs text-[#6b6b66] dark:text-zinc-400 sm:col-span-2 lg:col-span-3 py-6 text-center">
              No tracked projects yet.
            </p>
          ) : (
            trackerItems.slice(0, 6).map((item, idx) => (
              <Link
                key={item.projectId}
                to={`/projects/${item.projectId}`}
                className="rounded-2xl bg-[#f7f7f5] dark:bg-white/[0.04] p-4 space-y-2.5 hover:bg-[#efefec] dark:hover:bg-white/[0.07] transition-colors"
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`h-6 w-6 rounded-full shrink-0 ${
                      idx % 3 === 0 ? 'atrium-grad-green' : idx % 3 === 1 ? 'atrium-grad-violet' : 'atrium-grad-orange'
                    }`}
                  />
                  <span className="rounded-full bg-[#ecfccb] dark:bg-lime-500/15 px-2 py-0.5 text-[10px] font-bold text-[#3f6212] dark:text-lime-300 tabular-nums">
                    {item.progressPercent}%
                  </span>
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#111111] dark:text-white truncate">{item.projectName}</p>
                  <p className="text-[11px] text-[#6b6b66] dark:text-zinc-400 truncate">
                    {item.team?.name || 'Unassigned'}
                  </p>
                </div>
              </Link>
            ))
          )}
        </div>
      </section>

      {/* Row 3: Pending Team Change Approvals */}
      <AdminChangeRequestsPanel />
    </div>
  );
};
