import React from 'react';

interface StatusDistributionItem {
  status: string;
  count: number;
  percentage: number;
  color: string;
  bg: string;
}

interface AnalyticsStatusChartProps {
  distribution: StatusDistributionItem[];
  totalTasks: number;
}

export const AnalyticsStatusChart: React.FC<AnalyticsStatusChartProps> = ({
  distribution,
  totalTasks,
}) => {
  return (
    <div className="rounded-2xl border border-[#caf0f8] bg-white p-5 shadow-xs flex flex-col justify-between">
      <div>
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <h3 className="text-sm font-bold text-slate-900">Deliverable Status Distribution</h3>
          <span className="text-xs font-semibold text-slate-500">{totalTasks} Total Tasks</span>
        </div>

        {/* Stacked Percentage Bar */}
        <div className="mt-4">
          <div className="h-4 w-full rounded-full bg-slate-100 overflow-hidden flex">
            {distribution.map((d) => (
              <div
                key={d.status}
                style={{ width: `${d.percentage}%` }}
                className={`${d.bg} transition-all duration-300`}
                title={`${d.status}: ${d.count} (${d.percentage}%)`}
              />
            ))}
          </div>
        </div>

        {/* Legend & Breakdown */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-5">
          {distribution.map((d) => (
            <div key={d.status} className="p-2.5 rounded-xl border border-slate-100 bg-slate-50/50">
              <div className="flex items-center gap-1.5 mb-1">
                <span className={`h-2.5 w-2.5 rounded-full ${d.bg}`} />
                <span className="text-[11px] font-bold text-slate-700">{d.status}</span>
              </div>
              <div className="flex items-baseline justify-between">
                <span className="text-sm font-black text-slate-900">{d.count}</span>
                <span className="text-[10px] font-semibold text-slate-400">{d.percentage}%</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="pt-4 mt-4 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
        <span>Delivery Lifecycle Integrity</span>
        <span>Standard ISO SLA</span>
      </div>
    </div>
  );
};
