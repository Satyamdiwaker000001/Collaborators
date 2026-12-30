import React from 'react';

interface LeaderboardHeaderProps {
  totalRanked: number;
}

export const LeaderboardHeader: React.FC<LeaderboardHeaderProps> = ({ totalRanked }) => {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
      <div>
        <div className="flex items-center gap-3 flex-wrap">
          <h1 className="text-3xl font-normal tracking-[-0.03em] text-[#111111] dark:text-stone-100 leading-tight">
            Leaderboard
          </h1>
          <span className="inline-flex items-center rounded-full bg-white dark:bg-[#161619] border border-black/[0.06] dark:border-white/10 px-3 py-1 text-xs font-medium text-[#6b6b66] dark:text-zinc-300">
            {totalRanked} ranked
          </span>
        </div>
        <p className="text-sm text-[#6b6b66] dark:text-zinc-400 mt-1">
          Verified sprint contributions, delivery velocity, and squad standings.
        </p>
      </div>

      <div className="inline-flex items-center gap-2 text-xs font-medium text-[#3f6212] dark:text-lime-300 bg-[#ecfccb] dark:bg-lime-400/15 border border-[#d9f99d] dark:border-lime-400/20 px-3.5 py-1.5 rounded-full self-start sm:self-auto">
        <span className="h-2 w-2 rounded-full bg-[#49b65b] animate-pulse" />
        <span>Live Tracker Standings</span>
      </div>
    </div>
  );
};
