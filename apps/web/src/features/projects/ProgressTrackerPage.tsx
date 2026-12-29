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
      {/* Header — Clearly positioned as SHARED LIVE GOAL BOARD */}
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4 border-b border-[#dbe3dc] pb-5">
        <div className="space-y-1.5">
          <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#234d39]">
            {user?.role === Roles.ADMIN
              ? 'Observer View · Mentors Verify Progress'
              : 'Shared Visibility · Live Goal Board'}
          </p>
          <h1 className="font-display text-3xl font-normal tracking-tight text-[#234d39]">
            Progress Tracker
          </h1>
          <p className="text-xs text-[#526058] max-w-xl">
            At-a-glance goal completion across all active teams and projects. Only high-level
            progress percentages are shared—private tasks and documents stay isolated.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {canViewAnalytics && (
            <Link
              to="/analytics"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#dbe3dc] bg-white px-3.5 text-xs font-semibold text-[#234d39] hover:border-[#234d39] transition-colors"
            >
              <BarChart3 className="w-3.5 h-3.5" />
              Diagnostics Analytics
            </Link>
          )}
          <Link
            to="/leaderboard"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#234d39] px-4 text-xs font-semibold text-white hover:bg-[#1c3e2e] transition-colors"
          >
            <Trophy className="w-3.5 h-3.5 text-[#a7f3d0]" />
            View Leaderboard
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* Goal Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Tracked Projects', value: String(summary.totalProjects).padStart(2, '0') },
          { label: 'Avg Goal Completion', value: `${summary.avgProgress}%` },
          { label: 'Verified Deliverables', value: String(summary.completedTasks) },
          { label: 'Remaining Work', value: String(summary.remainingTasks) },
        ].map((kpi) => (
          <div key={kpi.label} className="rounded-xl border border-[#dbe3dc] bg-white p-5 shadow-xs">
            <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#526058]">
              {kpi.label}
            </p>
            <p className="mt-1.5 font-display text-3xl text-[#234d39] tabular-nums">{kpi.value}</p>
          </div>
        ))}
      </div>

      {/* Filter & Sort Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {STATUS_FILTERS.map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`h-8 px-3 text-[11px] font-semibold uppercase tracking-[0.06em] transition-colors cursor-pointer ${
                statusFilter === st
                  ? 'bg-[#234d39] text-white'
                  : 'border border-[#dbe3dc] bg-white text-[#526058] hover:border-[#234d39]'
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
          className="h-8 border border-[#dbe3dc] bg-white px-3 text-xs font-medium text-[#234d39] focus:border-[#234d39] focus:outline-none"
        >
          <option value="progress_desc">Closest to Goal</option>
          <option value="progress_asc">Needs Attention First</option>
        </select>
      </div>

      {/* Goal Progress Cards */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((n) => (
            <Skeleton key={n} className="h-48 w-full" />
          ))}
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="border border-[#dbe3dc] bg-white p-10">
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
                className="border border-[#dbe3dc] bg-white p-5 flex flex-col justify-between gap-5 hover:border-[#234d39] transition-colors"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#234d39] truncate">
                      {item.team?.name || 'Unassigned Team'}
                      {item.currentPhase ? ` · ${item.currentPhase}` : ''}
                    </p>
                    <h2 className="mt-1 font-display text-xl font-medium text-[#234d39] truncate">
                      {item.projectName}
                    </h2>
                  </div>
                  <span
                    className={`shrink-0 px-2 py-0.5 font-mono text-[9.5px] font-semibold uppercase tracking-[0.1em] border ${
                      isDone
                        ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                        : isBehind
                        ? 'border-amber-300 bg-amber-50 text-amber-800'
                        : 'border-[#dbe3dc] bg-[#f6f8f6] text-[#234d39]'
                    }`}
                  >
                    {isDone ? 'Goal Reached' : isBehind ? 'Needs Focus' : item.status}
                  </span>
                </div>

                <div className="space-y-2">
                  <div className="flex items-baseline justify-between">
                    <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#526058]">
                      Goal Completion
                    </span>
                    <span className="font-mono text-lg font-bold text-[#234d39] tabular-nums">
                      {item.progressPercent}%
                    </span>
                  </div>
                  <div className="h-2.5 w-full bg-[#eef1eb] border border-[#dbe3dc]/70 overflow-hidden">
                    <div
                      className={`h-full transition-all ${
                        isDone ? 'bg-emerald-600' : isBehind ? 'bg-[#2f664c]' : 'bg-[#234d39]'
                      }`}
                      style={{ width: `${item.progressPercent}%` }}
                    />
                  </div>
                </div>

                <div className="pt-3 border-t border-[#e6ebe2] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#526058]">
                  <span className="inline-flex items-center gap-1 tabular-nums">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />
                    {item.completedTasks}/{item.totalTasks} verified
                  </span>
                  <span className="inline-flex items-center gap-1 tabular-nums">
                    <Clock className="w-3.5 h-3.5 text-[#234d39]" />
                    {item.remainingTasks} left
                  </span>
                  {item.targetEndDate && (
                    <span className="inline-flex items-center gap-1 font-mono text-[10px] tabular-nums">
                      <Calendar className="w-3 h-3" />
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
