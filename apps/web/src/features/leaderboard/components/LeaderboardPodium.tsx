import React from 'react';
import { Trophy, Award, Medal } from 'lucide-react';
import { Avatar } from '@/components/ui/Avatar';

export interface LeaderboardRankItem {
  userId: string;
  rank: number;
  name: string;
  email: string;
  avatarUrl?: string | null;
  score: number;
  completedTasks: number;
  inProgressTasks: number;
  teamName?: string;
  isCurrentUser?: boolean;
}

interface LeaderboardPodiumProps {
  topThree: LeaderboardRankItem[];
}

export const LeaderboardPodium: React.FC<LeaderboardPodiumProps> = ({ topThree }) => {
  if (topThree.length === 0) return null;

  const first = topThree.find((d) => d.rank === 1);
  const second = topThree.find((d) => d.rank === 2);
  const third = topThree.find((d) => d.rank === 3);

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end pt-4 pb-2">
      {/* 2nd Place */}
      {second ? (
        <div className="flex flex-col items-center p-5 rounded-2xl border border-slate-200 bg-gradient-to-b from-white to-slate-50/70 shadow-xs order-2 md:order-1">
          <div className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-200 text-slate-700 font-black text-xs mb-2">
            #2
          </div>
          <Avatar name={second.name} size="md" className="ring-2 ring-slate-300" />
          <h3 className="font-bold text-sm text-slate-900 mt-2 truncate max-w-full text-center">
            {second.name}
          </h3>
          <span className="text-[11px] text-slate-500">{second.teamName || 'Squad Member'}</span>
          <div className="flex items-center gap-1.5 mt-3 px-3 py-1 rounded-full bg-slate-100 text-slate-800 font-extrabold text-xs">
            <Medal className="w-3.5 h-3.5 text-slate-500" />
            <span>{second.score} pts</span>
          </div>
          <span className="text-[10px] text-slate-400 mt-1">
            {second.completedTasks} completed deliverables
          </span>
        </div>
      ) : (
        <div className="hidden md:block order-2 md:order-1" />
      )}

      {/* 1st Place (Champion) */}
      {first && (
        <div className="flex flex-col items-center p-6 rounded-2xl border-2 border-amber-300 bg-gradient-to-b from-amber-50/60 to-white shadow-md order-1 md:order-2 md:-translate-y-2">
          <div className="flex items-center gap-1 px-3 py-0.5 rounded-full bg-amber-400 text-amber-950 font-black text-xs mb-2 shadow-xs">
            <Trophy className="w-3.5 h-3.5" />
            <span>CHAMPION</span>
          </div>
          <Avatar name={first.name} size="lg" className="ring-4 ring-amber-300" />
          <h3 className="font-black text-base text-slate-900 mt-2 truncate max-w-full text-center">
            {first.name}
          </h3>
          <span className="text-xs font-semibold text-amber-800">
            {first.teamName || 'Squad Member'}
          </span>
          <div className="flex items-center gap-1.5 mt-3 px-4 py-1.5 rounded-full bg-amber-100 text-amber-900 font-black text-sm border border-amber-200">
            <Award className="w-4 h-4 text-amber-600" />
            <span>{first.score} pts</span>
          </div>
          <span className="text-[11px] text-amber-900/70 font-medium mt-1">
            {first.completedTasks} completed deliverables
          </span>
        </div>
      )}

      {/* 3rd Place */}
      {third ? (
        <div className="flex flex-col items-center p-5 rounded-2xl border border-amber-200/80 bg-gradient-to-b from-white to-amber-50/40 shadow-xs order-3">
          <div className="flex h-7 w-7 items-center justify-center rounded-full bg-amber-100 text-amber-800 font-black text-xs mb-2">
            #3
          </div>
          <Avatar name={third.name} size="md" className="ring-2 ring-amber-200" />
          <h3 className="font-bold text-sm text-slate-900 mt-2 truncate max-w-full text-center">
            {third.name}
          </h3>
          <span className="text-[11px] text-slate-500">{third.teamName || 'Squad Member'}</span>
          <div className="flex items-center gap-1.5 mt-3 px-3 py-1 rounded-full bg-amber-50 text-amber-800 font-extrabold text-xs border border-amber-100">
            <Medal className="w-3.5 h-3.5 text-amber-700" />
            <span>{third.score} pts</span>
          </div>
          <span className="text-[10px] text-slate-400 mt-1">
            {third.completedTasks} completed deliverables
          </span>
        </div>
      ) : (
        <div className="hidden md:block order-3" />
      )}
    </div>
  );
};
