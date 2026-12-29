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
  { key: 'PENDING', label: 'Pending', bar: 'bg-slate-400', text: 'text-slate-700' },
  { key: 'IN_PROGRESS', label: 'In Progress', bar: 'bg-[#234d39]', text: 'text-[#234d39]' },
  { key: 'SUBMITTED', label: 'Submitted (In Review)', bar: 'bg-[#2f664c]', text: 'text-[#234d39]' },
  { key: 'REJECTED', label: 'Rejected / Rework', bar: 'bg-rose-600', text: 'text-rose-700' },
  { key: 'VERIFIED', label: 'Verified (Done)', bar: 'bg-emerald-600', text: 'text-emerald-700' },
] as const;

const PRIORITY_META = [
  { key: 'URGENT', label: 'Urgent', bar: 'bg-rose-600' },
  { key: 'HIGH', label: 'High', bar: 'bg-[#2f664c]' },
  { key: 'MEDIUM', label: 'Medium', bar: 'bg-[#234d39]' },
  { key: 'LOW', label: 'Low', bar: 'bg-slate-400' },
] as const;

export function AnalyticsPage() {
  const user = useAuthStore((s) => s.user);
  const isAuthorized = user?.role === Roles.ADMIN || user?.role === Roles.MENTOR;

  const [windowKey, setWindowKey] = useState<WindowKey>('ALL');
  const [selectedTeam, setSelectedTeam] = useState('ALL');

  const { data, isLoading, isError } = useProjectAnalytics(windowKey, selectedTeam);
  const analytics = data?.data;

  if (!isAuthorized) {
    return (
      <div className="max-w-xl mx-auto mt-16 border border-[#dbe3dc] bg-white p-10 text-center space-y-4">
        <div className="mx-auto flex h-12 w-12 items-center justify-center bg-[#234d39] text-[#a7f3d0]">
          <Lock className="h-5 w-5" />
        </div>
        <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#234d39]">
          Admin &amp; Mentor Only
        </p>
        <h1 className="font-display text-2xl text-[#234d39]">
          Executive Analytics is restricted.
        </h1>
        <p className="text-xs text-[#526058] leading-relaxed">
          Diagnostic bottlenecks and team throughput metrics are reserved for administrators and
          mentors. Use the shared Progress Tracker for overall goal completion.
        </p>
        <Link
          to="/tracker"
          className="inline-flex h-9 items-center gap-2 bg-[#234d39] px-4 text-xs font-semibold text-white"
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
      {/* Header — Clearly positioned as EXECUTIVE PERFORMANCE DIAGNOSTICS */}
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4 border-b border-[#dbe3dc] pb-5">
        <div className="space-y-1.5">
          <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#234d39]">
            Admin &amp; Mentor Intelligence · Diagnostics
          </p>
          <h1 className="font-display text-3xl font-normal tracking-tight text-[#234d39]">
            Performance Analytics
          </h1>
          <p className="text-xs text-[#526058] max-w-xl">
            Identify review bottlenecks, rework rates, overdue risk, and priority workload across
            delivery cycles using live database task states.
          </p>
        </div>
        <Link
          to="/tracker"
          className="inline-flex h-9 items-center gap-1.5 border border-[#dbe3dc] bg-white px-4 text-xs font-semibold text-[#234d39] hover:border-[#234d39] transition-colors self-start lg:self-auto"
        >
          <Target className="w-3.5 h-3.5" />
          Open Goal Tracker
        </Link>
      </div>

      {/* Diagnostic Controls Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border border-[#dbe3dc] bg-white p-3">
        <div className="flex flex-wrap gap-1">
          {TIME_WINDOWS.map((tw) => (
            <button
              key={tw.key}
              type="button"
              onClick={() => setWindowKey(tw.key)}
              className={`h-8 px-3 text-xs font-semibold transition-colors cursor-pointer ${
                windowKey === tw.key
                  ? 'bg-[#234d39] text-white'
                  : 'text-[#526058] hover:bg-[#eef1eb]'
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
          className="h-8 border border-[#dbe3dc] bg-[#f6f8f6] px-3 text-xs font-medium text-[#234d39] focus:border-[#234d39] focus:outline-none"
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
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((n) => (
            <Skeleton key={n} className="h-28 w-full" />
          ))}
        </div>
      ) : isError || !analytics ? (
        <div className="border border-rose-200 bg-rose-50 p-6 text-xs text-rose-800">
          Unable to load diagnostic analytics right now. Please try again.
        </div>
      ) : (
        <>
          {/* Diagnostic KPIs */}
          <div className="grid grid-cols-2 lg:grid-cols-4 border-t border-l border-[#dbe3dc] bg-white">
            <div className="border-r border-b border-[#dbe3dc] p-5 space-y-1">
              <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#526058] inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />
                Verification Rate
              </p>
              <p className="font-display text-3xl text-[#234d39] tabular-nums">
                {analytics.summary.verificationRate}%
              </p>
              <p className="text-[11px] text-[#526058]">
                {analytics.statusCounts.VERIFIED} of {totalTasks} tasks verified
              </p>
            </div>

            <div className="border-r border-b border-[#dbe3dc] p-5 space-y-1">
              <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#526058] inline-flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-[#234d39]" />
                Awaiting Review
              </p>
              <p className="font-display text-3xl text-[#234d39] tabular-nums">
                {analytics.summary.awaitingReview}
              </p>
              <p className="text-[11px] text-[#526058]">Submitted tasks pending mentor sign-off</p>
            </div>

            <div className="border-r border-b border-[#dbe3dc] p-5 space-y-1">
              <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#526058] inline-flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 text-rose-600" />
                Rework / Rejection Rate
              </p>
              <p className="font-display text-3xl text-[#234d39] tabular-nums">
                {analytics.summary.rejectionRate}%
              </p>
              <p className="text-[11px] text-[#526058]">
                {analytics.statusCounts.REJECTED} rejected submissions
              </p>
            </div>

            <div className="border-r border-b border-[#dbe3dc] p-5 space-y-1">
              <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#526058]">
                Overdue Risk
              </p>
              <p className="font-display text-3xl text-[#234d39] tabular-nums">
                {analytics.summary.overdueCount}
              </p>
              <p className="text-[11px] text-[#526058]">Unverified tasks past due date</p>
            </div>
          </div>

          {/* Distribution Panels */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Task Lifecycle Funnel */}
            <div className="lg:col-span-7 border border-[#dbe3dc] bg-white p-6 space-y-5">
              <div className="border-b border-[#e6ebe2] pb-3">
                <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#234d39]">
                  Workflow Health
                </p>
                <h2 className="font-display text-xl text-[#234d39]">
                  Task Status Funnel
                </h2>
              </div>
              <div className="space-y-4">
                {STATUS_META.map((row) => {
                  const count = analytics.statusCounts[row.key];
                  const pct = totalTasks > 0 ? Math.round((count / totalTasks) * 100) : 0;
                  return (
                    <div key={row.key} className="space-y-1.5">
                      <div className="flex items-baseline justify-between text-xs">
                        <span className={`font-semibold ${row.text}`}>{row.label}</span>
                        <span className="font-mono text-[11px] text-[#526058] tabular-nums">
                          {count} ({pct}%)
                        </span>
                      </div>
                      <div className="h-2.5 w-full bg-[#eef1eb] overflow-hidden">
                        <div className={`h-full ${row.bar}`} style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Priority Load Breakdown */}
            <div className="lg:col-span-5 border border-[#dbe3dc] bg-white p-6 space-y-5">
              <div className="border-b border-[#e6ebe2] pb-3">
                <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#234d39]">
                  Risk Mix
                </p>
                <h2 className="font-display text-xl text-[#234d39]">
                  Priority Workload
                </h2>
              </div>
              <div className="space-y-4">
                {PRIORITY_META.map((row) => {
                  const count = analytics.priorityCounts[row.key];
                  const pct = totalTasks > 0 ? Math.round((count / totalTasks) * 100) : 0;
                  return (
                    <div key={row.key} className="space-y-1.5">
                      <div className="flex items-baseline justify-between text-xs">
                        <span className="font-semibold text-[#234d39]">{row.label}</span>
                        <span className="font-mono text-[11px] text-[#526058] tabular-nums">
                          {count} ({pct}%)
                        </span>
                      </div>
                      <div className="h-2.5 w-full bg-[#eef1eb] overflow-hidden">
                        <div className={`h-full ${row.bar}`} style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Team Throughput & Bottleneck Table */}
          <div className="border border-[#dbe3dc] bg-white overflow-hidden">
            <div className="p-5 border-b border-[#e6ebe2] flex items-center justify-between">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#234d39]">
                  Squad Diagnostics
                </p>
                <h2 className="font-display text-xl text-[#234d39]">
                  Team Throughput &amp; Bottlenecks
                </h2>
              </div>
              <span className="font-mono text-[11px] text-[#526058] tabular-nums">
                {analytics.teamMetrics.length} teams
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#eef1eb] border-b border-[#dbe3dc] font-mono text-[10px] uppercase tracking-[0.12em] text-[#526058]">
                  <tr>
                    <th className="py-3 px-5">Team</th>
                    <th className="py-3 px-4 text-right">Total</th>
                    <th className="py-3 px-4 text-right">Pending</th>
                    <th className="py-3 px-4 text-right">Active</th>
                    <th className="py-3 px-4 text-right">In Review</th>
                    <th className="py-3 px-4 text-right">Rejected</th>
                    <th className="py-3 px-4 text-right">Verified</th>
                    <th className="py-3 px-4 text-right">Overdue</th>
                    <th className="py-3 px-5 text-right">Rate</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e6ebe2]">
                  {analytics.teamMetrics.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="py-8 text-center text-[#526058]">
                        No team task data available for this window.
                      </td>
                    </tr>
                  ) : (
                    analytics.teamMetrics.map((tm) => (
                      <tr key={tm.teamId} className="hover:bg-[#f6f8f6]">
                        <td className="py-3.5 px-5 font-semibold text-[#234d39]">
                          {tm.teamName}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono tabular-nums">{tm.total}</td>
                        <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-600">{tm.pending}</td>
                        <td className="py-3.5 px-4 text-right font-mono tabular-nums text-[#234d39]">{tm.inProgress}</td>
                        <td className="py-3.5 px-4 text-right font-mono tabular-nums text-[#234d39] font-semibold">{tm.submitted}</td>
                        <td className="py-3.5 px-4 text-right font-mono tabular-nums text-rose-700">{tm.rejected}</td>
                        <td className="py-3.5 px-4 text-right font-mono tabular-nums text-emerald-700 font-semibold">{tm.verified}</td>
                        <td className="py-3.5 px-4 text-right font-mono tabular-nums text-rose-700 font-semibold">
                          {tm.overdue}
                        </td>
                        <td className="py-3.5 px-5 text-right font-mono font-bold text-[#234d39] tabular-nums">
                          {tm.verificationRate}%
                        </td>
                      </tr>
                    ))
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
