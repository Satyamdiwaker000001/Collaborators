import React from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, Clock, ShieldAlert, ArrowRight } from 'lucide-react';
import { DashboardLoadingSkeleton } from './DashboardStates';

interface NeedsAdminAttentionProps {
  pendingReviewsCount: number;
  blockedProjectsCount: number;
  pendingReviewsHref?: string;
  blockedProjectsHref?: string;
  isLoading?: boolean;
}

export const NeedsAdminAttention: React.FC<NeedsAdminAttentionProps> = ({
  pendingReviewsCount,
  blockedProjectsCount,
  pendingReviewsHref = '/reviews',
  blockedProjectsHref = '/projects',
  isLoading = false,
}) => {
  if (isLoading) {
    return <DashboardLoadingSkeleton className="h-[200px]" lines={2} />;
  }

  return (
    <section aria-label="Needs Admin Attention" className="w-full">
      <div className="glass-surface rounded-2xl p-6 shadow-xs border border-[#caf0f8]">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-[#caf0f8]/60">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-amber-600" />
            <h3 className="text-sm font-bold text-slate-900">Needs Admin Attention</h3>
          </div>
          <span className="text-xs font-semibold text-slate-500">
            Actionable Workflows
          </span>
        </div>

        {/* Exactly Two Rows: Pending Reviews & Projects with Blockers */}
        <div className="divide-y divide-[#caf0f8]/40 mt-1">
          {/* Row 1: Pending Reviews */}
          <div className="py-3.5 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-50 text-amber-600 shrink-0 border border-amber-200">
                <Clock className="w-4 h-4 text-amber-600" />
              </div>
              <div>
                <span className="text-xs font-bold text-slate-900 block">
                  Pending Reviews
                </span>
                <span className="text-[11px] text-slate-500">
                  {pendingReviewsCount === 0
                    ? 'No submissions currently awaiting review evaluation'
                    : `${pendingReviewsCount} submitted ${
                        pendingReviewsCount === 1 ? 'task deliverable' : 'task deliverables'
                      } awaiting reviewer scorecard`}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <span
                className={`text-xs font-bold px-2 py-0.5 rounded ${
                  pendingReviewsCount > 0
                    ? 'bg-amber-100 text-amber-900 border border-amber-200'
                    : 'bg-slate-100 text-slate-500'
                }`}
              >
                {pendingReviewsCount} Pending
              </span>
              <Link
                to={pendingReviewsHref}
                className="text-xs font-semibold text-[#0077b6] hover:text-[#00b4d8] flex items-center gap-1 transition-colors"
              >
                <span>Resolve</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          {/* Row 2: Projects with Blockers */}
          <div className="py-3.5 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-rose-50 text-rose-600 shrink-0 border border-rose-200">
                <ShieldAlert className="w-4 h-4 text-rose-600" />
              </div>
              <div>
                <span className="text-xs font-bold text-slate-900 block">
                  Projects with Blockers
                </span>
                <span className="text-[11px] text-slate-500">
                  {blockedProjectsCount === 0
                    ? 'No active projects flagged with critical delivery blockers'
                    : `${blockedProjectsCount} active ${
                        blockedProjectsCount === 1 ? 'project requires' : 'projects require'
                      } administrative intervention`}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <span
                className={`text-xs font-bold px-2 py-0.5 rounded ${
                  blockedProjectsCount > 0
                    ? 'bg-rose-100 text-rose-900 border border-rose-200'
                    : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                }`}
              >
                {blockedProjectsCount === 0 ? 'Clear' : `${blockedProjectsCount} Blocked`}
              </span>
              <Link
                to={blockedProjectsHref}
                className="text-xs font-semibold text-[#0077b6] hover:text-[#00b4d8] flex items-center gap-1 transition-colors"
              >
                <span>Inspect</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
