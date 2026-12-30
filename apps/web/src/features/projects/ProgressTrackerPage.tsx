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
    <div className="space-y-5 max-w-7xl mx-auto pb-12">
      {/* Header matching MemberHeader / TeamHeader */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-2 border-b border-[#e8e8e4]/50">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <div className="p-1.5 rounded-lg bg-[#e8e8e4] text-[#111111]">
              <Target className="w-5 h-5" />
            </div>
            <h1 className="text-2xl font-black tracking-tight text-slate-900">
              Progress Tracker
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#e8e8e4] text-[#111111]">
              {summary.totalProjects} Tracked
            </span>
          </div>
          <p className="text-xs text-slate-500 font-medium mt-1">
            {user?.role === Roles.ADMIN
              ? 'Observer view of goal completion across all active teams. Mentors verify task progress.'
              : 'Live goal completion across all active teams. Private tasks and files remain isolated.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {canViewAnalytics && (
            <Link
              to="/analytics"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 shadow-2xs transition-colors"
            >
              <BarChart3 className="w-4 h-4 text-[#111111]" />
              Analytics
            </Link>
          )}
          <Link
            to="/leaderboard"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#111111] px-4 text-xs font-semibold text-white hover:bg-[#27272a] shadow-sm transition-colors"
          >
            <Trophy className="w-4 h-4" />
            View Leaderboard
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* Overview KPI Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Tracked Projects', value: summary.totalProjects, sub: 'Active goal boards', color: 'text-slate-900' },
          { label: 'Avg Goal Completion', value: `${summary.avgProgress}%`, sub: 'Overall team progress', color: 'text-[#111111]' },
          { label: 'Verified Deliverables', value: summary.completedTasks, sub: 'Mentor-approved tasks', color: 'text-emerald-700' },
          { label: 'Remaining Work', value: summary.remainingTasks, sub: 'Open deliverables', color: 'text-amber-700' },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-xs"
          >
            <p className="text-xs font-medium text-slate-500">{kpi.label}</p>
            <p className={`mt-1 text-2xl font-black tracking-tight tabular-nums ${kpi.color}`}>
              {kpi.value}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-400">{kpi.sub}</p>
          </div>
        ))}
      </div>

      {/* Filter & Sort Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-xl border border-slate-200/90 bg-white p-3 shadow-xs">
        <div className="flex flex-wrap gap-1.5">
          {STATUS_FILTERS.map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`h-8 rounded-lg px-3 text-xs font-semibold transition-colors cursor-pointer ${
                statusFilter === st
                  ? 'bg-[#111111] text-white'
                  : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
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
          className="h-8 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 focus:border-[#111111] focus:outline-none"
        >
          <option value="progress_desc">Closest to Goal</option>
          <option value="progress_asc">Needs Attention First</option>
        </select>
      </div>

      {/* Goal Progress Cards */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((n) => (
            <Skeleton key={n} className="h-44 w-full rounded-xl" />
          ))}
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="rounded-xl border border-slate-200/90 bg-white p-10 shadow-xs">
          <EmptyState
            icon={<Target className="h-10 w-10 text-slate-300" />}
            title="No matching projects on the tracker"
            description="Adjust your status filter or create a project to begin tracking goal progress."
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredItems.map((item) => {
            const isBehind = item.progressPercent < 35 && item.totalTasks > 0;
            const isDone = item.progressPercent === 100 && item.totalTasks > 0;

            return (
              <article
                key={item.projectId}
                className="rounded-xl border border-slate-200/90 bg-white p-5 shadow-xs flex flex-col justify-between gap-4 hover:border-[#111111]/40 hover:shadow-sm transition-all"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold text-[#111111] truncate">
                      {item.team?.name || 'Unassigned Team'}
                      {item.currentPhase ? ` · ${item.currentPhase}` : ''}
                    </p>
                    <h2 className="mt-0.5 text-base font-bold text-slate-900 truncate">
                      {item.projectName}
                    </h2>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                      isDone
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : isBehind
                        ? 'bg-amber-50 text-amber-700 border border-amber-200'
                        : 'bg-[#e8e8e4]/60 text-[#111111]'
                    }`}
                  >
                    {isDone ? 'Goal Reached' : isBehind ? 'Needs Focus' : item.status}
                  </span>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-baseline justify-between">
                    <span className="text-xs font-medium text-slate-500">Goal Completion</span>
                    <span className="text-sm font-bold text-slate-900 tabular-nums">
                      {item.progressPercent}%
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${
                        isDone ? 'bg-emerald-600' : isBehind ? 'bg-amber-500' : 'bg-[#111111]'
                      }`}
                      style={{ width: `${item.progressPercent}%` }}
                    />
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                  <span className="inline-flex items-center gap-1 tabular-nums">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    {item.completedTasks}/{item.totalTasks} verified
                  </span>
                  <span className="inline-flex items-center gap-1 tabular-nums">
                    <Clock className="w-3.5 h-3.5 text-slate-400" />
                    {item.remainingTasks} left
                  </span>
                  {item.targetEndDate && (
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      <Calendar className="w-3.5 h-3.5 text-slate-400" />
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
