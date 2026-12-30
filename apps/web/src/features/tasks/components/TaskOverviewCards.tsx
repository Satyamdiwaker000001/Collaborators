import React from 'react';
import { CheckSquare, Clock, AlertCircle, CheckCircle2 } from 'lucide-react';

interface TaskOverviewCardsProps {
  totalCount: number;
  inProgressCount: number;
  inReviewCount: number;
  completedCount: number;
  overdueCount: number;
  isLoading?: boolean;
}

export const TaskOverviewCards: React.FC<TaskOverviewCardsProps> = ({
  totalCount,
  inProgressCount,
  inReviewCount,
  completedCount,
  overdueCount,
  isLoading = false,
}) => {
  const show = (val: number) => (isLoading ? '—' : val);

  return (
    <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
      <div className="atrium-grad-green rounded-3xl p-5 text-[#111111] flex flex-col justify-between min-h-[120px]">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-[#111111]/75">Total Tasks</span>
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white/60">
            <CheckSquare className="w-3.5 h-3.5" />
          </span>
        </div>
        <p className="atrium-dot-num text-3xl font-bold tracking-tight mt-3">{show(totalCount)}</p>
      </div>

      <div className="rounded-3xl border border-black/[0.05] dark:border-white/10 bg-white dark:bg-[#161619] p-5 flex flex-col justify-between min-h-[120px]">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-[#6b6b66] dark:text-zinc-400">In Progress</span>
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#dbeafe] text-[#1d4ed8] dark:bg-blue-400/15 dark:text-blue-300">
            <Clock className="w-3.5 h-3.5" />
          </span>
        </div>
        <p className="text-3xl font-normal tracking-[-0.03em] text-[#111111] dark:text-stone-100 mt-3">
          {show(inProgressCount)}
        </p>
      </div>

      <div className="rounded-3xl border border-black/[0.05] dark:border-white/10 bg-white dark:bg-[#161619] p-5 flex flex-col justify-between min-h-[120px]">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-[#6b6b66] dark:text-zinc-400">In Review</span>
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#fef3c7] text-[#b45309] dark:bg-amber-400/15 dark:text-amber-300">
            <AlertCircle className="w-3.5 h-3.5" />
          </span>
        </div>
        <p className="text-3xl font-normal tracking-[-0.03em] text-[#111111] dark:text-stone-100 mt-3">
          {show(inReviewCount)}
        </p>
      </div>

      <div className="rounded-3xl border border-black/[0.05] dark:border-white/10 bg-white dark:bg-[#161619] p-5 flex flex-col justify-between min-h-[120px]">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-[#6b6b66] dark:text-zinc-400">Verified</span>
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#ecfccb] text-[#3f6212] dark:bg-lime-400/15 dark:text-lime-300">
            <CheckCircle2 className="w-3.5 h-3.5" />
          </span>
        </div>
        <p className="text-3xl font-normal tracking-[-0.03em] text-[#111111] dark:text-stone-100 mt-3">
          {show(completedCount)}
        </p>
      </div>

      <div className="atrium-grad-orange rounded-3xl p-5 text-white flex flex-col justify-between min-h-[120px] col-span-2 lg:col-span-1">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-white/85">Overdue</span>
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white/25">
            <AlertCircle className="w-3.5 h-3.5" />
          </span>
        </div>
        <p className="atrium-dot-num text-3xl font-bold tracking-tight mt-3">{show(overdueCount)}</p>
      </div>
    </div>
  );
};
