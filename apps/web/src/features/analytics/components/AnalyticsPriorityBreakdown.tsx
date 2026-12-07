import React from 'react';
import { AlertCircle } from 'lucide-react';

interface PriorityMetric {
  priority: string;
  count: number;
  completed: number;
  rate: number;
  color: string;
  bg: string;
}

interface AnalyticsPriorityBreakdownProps {
  priorities: PriorityMetric[];
}

export const AnalyticsPriorityBreakdown: React.FC<AnalyticsPriorityBreakdownProps> = ({
  priorities,
}) => {
  return (
    <div className="rounded-2xl border border-[#dbe3dc] bg-white p-5 shadow-xs">
      <div className="flex items-center justify-between pb-3 border-b border-slate-100">
        <div className="flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-[#234d39]" />
          <h3 className="text-sm font-bold text-slate-900">Priority Health & Resolution</h3>
        </div>
        <span className="text-xs text-slate-500 font-medium">SLAs by Priority Tier</span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mt-4">
        {priorities.map((p) => (
          <div key={p.priority} className={`p-4 rounded-xl border ${p.bg}`}>
            <div className="flex items-center justify-between">
              <span className={`text-[11px] font-black uppercase tracking-wider ${p.color}`}>
                {p.priority}
              </span>
              <span className="text-xs font-extrabold text-slate-700">{p.count} Total</span>
            </div>

            <div className="mt-3 flex items-baseline justify-between">
              <div>
                <span className="text-xl font-black text-slate-900">{p.completed}</span>
                <span className="text-[10px] text-slate-400 ml-1">resolved</span>
              </div>
              <span className={`text-xs font-black ${p.color}`}>{p.rate}%</span>
            </div>

            <div className="h-1.5 w-full rounded-full bg-white/70 overflow-hidden mt-2.5">
              <div
                style={{ width: `${p.rate}%` }}
                className={`h-full rounded-full bg-current ${p.color}`}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
