import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useProgressTracker } from './hooks/useProjects';
import { useAuthStore } from '@/features/auth/authStore';
import { Roles } from '@/types';
import { Skeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import {
  ArrowRight,
  BarChart3,
  Calendar,
  CheckCircle2,
  Clock,
  Target,
  Trophy,
} from 'lucide-react';

const STATUS_FILTERS = ['ALL', 'ACTIVE', 'PLANNING', 'ON_HOLD', 'COMPLETED'] as const;

export function ProgressTrackerPage() {
  const user = useAuthStore((s) => s.user);
  const canViewAnalytics = user?.role === Roles.ADMIN || user?.role === Roles.MENTOR;

  const { data, isLoading } = useProgressTracker();
  const [statusFilter, setStatusFilter] = useState<(typeof STATUS_FILTERS)[number]>('ALL');
  const [sortBy, setSortBy] = useState<'progress_desc' | 'progress_asc'>('progress_desc');

  const items = data?.data ?? [];

  const summary = useMemo(() => {
    const totalProjects = items.length;
    const totalTasks = items.reduce((acc, i) => acc + i.totalTasks, 0);
    const completedTasks = items.reduce((acc, i) => acc + i.completedTasks, 0);
    const remainingTasks = items.reduce((acc, i) => acc + i.remainingTasks, 0);
    const avgProgress =
      totalProjects > 0
        ? Math.round(items.reduce((acc, i) => acc + i.progressPercent, 0) / totalProjects)
        : 0;
    return { totalProjects, totalTasks, completedTasks, remainingTasks, avgProgress };
  }, [items]);

  const filteredItems = useMemo(() => {
    const list =
      statusFilter === 'ALL' ? items : items.filter((i) => i.status === statusFilter);
    return [...list].sort((a, b) =>
      sortBy === 'progress_desc'
        ? b.progressPercent - a.progressPercent
        : a.progressPercent - b.progressPercent,
    );
  }, [items, statusFilter, sortBy]);

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Atrium Header */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-3xl font-normal tracking-[-0.03em] text-[#111111] dark:text-stone-100 leading-tight">
              Progress Tracker
            </h1>
            <span className="inline-flex items-center rounded-full bg-white dark:bg-[#161619] border border-black/[0.06] dark:border-white/10 px-3 py-1 text-xs font-medium text-[#6b6b66] dark:text-zinc-300">
              {summary.totalProjects} tracked
            </span>
          </div>
          <p className="text-sm text-[#6b6b66] dark:text-zinc-400 mt-1">
            {user?.role === Roles.ADMIN
              ? 'Observer view of verified completion across all squads. Mentors verify task progress.'
              : 'Live goal completion across active teams. Private tasks and files stay isolated.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {canViewAnalytics && (
            <Link
              to="/analytics"
              className="inline-flex h-10 items-center gap-2 rounded-full border border-black/[0.1] dark:border-white/15 bg-white dark:bg-[#161619] px-4 text-xs font-medium text-[#111111] dark:text-stone-100 hover:bg-[#f7f7f5] dark:hover:bg-white/5 transition-colors"
            >
              <BarChart3 className="w-4 h-4" />
              Analytics
            </Link>
          )}
          <Link
            to="/leaderboard"
            className="inline-flex h-10 items-center gap-2 rounded-full bg-[#111111] dark:bg-white px-5 text-xs font-medium text-white dark:text-[#111111] hover:bg-[#27272a] dark:hover:bg-stone-200 transition-colors"
          >
            <Trophy className="w-4 h-4" />
            Leaderboard
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* Atrium Hero KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="atrium-grad-green rounded-3xl p-5 text-[#111111] flex flex-col justify-between min-h-[128px]">
          <span className="text-xs font-medium text-[#111111]/75">Avg Completion</span>
          <div>
            <p className="atrium-dot-num text-4xl font-bold tracking-tight mt-2">
              {summary.avgProgress}%
            </p>
            <p className="text-[11px] text-[#111111]/65 mt-0.5">Across {summary.totalProjects} projects</p>
          </div>
        </div>

        <div className="rounded-3xl border border-black/[0.05] dark:border-white/10 bg-white dark:bg-[#161619] p-5 flex flex-col justify-between min-h-[128px]">
          <span className="text-xs font-medium text-[#6b6b66] dark:text-zinc-400">Tracked Projects</span>
          <div>
            <p className="text-3xl font-normal tracking-[-0.03em] text-[#111111] dark:text-stone-100 mt-2 tabular-nums">
              {summary.totalProjects}
            </p>
            <p className="text-[11px] text-[#6b6b66] dark:text-zinc-400 mt-0.5">Active goal boards</p>
          </div>
        </div>

        <div className="rounded-3xl border border-black/[0.05] dark:border-white/10 bg-white dark:bg-[#161619] p-5 flex flex-col justify-between min-h-[128px]">
          <span className="text-xs font-medium text-[#6b6b66] dark:text-zinc-400">Verified Tasks</span>
          <div>
            <p className="text-3xl font-normal tracking-[-0.03em] text-[#111111] dark:text-stone-100 mt-2 tabular-nums">
              {summary.completedTasks}
            </p>
            <p className="text-[11px] text-[#3f6212] dark:text-lime-300 mt-0.5">Mentor-approved</p>
          </div>
        </div>

        <div className="atrium-grad-orange rounded-3xl p-5 text-white flex flex-col justify-between min-h-[128px]">
          <span className="text-xs font-medium text-white/85">Remaining</span>
          <div>
            <p className="atrium-dot-num text-4xl font-bold tracking-tight mt-2">
              {summary.remainingTasks}
            </p>
            <p className="text-[11px] text-white/75 mt-0.5">Open deliverables</p>
          </div>
        </div>
      </div>

      {/* Pill Filter & Sort Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-3xl border border-black/[0.05] dark:border-white/10 bg-white dark:bg-[#161619] p-3">
        <div className="flex flex-wrap gap-1.5">
          {STATUS_FILTERS.map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`h-8 rounded-full px-4 text-xs font-medium transition-colors cursor-pointer ${
                statusFilter === st
                  ? 'bg-[#111111] text-white dark:bg-white dark:text-[#111111]'
                  : 'bg-[#f2f2f0] dark:bg-white/[0.06] text-[#6b6b66] dark:text-zinc-300 hover:text-[#111111] dark:hover:text-white'
              }`}
            >
              {st.replace('_', ' ')}
            </button>
          ))}
        </div>

        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as 'progress_desc' | 'progress_asc')}
          aria-label="Sort tracked projects"
          className="h-9 rounded-full border border-black/[0.08] dark:border-white/10 bg-[#f7f7f5] dark:bg-black/30 px-4 text-xs font-medium text-[#111111] dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-[#111111]/15 dark:focus:ring-white/20"
        >
          <option value="progress_desc">Closest to Goal</option>
          <option value="progress_asc">Needs Attention First</option>
        </select>
      </div>

      {/* Goal Progress Cards */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((n) => (
            <Skeleton key={n} className="h-48 w-full rounded-3xl" />
          ))}
        </div>
      ) : filteredItems.length === 0 ? (
        <EmptyState
          icon={<Target className="h-5 w-5" />}
          title="No matching projects on the tracker"
          description="Adjust your status filter or create a project to begin tracking goal progress."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredItems.map((item) => {
            const isBehind = item.progressPercent < 35 && item.totalTasks > 0;
            const isDone = item.progressPercent === 100 && item.totalTasks > 0;

            return (
              <article
                key={item.projectId}
                className="rounded-3xl border border-black/[0.05] dark:border-white/10 bg-white dark:bg-[#161619] p-6 flex flex-col justify-between gap-5 hover:border-black/[0.14] dark:hover:border-white/20 transition-all"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[11px] font-medium text-[#6b6b66] dark:text-zinc-400 truncate">
                      {item.team?.name || 'Unassigned Team'}
                      {item.currentPhase ? ` · ${item.currentPhase}` : ''}
                    </p>
                    <h2 className="mt-1 text-base font-medium tracking-[-0.02em] text-[#111111] dark:text-stone-100 truncate">
                      {item.projectName}
                    </h2>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-medium ${
                      isDone
                        ? 'bg-[#ecfccb] text-[#3f6212] dark:bg-lime-400/15 dark:text-lime-300'
                        : isBehind
                        ? 'bg-[#fef3c7] text-[#b45309] dark:bg-amber-400/15 dark:text-amber-300'
                        : 'bg-[#dbeafe] text-[#1d4ed8] dark:bg-blue-400/15 dark:text-blue-300'
                    }`}
                  >
                    {isDone ? 'Goal reached' : isBehind ? 'Needs focus' : item.status.replace('_', ' ')}
                  </span>
                </div>

                <div className="space-y-2">
                  <div className="flex items-baseline justify-between">
                    <span className="text-xs text-[#6b6b66] dark:text-zinc-400">Goal completion</span>
                    <span className="atrium-dot-num text-lg font-bold text-[#111111] dark:text-stone-100 tabular-nums">
                      {item.progressPercent}%
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-[#f2f2f0] dark:bg-white/10 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${
                        isDone
                          ? 'bg-[#49b65b]'
                          : isBehind
                          ? 'bg-[#f15a1c]'
                          : 'bg-[#111111] dark:bg-white'
                      }`}
                      style={{ width: `${item.progressPercent}%` }}
                    />
                  </div>
                </div>

                <div className="pt-4 border-t border-black/[0.06] dark:border-white/10 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#6b6b66] dark:text-zinc-400">
                  <span className="inline-flex items-center gap-1.5 tabular-nums">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#49b65b]" />
                    {item.completedTasks}/{item.totalTasks} verified
                  </span>
                  <span className="inline-flex items-center gap-1.5 tabular-nums">
                    <Clock className="w-3.5 h-3.5" />
                    {item.remainingTasks} left
                  </span>
                  {item.targetEndDate && (
                    <span className="inline-flex items-center gap-1.5 tabular-nums">
                      <Calendar className="w-3.5 h-3.5" />
                      {new Date(item.targetEndDate).toLocaleDateString()}
                    </span>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default ProgressTrackerPage;
