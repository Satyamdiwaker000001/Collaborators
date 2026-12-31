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
  const secondary = [
    {
      title: 'Top Score',
      value: `${topScore}`,
      suffix: 'pts',
      label: 'Current leader',
      icon: Award,
      pill: 'bg-[#fef3c7] text-[#b45309] dark:bg-amber-400/15 dark:text-amber-300',
    },
    {
      title: 'Average Score',
      value: `${averageScore}`,
      suffix: 'pts',
      label: 'Cohort average',
      icon: Zap,
      pill: 'bg-[#ede9fe] text-[#6d28d9] dark:bg-violet-400/15 dark:text-violet-300',
    },
    {
      title: 'Verified Tasks',
      value: `${totalCompletedTasks}`,
      suffix: '',
      label: 'Completed deliverables',
      icon: CheckCircle2,
      pill: 'bg-[#ecfccb] text-[#3f6212] dark:bg-lime-400/15 dark:text-lime-300',
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      <div className="atrium-grad-violet rounded-3xl p-5 text-[#111111] flex flex-col justify-between min-h-[124px]">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-[#111111]/85">Ranked</span>
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white/25">
            <Trophy className="w-3.5 h-3.5" />
          </span>
        </div>
        <div>
          <p className="atrium-dot-num text-3xl font-bold tracking-tight mt-2 text-[#111111]">{rankedCount}</p>
          <p className="text-[11px] font-medium text-[#111111]/75 mt-0.5">Active contributors</p>
        </div>
      </div>

      {secondary.map((c) => {
        const Icon = c.icon;
        return (
          <div
            key={c.title}
            className="rounded-3xl border border-black/[0.05] dark:border-white/10 bg-white dark:bg-[#161619] p-5 flex flex-col justify-between min-h-[124px]"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#6b6b66] dark:text-zinc-400">{c.title}</span>
              <span className={`flex h-7 w-7 items-center justify-center rounded-full ${c.pill}`}>
                <Icon className="w-3.5 h-3.5" />
              </span>
            </div>
            <div>
              <p className="text-3xl font-normal tracking-[-0.03em] text-[#111111] dark:text-stone-100 mt-2">
                {c.value}
                {c.suffix && (
                  <span className="text-sm font-normal text-[#6b6b66] dark:text-zinc-400 ml-1">
                    {c.suffix}
                  </span>
                )}
              </p>
              <p className="text-[11px] text-[#6b6b66] dark:text-zinc-400 mt-0.5">{c.label}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
};
