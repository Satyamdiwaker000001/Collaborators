import React from 'react';
import { Link } from 'react-router-dom';
import { FileCheck, ArrowRight, Clock } from 'lucide-react';
import { DashboardEmptyState, DashboardLoadingSkeleton } from './DashboardStates';

export interface PendingReviewItem {
  id: string;
  taskTitle: string;
  developerName: string;
  projectName?: string;
  submittedAt?: string;
  urgency?: 'NORMAL' | 'HIGH';
}

interface PendingReviewsCardProps {
  reviews: PendingReviewItem[];
  title?: string;
  subtitle?: string;
  viewAllHref?: string;
  isLoading?: boolean;
}

export const PendingReviewsCard: React.FC<PendingReviewsCardProps> = ({
  reviews,
  title = 'Pending Reviews',
  subtitle = 'Work awaiting mentor verification',
  viewAllHref = '/reviews',
  isLoading = false,
}) => {
  if (isLoading) {
    return <DashboardLoadingSkeleton className="h-[300px]" lines={4} />;
  }

  return (
    <div className="glass-surface rounded-2xl p-6 shadow-xs flex flex-col justify-between h-[300px] border border-[#caf0f8]">
      <div>
        <div className="flex items-center justify-between pb-3 border-b border-[#caf0f8]/60">
          <div className="flex items-center gap-2">
            <FileCheck className="w-4 h-4 text-[#0077b6]" />
            <h3 className="text-sm font-bold text-slate-900">{title}</h3>
          </div>
          {viewAllHref && (
            <Link
              to={viewAllHref}
              className="text-xs font-semibold text-[#0077b6] hover:text-[#00b4d8] flex items-center gap-1 transition-colors"
            >
              <span>Review Queue</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          )}
        </div>

        <div className="divide-y divide-[#caf0f8]/40 mt-1 max-h-[195px] overflow-y-auto no-scrollbar pr-1">
          {reviews.length > 0 ? (
            reviews.map((rev) => (
              <div key={rev.id} className="py-2.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-slate-900 truncate">
                      {rev.taskTitle}
                    </span>
                    {rev.urgency === 'HIGH' && (
                      <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-rose-50 text-rose-700 border border-rose-200">
                        Urgent
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-3 mt-1 text-[11px] text-slate-500 font-medium">
                    <span className="text-slate-700 font-semibold truncate">
                      By: {rev.developerName}
                    </span>
                    {rev.projectName && (
                      <span className="text-slate-400 truncate max-w-[120px]">
                        {rev.projectName}
                      </span>
                    )}
                    {rev.submittedAt && (
                      <span className="flex items-center gap-1 text-slate-400">
                        <Clock className="w-3 h-3 text-slate-400" />
                        <span>{new Date(rev.submittedAt).toLocaleDateString()}</span>
                      </span>
                    )}
                  </div>
                </div>

                <Link
                  to={`${viewAllHref}?reviewId=${rev.id}`}
                  className="px-2.5 py-1 rounded-lg text-[11px] font-semibold text-white bg-[#0077b6] hover:bg-[#0096c7] transition-colors shrink-0 shadow-2xs"
                >
                  Review
                </Link>
              </div>
            ))
          ) : (
            <DashboardEmptyState
              icon={FileCheck}
              title="All caught up!"
              description="No submissions are currently pending your evaluation."
              className="py-10"
            />
          )}
        </div>
      </div>

      <div className="pt-2 border-t border-[#caf0f8]/40 flex items-center justify-between text-[11px] text-slate-500 font-medium">
        <span>{reviews.length} Pending {reviews.length === 1 ? 'Submission' : 'Submissions'}</span>
        <span className="text-slate-400">{subtitle}</span>
      </div>
    </div>
  );
};
