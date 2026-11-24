import React from 'react';
import { Link } from 'react-router-dom';
import { Clock, ArrowRight, AlertTriangle } from 'lucide-react';
import { DashboardEmptyState, DashboardLoadingSkeleton } from './DashboardStates';

export interface ProjectOverdueBreakdown {
  projectName: string;
  overdueCount: number;
}

interface OverdueTasksCardProps {
  totalOverdueCount: number;
  breakdown: ProjectOverdueBreakdown[];
  title?: string;
  subtitle?: string;
  viewAllHref?: string;
  isLoading?: boolean;
}

export const OverdueTasksCard: React.FC<OverdueTasksCardProps> = ({
  totalOverdueCount,
  breakdown,
  title = 'Overdue Tasks',
  subtitle = 'Tasks past scheduled deadline',
  viewAllHref = '/tasks',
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
            <Clock className="w-4 h-4 text-rose-600" />
            <h3 className="text-sm font-bold text-slate-900">{title}</h3>
          </div>
          {viewAllHref && (
            <Link
              to={viewAllHref}
              className="text-xs font-semibold text-[#0077b6] hover:text-[#00b4d8] flex items-center gap-1 transition-colors"
            >
              <span>View Tasks</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          )}
        </div>

        {totalOverdueCount === 0 ? (
          <DashboardEmptyState
            icon={Clock}
            title="Zero Overdue Tasks"
            description="All active deliverables are running strictly within schedule deadlines."
            className="py-10"
          />
        ) : (
          <>
            {/* Prominent Total Overdue Count */}
            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-4xl font-extrabold text-rose-600 tracking-tight">
                {totalOverdueCount}
              </span>
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
                Unresolved Past Deadline
              </span>
            </div>

            {/* Compact Breakdown by Project */}
            <div className="mt-3 space-y-2 max-h-[115px] overflow-y-auto no-scrollbar pr-1">
              {breakdown.map((item, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between py-1 text-xs border-b border-[#caf0f8]/30 last:border-none"
                >
                  <span className="text-slate-700 font-medium truncate max-w-[220px]">
                    {item.projectName}
                  </span>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-100">
                    <AlertTriangle className="w-3 h-3" />
                    <span>{item.overdueCount}</span>
                  </span>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      <div className="pt-2 border-t border-[#caf0f8]/40 flex items-center justify-between text-[11px] text-slate-500 font-medium">
        <span>Delivery Risk Monitor</span>
        <span className="text-slate-400">{subtitle}</span>
      </div>
    </div>
  );
};
