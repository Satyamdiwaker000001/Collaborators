import React from 'react';
import { Trophy, Award, Zap, CheckCircle2 } from 'lucide-react';

interface LeaderboardOverviewCardsProps {
  rankedCount: number;
  topScore: number;
  averageScore: number;
  totalCompletedTasks: number;
}

export const LeaderboardOverviewCards: React.FC<LeaderboardOverviewCardsProps> = ({
  rankedCount,
  topScore,
  averageScore,
  totalCompletedTasks,
}) => {
  const cards = [
    {
      title: 'Ranked Contributors',
      value: rankedCount,
      label: 'Active Developers with Points',
      icon: Trophy,
      color: 'text-[#0077b6]',
      bg: 'bg-[#caf0f8]/40 border-[#caf0f8]',
    },
    {
      title: 'Top Score',
      value: `${topScore} pts`,
      label: 'Leaderboard Pioneer',
      icon: Award,
      color: 'text-amber-700',
      bg: 'bg-amber-50/60 border-amber-100',
    },
    {
      title: 'Average Score',
      value: `${averageScore} pts`,
      label: 'Cohort Average Velocity',
      icon: Zap,
      color: 'text-indigo-700',
      bg: 'bg-indigo-50/60 border-indigo-100',
    },
    {
      title: 'Completed Deliverables',
      value: totalCompletedTasks,
      label: 'Verified Task Completions',
      icon: CheckCircle2,
      color: 'text-emerald-700',
      bg: 'bg-emerald-50/60 border-emerald-100',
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
