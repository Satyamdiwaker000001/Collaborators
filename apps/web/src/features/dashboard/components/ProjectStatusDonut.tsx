import React from 'react';
import { PieChart } from 'lucide-react';
import { DashboardEmptyState, DashboardLoadingSkeleton } from './DashboardStates';

export interface ProjectStatusCounts {
  inProgress: number;
  completed: number;
  notStarted: number;
}

interface ProjectStatusDonutProps {
  counts: ProjectStatusCounts;
  title?: string;
  subtitle?: string;
  isLoading?: boolean;
}

export const ProjectStatusDonut: React.FC<ProjectStatusDonutProps> = ({
  counts,
  title = 'Project Status',
  subtitle = 'Portfolio Distribution',
  isLoading = false,
}) => {
  if (isLoading) {
    return <DashboardLoadingSkeleton className="h-[300px]" lines={3} />;
  }

  const inProgress = Math.max(0, counts?.inProgress || 0);
  const completed = Math.max(0, counts?.completed || 0);
  const notStarted = Math.max(0, counts?.notStarted || 0);
  const total = inProgress + completed + notStarted;

  // Compute percentage angles for SVG Donut
  const inProgressPct = total > 0 ? Math.round((inProgress / total) * 100) : 0;
  const completedPct = total > 0 ? Math.round((completed / total) * 100) : 0;
  const notStartedPct = total > 0 ? Math.max(0, 100 - inProgressPct - completedPct) : 0;

  // Circumference for r=38 is 2 * PI * 38 ≈ 238.76
  const circumference = 238.76;
  const inProgressStroke = (inProgressPct / 100) * circumference;
  const completedStroke = (completedPct / 100) * circumference;
  const notStartedStroke = (notStartedPct / 100) * circumference;

  const inProgressOffset = 0;
  const completedOffset = -inProgressStroke;
  const notStartedOffset = -(inProgressStroke + completedStroke);

  return (
    <div className="glass-surface rounded-2xl p-6 shadow-xs flex flex-col justify-between h-[300px] border border-[#caf0f8]">
      <div className="flex items-center justify-between pb-3 border-b border-[#caf0f8]/60">
        <div className="flex items-center gap-2">
          <PieChart className="w-4 h-4 text-[#0077b6]" />
          <h3 className="text-sm font-bold text-slate-900">{title}</h3>
        </div>
        <span className="text-xs font-semibold text-slate-500">
          {subtitle}
        </span>
      </div>

      {total === 0 ? (
        <DashboardEmptyState
          icon={PieChart}
          title="Zero Projects Registered"
          description="Projects registered in the system will display in this status donut."
          className="py-10"
        />
      ) : (
        /* Donut Chart & Legend */
        <div className="flex items-center justify-around gap-4 py-2">
          {/* SVG Donut */}
          <div className="relative flex items-center justify-center shrink-0 w-36 h-36">
            <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
              {/* Background Ring */}
              <circle
                cx="50"
                cy="50"
                r="38"
                fill="transparent"
                stroke="#e2e8f0"
                strokeWidth="12"
              />
              {/* In Progress Segment */}
              {inProgressPct > 0 && (
                <circle
                  cx="50"
                  cy="50"
                  r="38"
                  fill="transparent"
                  stroke="#0077b6"
                  strokeWidth="12"
                  strokeDasharray={`${inProgressStroke} ${circumference}`}
                  strokeDashoffset={inProgressOffset}
                  strokeLinecap="round"
                  className="transition-all duration-500"
                />
              )}
              {/* Completed Segment */}
              {completedPct > 0 && (
                <circle
                  cx="50"
                  cy="50"
                  r="38"
                  fill="transparent"
                  stroke="#10b981"
                  strokeWidth="12"
                  strokeDasharray={`${completedStroke} ${circumference}`}
                  strokeDashoffset={completedOffset}
                  strokeLinecap="round"
                  className="transition-all duration-500"
                />
              )}
              {/* Not Started Segment */}
              {notStartedPct > 0 && (
                <circle
                  cx="50"
                  cy="50"
                  r="38"
                  fill="transparent"
                  stroke="#94a3b8"
                  strokeWidth="12"
                  strokeDasharray={`${notStartedStroke} ${circumference}`}
                  strokeDashoffset={notStartedOffset}
                  strokeLinecap="round"
                  className="transition-all duration-500"
                />
              )}
            </svg>

            {/* Total in Center */}
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="text-2xl font-black text-slate-900 leading-none">
                {total}
              </span>
              <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider mt-0.5">
                Total
              </span>
            </div>
          </div>

          {/* Compact Legend */}
          <div className="space-y-2.5 min-w-[130px]">
            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-[#0077b6] shrink-0" />
                <span className="text-slate-600 font-medium">In Progress</span>
              </div>
              <span className="font-bold text-slate-900">{inProgress}</span>
            </div>

            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-[#10b981] shrink-0" />
                <span className="text-slate-600 font-medium">Completed</span>
              </div>
              <span className="font-bold text-slate-900">{completed}</span>
            </div>

            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-slate-400 shrink-0" />
                <span className="text-slate-600 font-medium">Not Started</span>
              </div>
              <span className="font-bold text-slate-900">{notStarted}</span>
            </div>
          </div>
        </div>
      )}

      <div className="pt-2 border-t border-[#caf0f8]/40 flex items-center justify-between text-[11px] text-slate-500 font-medium">
        <span>Portfolio Reconciled</span>
        <span className="text-slate-400">Total: {total} Projects</span>
      </div>
    </div>
  );
};
