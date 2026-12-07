import React from 'react';
import { Award, TrendingUp } from 'lucide-react';
import { DashboardEmptyState, DashboardLoadingSkeleton, DashboardUnavailableState } from './DashboardStates';

export interface PerformanceMetricItem {
  label: string;
  value: string | number;
  subtext?: string;
}

interface PerformanceCardProps {
  title?: string;
  metrics?: PerformanceMetricItem[];
  isUnavailable?: boolean;
  unavailableReason?: string;
  isLoading?: boolean;
}

export const PerformanceCard: React.FC<PerformanceCardProps> = ({
  title = 'Performance & Contribution',
  metrics = [],
  isUnavailable = false,
  unavailableReason = 'Verified automated telemetry and contributor metrics are awaiting leaderboard aggregation.',
  isLoading = false,
}) => {
  if (isLoading) {
    return <DashboardLoadingSkeleton className="h-[300px]" lines={3} />;
  }

  return (
    <div className="glass-surface rounded-2xl p-6 shadow-xs flex flex-col justify-between h-[300px] border border-[#dbe3dc]">
      <div>
        <div className="flex items-center justify-between pb-3 border-b border-[#dbe3dc]/60">
          <div className="flex items-center gap-2">
            <Award className="w-4 h-4 text-[#234d39]" />
            <h3 className="text-sm font-bold text-slate-900">{title}</h3>
          </div>
          <span className="text-xs font-semibold text-slate-500">Verified Metrics</span>
        </div>

        <div className="mt-3">
          {isUnavailable ? (
            <DashboardUnavailableState
              title="Telemetry Engine Ready"
              reason={unavailableReason}
              className="py-6"
            />
          ) : metrics.length > 0 ? (
            <div className="grid grid-cols-2 gap-3 mt-2">
              {metrics.map((m, idx) => (
                <div
                  key={idx}
                  className="p-3.5 rounded-xl bg-white/60 border border-[#dbe3dc]/70 flex flex-col justify-between"
                >
                  <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide">
                    {m.label}
                  </span>
                  <div className="text-xl font-black text-slate-900 mt-1">{m.value}</div>
                  {m.subtext && (
                    <span className="text-[10px] text-slate-400 mt-0.5">{m.subtext}</span>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <DashboardEmptyState
              icon={TrendingUp}
              title="No performance logs yet"
              description="Completed milestones, code reviews, and tasks will reflect in your performance scores."
              className="py-10"
            />
          )}
        </div>
      </div>

      <div className="pt-2 border-t border-[#dbe3dc]/40 flex items-center justify-between text-[11px] text-slate-500 font-medium">
        <span>Verified System Activity</span>
        <span className="text-slate-400">Strictly Non-Fabricated Data</span>
      </div>
    </div>
  );
};
