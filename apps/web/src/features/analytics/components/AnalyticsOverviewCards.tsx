import React from 'react';
import { BarChart3, CheckCircle2, TrendingUp, AlertTriangle } from 'lucide-react';

interface AnalyticsOverviewCardsProps {
  totalTasks: number;
  completionRate: number;
  inFlightTasks: number;
  overdueTasks: number;
}

export const AnalyticsOverviewCards: React.FC<AnalyticsOverviewCardsProps> = ({
  totalTasks,
  completionRate,
  inFlightTasks,
  overdueTasks,
}) => {
  const cards = [
    {
      title: 'Total Deliverables',
      value: totalTasks,
      label: 'Scoped Sprints & Tasks',
      icon: BarChart3,
      color: 'text-[#234d39]',
      bg: 'bg-[#dbe3dc]/40 border-[#dbe3dc]',
    },
    {
      title: 'Completion Rate',
      value: `${completionRate}%`,
      label: 'Verified & Delivered',
      icon: CheckCircle2,
      color: 'text-emerald-700',
      bg: 'bg-emerald-50/60 border-emerald-100',
    },
    {
      title: 'In Flight Velocity',
      value: inFlightTasks,
      label: 'Active or In Review',
      icon: TrendingUp,
      color: 'text-indigo-700',
      bg: 'bg-indigo-50/60 border-indigo-100',
    },
    {
      title: 'Overdue Bottlenecks',
      value: overdueTasks,
      label: 'Exceeded Target SLA',
      icon: AlertTriangle,
      color: 'text-rose-700',
      bg: 'bg-rose-50/60 border-rose-100',
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {cards.map((c) => {
        const Icon = c.icon;
        return (
          <div
            key={c.title}
            className={`flex flex-col justify-between p-4 rounded-2xl border ${c.bg} transition-all`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                {c.title}
              </span>
              <Icon className={`w-4 h-4 ${c.color}`} />
            </div>
            <div className="mt-3">
              <span className="text-2xl font-black tracking-tight text-slate-900">
                {c.value}
              </span>
              <p className="text-[11px] text-slate-500 font-medium mt-0.5">{c.label}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
};
