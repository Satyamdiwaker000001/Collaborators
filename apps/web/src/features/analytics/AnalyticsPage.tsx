import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useProjectAnalytics } from '@/features/projects/hooks/useProjects';
import { useAuthStore } from '@/features/auth/authStore';
import { Roles } from '@/types';
import { Skeleton } from '@/components/ui/Skeleton';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Lock,
  Target,
} from 'lucide-react';

const TIME_WINDOWS = [
  { key: 'ALL', label: 'All Time' },
  { key: '30D', label: 'Last 30 Days' },
  { key: '90D', label: 'Last 90 Days' },
  { key: 'YEAR', label: 'This Year' },
] as const;

type WindowKey = (typeof TIME_WINDOWS)[number]['key'];

const STATUS_META = [
  {
    key: 'PENDING',
    label: 'Pending',
    bar: 'bg-[#a1a1aa] dark:bg-zinc-500',
    dot: 'bg-[#a1a1aa]',
    text: 'text-[#6b6b66] dark:text-zinc-300',
  },
  {
    key: 'IN_PROGRESS',
    label: 'In Progress',
    bar: 'bg-[#3b82f6] dark:bg-blue-400',
    dot: 'bg-[#3b82f6]',
    text: 'text-[#1d4ed8] dark:text-blue-300',
  },
  {
    key: 'SUBMITTED',
    label: 'Submitted (In Review)',
    bar: 'bg-[#f59e0b] dark:bg-amber-400',
    dot: 'bg-[#f59e0b]',
    text: 'text-[#b45309] dark:text-amber-300',
  },
  {
    key: 'REJECTED',
    label: 'Rejected / Rework',
    bar: 'bg-[#f43f5e] dark:bg-rose-400',
    dot: 'bg-[#f43f5e]',
    text: 'text-[#be123c] dark:text-rose-300',
  },
  {
    key: 'VERIFIED',
    label: 'Verified (Done)',
    bar: 'bg-[#49b65b] dark:bg-lime-400',
    dot: 'bg-[#49b65b]',
    text: 'text-[#3f6212] dark:text-lime-300',
  },
] as const;

const PRIORITY_META = [
  { key: 'URGENT', label: 'Urgent', bar: 'bg-[#f15a1c]' },
  { key: 'HIGH', label: 'High', bar: 'bg-[#f59e0b]' },
  { key: 'MEDIUM', label: 'Medium', bar: 'bg-[#111111] dark:bg-white' },
  { key: 'LOW', label: 'Low', bar: 'bg-[#a1a1aa] dark:bg-zinc-500' },
] as const;

function TickBar({ dark = false }: { dark?: boolean }) {
  return (
    <div className="flex items-end gap-[3px] h-4 opacity-70" aria-hidden="true">
      {Array.from({ length: 20 }).map((_, i) => (
        <span
          key={i}
          className={`w-[2px] rounded-full ${dark ? 'bg-[#111111]/40' : 'bg-white/80'}`}
          style={{ height: `${i % 4 === 0 ? 100 : 45 + ((i * 17) % 35)}%` }}
        />
      ))}
    </div>
  );
}

export function AnalyticsPage() {
  const user = useAuthStore((s) => s.user);
  const isAuthorized = user?.role === Roles.ADMIN || user?.role === Roles.MENTOR;

  const [windowKey, setWindowKey] = useState<WindowKey>('ALL');
  const [selectedTeam, setSelectedTeam] = useState('ALL');

  const { data, isLoading, isError } = useProjectAnalytics(windowKey, selectedTeam);
  const analytics = data?.data;

  if (!isAuthorized) {
    return (
      <div className="max-w-xl mx-auto mt-16 rounded-3xl border border-black/[0.05] dark:border-white/10 bg-white dark:bg-[#161619] shadow-[0_2px_12px_-4px_rgba(17,17,17,0.05)] p-10 text-center space-y-4">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#111111] dark:bg-white text-white dark:text-[#111111]">
          <Lock className="h-5 w-5" />
        </div>
        <span className="inline-flex items-center rounded-full bg-[#ede9fe] text-[#6d28d9] dark:bg-violet-400/15 dark:text-violet-300 px-3 py-1 text-[11px] font-medium">
          Admin &amp; Mentor Only
        </span>
        <h1 className="text-2xl font-normal tracking-[-0.03em] text-[#111111] dark:text-stone-100">
          Executive Analytics is restricted.
        </h1>
        <p className="text-sm text-[#6b6b66] dark:text-zinc-400 leading-relaxed">
          Diagnostic bottlenecks and team throughput metrics are reserved for administrators and
          mentors. Use the shared Progress Tracker for overall goal completion.
        </p>
        <Link
          to="/tracker"
          className="inline-flex h-10 items-center gap-2 rounded-full bg-[#111111] dark:bg-white px-5 text-xs font-medium text-white dark:text-[#111111] hover:bg-[#27272a] dark:hover:bg-stone-200 transition-colors"
        >
          Open Progress Tracker
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>
    );
  }

  const totalTasks = analytics?.summary.totalTasks ?? 0;

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
        <div className="space-y-1.5">
          <span className="inline-flex items-center rounded-full bg-[#ede9fe] text-[#6d28d9] dark:bg-violet-400/15 dark:text-violet-300 px-3 py-0.5 text-[11px] font-medium">
            Admin &amp; Mentor Intelligence
          </span>
          <h1 className="text-3xl font-normal tracking-[-0.03em] text-[#111111] dark:text-stone-100 leading-tight">
            Performance Analytics
          </h1>
          <p className="text-sm text-[#6b6b66] dark:text-zinc-400 max-w-xl">
            Identify review bottlenecks, rework rates, overdue risk, and priority workload across
            delivery cycles using live database task states.
          </p>
        </div>
        <Link
          to="/tracker"
          className="inline-flex h-10 items-center gap-2 rounded-full border border-black/[0.1] dark:border-white/15 bg-white dark:bg-[#161619] px-5 text-xs font-medium text-[#111111] dark:text-stone-100 hover:bg-[#f7f7f5] dark:hover:bg-white/5 transition-colors self-start lg:self-auto"
        >
          <Target className="w-4 h-4" />
          Open Goal Tracker
        </Link>
      </div>

      {/* Diagnostic Controls Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-3xl border border-black/[0.05] dark:border-white/10 bg-white dark:bg-[#161619] p-3">
        <div className="flex flex-wrap gap-1.5">
          {TIME_WINDOWS.map((tw) => (
            <button
              key={tw.key}
              type="button"
              onClick={() => setWindowKey(tw.key)}
              className={`h-8 rounded-full px-4 text-xs font-medium transition-colors cursor-pointer ${
                windowKey === tw.key
                  ? 'bg-[#111111] text-white dark:bg-white dark:text-[#111111]'
                  : 'bg-[#f2f2f0] dark:bg-white/[0.06] text-[#6b6b66] dark:text-zinc-300 hover:text-[#111111] dark:hover:text-white'
              }`}
            >
              {tw.label}
            </button>
          ))}
        </div>

        <select
          value={selectedTeam}
          onChange={(e) => setSelectedTeam(e.target.value)}
          aria-label="Filter analytics by team"
          className="h-9 rounded-full border border-black/[0.08] dark:border-white/10 bg-[#f7f7f5] dark:bg-black/30 px-4 text-xs font-medium text-[#111111] dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-[#111111]/15 dark:focus:ring-white/20"
        >
          <option value="ALL">All Teams</option>
          {(analytics?.teams ?? []).map((team) => (
            <option key={team.id} value={team.id}>
              {team.name}
            </option>
          ))}
        </select>
      </div>

      {isLoading ? (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((n) => (
              <Skeleton key={n} className="h-36 w-full rounded-3xl" />
            ))}
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <Skeleton className="lg:col-span-7 h-72 w-full rounded-3xl" />
            <Skeleton className="lg:col-span-5 h-72 w-full rounded-3xl" />
          </div>
          <Skeleton className="h-64 w-full rounded-3xl" />
        </div>
      ) : isError || !analytics ? (
        <div className="rounded-3xl border border-rose-200 dark:border-rose-500/30 bg-[#ffe4e6]/60 dark:bg-rose-500/10 p-6 text-sm text-[#be123c] dark:text-rose-300">
          Unable to load diagnostic analytics right now. Please try again.
        </div>
      ) : (
        <>
          {/* Atrium Hero KPI Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="atrium-grad-green rounded-3xl p-5 text-[#111111] flex flex-col justify-between min-h-[144px]">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[#111111]/75">Verification Rate</span>
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white/60">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                </span>
              </div>
              <div className="space-y-2">
                <p className="atrium-dot-num text-4xl font-bold tracking-tight tabular-nums">
                  {analytics.summary.verificationRate}%
                </p>
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11px] text-[#111111]/70">
                    {analytics.statusCounts.VERIFIED} of {totalTasks} verified
                  </p>
                  <TickBar dark />
                </div>
              </div>
            </div>

            <div className="rounded-3xl border border-black/[0.05] dark:border-white/10 bg-white dark:bg-[#161619] p-5 flex flex-col justify-between min-h-[144px]">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[#6b6b66] dark:text-zinc-400">
                  Awaiting Review
                </span>
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#fef3c7] text-[#b45309] dark:bg-amber-400/15 dark:text-amber-300">
                  <Clock className="w-3.5 h-3.5" />
                </span>
              </div>
              <div>
                <p className="text-3xl font-normal tracking-[-0.03em] text-[#111111] dark:text-stone-100 tabular-nums">
                  {analytics.summary.awaitingReview}
                </p>
                <p className="text-[11px] text-[#6b6b66] dark:text-zinc-400 mt-1">
                  Submitted tasks pending mentor sign-off
                </p>
              </div>
            </div>

            <div className="rounded-3xl border border-black/[0.05] dark:border-white/10 bg-white dark:bg-[#161619] p-5 flex flex-col justify-between min-h-[144px]">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[#6b6b66] dark:text-zinc-400">
                  Rework / Rejection
                </span>
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#ffe4e6] text-[#be123c] dark:bg-rose-400/15 dark:text-rose-300">
                  <AlertTriangle className="w-3.5 h-3.5" />
                </span>
              </div>
              <div>
                <p className="text-3xl font-normal tracking-[-0.03em] text-[#111111] dark:text-stone-100 tabular-nums">
                  {analytics.summary.rejectionRate}%
                </p>
                <p className="text-[11px] text-[#6b6b66] dark:text-zinc-400 mt-1">
                  {analytics.statusCounts.REJECTED} rejected submissions
                </p>
              </div>
            </div>

            <div className="atrium-grad-orange rounded-3xl p-5 text-white flex flex-col justify-between min-h-[144px]">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-white/85">Overdue Risk</span>
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white/25">
                  <AlertTriangle className="w-3.5 h-3.5" />
                </span>
              </div>
              <div className="space-y-2">
                <p className="atrium-dot-num text-4xl font-bold tracking-tight tabular-nums">
                  {analytics.summary.overdueCount}
                </p>
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11px] text-white/80">Past due date</p>
                  <TickBar />
                </div>
              </div>
            </div>
          </div>

          {/* Distribution Panels */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Task Lifecycle Funnel */}
            <div className="lg:col-span-7 rounded-3xl border border-black/[0.05] dark:border-white/10 bg-white dark:bg-[#161619] p-6 space-y-5">
              <div className="flex items-end justify-between border-b border-black/[0.06] dark:border-white/10 pb-4">
                <div>
                  <span className="text-[11px] font-medium text-[#6b6b66] dark:text-zinc-400">
                    Workflow Health
                  </span>
                  <h2 className="text-lg font-medium tracking-[-0.02em] text-[#111111] dark:text-stone-100 mt-0.5">
                    Task Status Funnel
                  </h2>
                </div>
                <span className="inline-flex items-center rounded-full bg-[#f2f2f0] dark:bg-white/10 px-3 py-1 text-[11px] font-medium text-[#111111] dark:text-zinc-200 tabular-nums">
                  {totalTasks} tasks
                </span>
              </div>

              <div className="space-y-4">
                {STATUS_META.map((row) => {
                  const count = analytics.statusCounts[row.key];
                  const pct = totalTasks > 0 ? Math.round((count / totalTasks) * 100) : 0;
                  return (
                    <div key={row.key} className="space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className={`inline-flex items-center gap-2 font-medium ${row.text}`}>
                          <span className={`h-2 w-2 rounded-full ${row.dot}`} />
                          {row.label}
                        </span>
                        <span className="font-mono text-[11px] text-[#6b6b66] dark:text-zinc-400 tabular-nums">
                          {count} · {pct}%
                        </span>
                      </div>
                      <div className="h-2.5 w-full rounded-full bg-[#f2f2f0] dark:bg-white/10 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${row.bar}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Priority Load Breakdown */}
            <div className="lg:col-span-5 rounded-3xl border border-black/[0.05] dark:border-white/10 bg-white dark:bg-[#161619] p-6 space-y-5">
              <div className="flex items-end justify-between border-b border-black/[0.06] dark:border-white/10 pb-4">
                <div>
                  <span className="text-[11px] font-medium text-[#6b6b66] dark:text-zinc-400">
                    Risk Mix
                  </span>
                  <h2 className="text-lg font-medium tracking-[-0.02em] text-[#111111] dark:text-stone-100 mt-0.5">
                    Priority Workload
                  </h2>
                </div>
                <span className="inline-flex items-center rounded-full bg-[#f2f2f0] dark:bg-white/10 px-3 py-1 text-[11px] font-medium text-[#6b6b66] dark:text-zinc-300">
                  {TIME_WINDOWS.find((t) => t.key === windowKey)?.label}
                </span>
              </div>

              <div className="space-y-4">
                {PRIORITY_META.map((row) => {
                  const count = analytics.priorityCounts[row.key];
                  const pct = totalTasks > 0 ? Math.round((count / totalTasks) * 100) : 0;
                  return (
                    <div key={row.key} className="space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-[#111111] dark:text-stone-100">
                          {row.label}
                        </span>
                        <span className="font-mono text-[11px] text-[#6b6b66] dark:text-zinc-400 tabular-nums">
                          {count} · {pct}%
                        </span>
                      </div>
                      <div className="h-2.5 w-full rounded-full bg-[#f2f2f0] dark:bg-white/10 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${row.bar}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Team Throughput & Bottleneck Table */}
          <div className="rounded-3xl border border-black/[0.05] dark:border-white/10 bg-white dark:bg-[#161619] overflow-hidden">
            <div className="p-6 border-b border-black/[0.06] dark:border-white/10 flex items-center justify-between gap-4">
              <div>
                <span className="text-[11px] font-medium text-[#6b6b66] dark:text-zinc-400">
                  Squad Diagnostics
                </span>
                <h2 className="text-lg font-medium tracking-[-0.02em] text-[#111111] dark:text-stone-100 mt-0.5">
                  Team Throughput &amp; Bottlenecks
                </h2>
              </div>
              <span className="inline-flex items-center rounded-full bg-[#f2f2f0] dark:bg-white/10 px-3 py-1 text-[11px] font-medium text-[#6b6b66] dark:text-zinc-300 tabular-nums">
                {analytics.teamMetrics.length} teams
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#f7f7f5]/80 dark:bg-white/[0.03] border-b border-black/[0.06] dark:border-white/10 text-[11px] font-medium text-[#6b6b66] dark:text-zinc-400 uppercase tracking-wider">
                  <tr>
                    <th className="py-3.5 px-6">Team</th>
                    <th className="py-3.5 px-4 text-right">Total</th>
                    <th className="py-3.5 px-4 text-right">Pending</th>
                    <th className="py-3.5 px-4 text-right">Active</th>
                    <th className="py-3.5 px-4 text-right">In Review</th>
                    <th className="py-3.5 px-4 text-right">Rejected</th>
                    <th className="py-3.5 px-4 text-right">Verified</th>
                    <th className="py-3.5 px-4 text-right">Overdue</th>
                    <th className="py-3.5 px-6 text-right">Rate</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/[0.05] dark:divide-white/[0.06]">
                  {analytics.teamMetrics.length === 0 ? (
                    <tr>
                      <td
                        colSpan={9}
                        className="py-10 text-center text-[#6b6b66] dark:text-zinc-400"
                      >
                        No team task data available for this window.
                      </td>
                    </tr>
                  ) : (
                    analytics.teamMetrics.map((tm) => {
                      const ratePill =
                        tm.verificationRate >= 70
                          ? 'bg-[#ecfccb] text-[#3f6212] dark:bg-lime-400/15 dark:text-lime-300'
                          : tm.verificationRate >= 40
                          ? 'bg-[#fef3c7] text-[#b45309] dark:bg-amber-400/15 dark:text-amber-300'
                          : 'bg-[#ffe4e6] text-[#be123c] dark:bg-rose-400/15 dark:text-rose-300';

                      return (
                        <tr
                          key={tm.teamId}
                          className="transition-colors hover:bg-[#f7f7f5]/80 dark:hover:bg-white/[0.03]"
                        >
                          <td className="py-4 px-6 font-medium text-[#111111] dark:text-stone-100">
                            {tm.teamName}
                          </td>
                          <td className="py-4 px-4 text-right font-mono tabular-nums text-[#111111] dark:text-stone-200">
                            {tm.total}
                          </td>
                          <td className="py-4 px-4 text-right font-mono tabular-nums text-[#6b6b66] dark:text-zinc-400">
                            {tm.pending}
                          </td>
                          <td className="py-4 px-4 text-right font-mono tabular-nums text-[#1d4ed8] dark:text-blue-300">
                            {tm.inProgress}
                          </td>
                          <td className="py-4 px-4 text-right font-mono tabular-nums text-[#b45309] dark:text-amber-300 font-medium">
                            {tm.submitted}
                          </td>
                          <td className="py-4 px-4 text-right font-mono tabular-nums text-[#be123c] dark:text-rose-300">
                            {tm.rejected}
                          </td>
                          <td className="py-4 px-4 text-right font-mono tabular-nums text-[#3f6212] dark:text-lime-300 font-medium">
                            {tm.verified}
                          </td>
                          <td className="py-4 px-4 text-right font-mono tabular-nums text-[#be123c] dark:text-rose-300 font-medium">
                            {tm.overdue}
                          </td>
                          <td className="py-4 px-6 text-right">
                            <span
                              className={`inline-flex items-center rounded-full px-2.5 py-0.5 font-mono text-[11px] font-medium tabular-nums ${ratePill}`}
                            >
                              {tm.verificationRate}%
                            </span>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export default AnalyticsPage;
