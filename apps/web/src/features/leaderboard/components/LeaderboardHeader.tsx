import React from 'react';
import { Trophy } from 'lucide-react';

interface LeaderboardHeaderProps {
  totalRanked: number;
}

export const LeaderboardHeader: React.FC<LeaderboardHeaderProps> = ({ totalRanked }) => {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-2 border-b border-[#dbe3dc]/50">
      <div>
        <div className="flex items-center gap-2.5">
          <div className="p-1.5 rounded-lg bg-[#dbe3dc] text-[#234d39]">
            <Trophy className="w-5 h-5" />
          </div>
          <h1 className="text-2xl font-black tracking-tight text-slate-900">
            Developer Leaderboard
          </h1>
          <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#dbe3dc] text-[#234d39]">
            {totalRanked} Ranked
          </span>
        </div>
        <p className="text-xs text-slate-500 font-medium mt-1">
          Performance recognition, verified sprint contributions, deliverable achievements, and squad velocity standings.
        </p>
      </div>

      <div className="flex items-center gap-2 text-xs font-semibold text-slate-600 bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-200/80">
        <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
        <span>Scored by Delivery Velocity & Priority</span>
      </div>
    </div>
  );
};
