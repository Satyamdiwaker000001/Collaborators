import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  FolderKanban,
  PlusCircle,
  Search,
  Sparkles,
  Target,
  UserPlus,
  Users,
  Users2,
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
    <div className="space-y-5 pb-10">
      {/* Executive Morning Brief Hero */}
      <section className="rounded-2xl border border-slate-200/90 dark:border-white/10 bg-white/85 dark:bg-white/[0.04] backdrop-blur-md p-6 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          <div className="space-y-1.5 max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#dbeafe]/70 dark:bg-blue-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#2563eb] dark:text-blue-400">
              <Sparkles className="w-3 h-3" />
              Executive Brief · Admin
            </span>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900 dark:text-slate-100">
              {getGreeting()}, {displayName}
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
              Across <strong className="text-slate-900 dark:text-slate-100">{projects.length} projects</strong> and{' '}
              <strong className="text-slate-900 dark:text-slate-100">{teams.length} squads</strong>, average delivery is{' '}
              <strong className="text-[#2563eb] dark:text-blue-400">{avgProgress}%</strong>.{' '}
              {overdueCount > 0 ? `${overdueCount} tasks are overdue` : 'No overdue bottlenecks'} and {submittedCount} PRs are in mentor review.
            </p>
          </div>

          <div className="flex flex-wrap gap-2 shrink-0">
            <Link
              to="/projects"
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#2563eb] dark:bg-blue-500 px-4 text-xs font-semibold text-white dark:text-white hover:bg-[#1d4ed8] dark:hover:bg-blue-400 transition-colors"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              New Project
            </Link>
            <Link
              to="/members"
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 px-3.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10 transition-colors"
            >
              <UserPlus className="w-3.5 h-3.5" />
              Invite Member
            </Link>
          </div>
        </div>

        {/* Unified Hairline Executive KPI Strip */}
        <div className="mt-6 grid grid-cols-2 lg:grid-cols-4 rounded-xl border border-slate-200 dark:border-white/10 overflow-hidden divide-y lg:divide-y-0 lg:divide-x divide-slate-200 dark:divide-white/10 bg-slate-50/50 dark:bg-black/20">
          {[
            { label: 'Total Projects', value: projects.length, sub: `${avgProgress}% avg progress` },
            { label: 'Active Squads', value: teams.length, sub: `${users.length} total members` },
            { label: 'Applications', value: recruitmentStats?.totalApplications ?? 0, sub: 'Recruitment intake' },
            { label: 'Overdue Risk', value: overdueCount, sub: `${submittedCount} in mentor review` },
          ].map((k) => (
            <div key={k.label} className="p-4">
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">{k.label}</p>
              <p className="mt-1 text-2xl sm:text-3xl font-black tracking-tight text-slate-900 dark:text-slate-100 tabular-nums">
                {k.value}
              </p>
              <p className="text-[11px] text-[#2563eb] dark:text-blue-400 font-medium mt-0.5">{k.sub}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Strategic 60 / 40 Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <section className="lg:col-span-7 rounded-2xl border border-slate-200/90 dark:border-white/10 bg-white/85 dark:bg-white/[0.04] backdrop-blur-md p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-white/5 pb-3">
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">Portfolio Health</h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">High-level observer status across all projects</p>
            </div>
            <Link to="/tracker" className="text-xs font-semibold text-[#2563eb] dark:text-blue-400 hover:underline">
              Full Tracker →
            </Link>
          </div>

          <div className="space-y-3.5">
            {trackerItems.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400 py-8 text-center">No active projects tracked yet.</p>
            ) : (
              trackerItems.slice(0, 6).map((item) => (
                <div key={item.projectId} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs gap-2">
                    <span className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {item.projectName}{' '}
                      <span className="font-normal text-slate-400">· {item.team?.name || 'Unassigned'}</span>
                    </span>
                    <span className="font-mono font-bold text-[#2563eb] dark:text-blue-400 tabular-nums shrink-0">
                      {item.progressPercent}%
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-white/10 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#2563eb] dark:bg-emerald-400"
                      style={{ width: `${item.progressPercent}%` }}
                    />
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

        <section className="lg:col-span-5 rounded-2xl border border-slate-200/90 dark:border-white/10 bg-white/85 dark:bg-white/[0.04] backdrop-blur-md p-5 shadow-xs space-y-4">
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">Executive Command</h2>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">Jump straight into governance controls</p>
          </div>

          <div className="relative">
            <div className="flex items-center gap-2 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-black/30 px-3 h-10">
              <Search className="w-4 h-4 text-slate-400" />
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
                placeholder="Go to Recruitment, Members, Analytics…"
                className="flex-1 bg-transparent text-xs text-slate-800 dark:text-slate-100 focus:outline-none"
              />
            </div>
            {matched.length > 0 && (
              <div className="absolute left-0 right-0 top-11 z-20 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#181c24] shadow-lg divide-y divide-slate-100 dark:divide-white/5 overflow-hidden">
                {matched.map((c) => (
                  <button
                    key={c.href}
                    type="button"
                    onClick={() => {
                      navigate(c.href);
                      setQuery('');
                    }}
                    className="w-full px-3.5 py-2.5 text-left text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-white/5 flex items-center justify-between cursor-pointer"
                  >
                    {c.label}
                    <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            {[
              { label: 'Recruitment', href: '/recruitment', icon: UserPlus },
              { label: 'Members', href: '/members', icon: Users },
              { label: 'Teams', href: '/teams', icon: Users2 },
              { label: 'Analytics', href: '/analytics', icon: BarChart3 },
              { label: 'Projects', href: '/projects', icon: FolderKanban },
              { label: 'Tracker', href: '/tracker', icon: Target },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  to={item.href}
                  className="flex items-center gap-2.5 rounded-xl border border-slate-200/80 dark:border-white/10 bg-slate-50/70 dark:bg-white/[0.03] px-3 py-2.5 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:border-[#2563eb]/40 dark:hover:border-emerald-400/40 transition-colors"
                >
                  <Icon className="w-4 h-4 text-[#2563eb] dark:text-blue-400 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </Link>
              );
            })}
          </div>
        </section>
      </div>

      {/* Executive Approval Decisions */}
      <AdminChangeRequestsPanel />
    </div>
  );
};
