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
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end pt-2">
      {/* 2nd Place */}
      {second ? (
        <div className="flex flex-col items-center p-6 rounded-3xl border border-black/[0.05] bg-white shadow-[0_2px_12px_-4px_rgba(17,17,17,0.05)] order-2 md:order-1">
          <span className="inline-flex items-center justify-center rounded-full bg-[#f2f2f0] px-3 py-0.5 text-[11px] font-medium text-[#111111] mb-3">
            #2
          </span>
          <Avatar name={second.name} src={second.avatarUrl || undefined} size="md" />
          <h3 className="font-medium text-sm tracking-[-0.01em] text-[#111111] mt-3 truncate max-w-full text-center">
            {second.name}
          </h3>
          <span className="text-[11px] text-[#6b6b66] mt-0.5">
            {second.teamName || 'Squad Member'}
          </span>
          <div className="flex items-center gap-1.5 mt-4 px-3.5 py-1 rounded-full bg-[#f2f2f0] text-[#111111] font-mono text-xs font-medium tabular-nums">
            <Medal className="w-3.5 h-3.5 text-[#6b6b66]" />
            <span>{second.score} pts</span>
          </div>
          <span className="text-[11px] text-[#8c8c85] mt-1.5">
            {second.completedTasks} verified tasks
          </span>
        </div>
      ) : (
        <div className="hidden md:block order-2 md:order-1" />
      )}

      {/* 1st Place (Champion) */}
      {first && (
        <div className="atrium-grad-green flex flex-col items-center p-7 rounded-3xl text-[#111111] shadow-[0_14px_34px_-16px_rgba(71,185,92,0.55)] order-1 md:order-2 md:-translate-y-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#111111] text-white text-[10px] font-medium tracking-wide uppercase mb-3">
            <Trophy className="w-3 h-3" />
            Champion
          </span>
          <Avatar name={first.name} src={first.avatarUrl || undefined} size="lg" className="ring-4 ring-white/70" />
          <h3 className="font-medium text-base tracking-[-0.02em] text-[#111111] mt-3 truncate max-w-full text-center">
            {first.name}
          </h3>
          <span className="text-xs text-[#111111]/70 mt-0.5">
            {first.teamName || 'Squad Member'}
          </span>
          <div className="flex items-center gap-1.5 mt-4 px-4 py-1.5 rounded-full bg-white/80 text-[#111111] atrium-dot-num text-sm font-bold tabular-nums">
            <Award className="w-4 h-4 text-[#3f6212]" />
            <span>{first.score} pts</span>
          </div>
          <span className="text-[11px] text-[#111111]/70 mt-1.5">
            {first.completedTasks} verified tasks
          </span>
        </div>
      )}

      {/* 3rd Place */}
      {third ? (
        <div className="flex flex-col items-center p-6 rounded-3xl border border-black/[0.05] bg-white shadow-[0_2px_12px_-4px_rgba(17,17,17,0.05)] order-3">
          <span className="inline-flex items-center justify-center rounded-full bg-[#fef3c7] px-3 py-0.5 text-[11px] font-medium text-[#b45309] mb-3">
            #3
          </span>
          <Avatar name={third.name} src={third.avatarUrl || undefined} size="md" />
          <h3 className="font-medium text-sm tracking-[-0.01em] text-[#111111] mt-3 truncate max-w-full text-center">
            {third.name}
          </h3>
          <span className="text-[11px] text-[#6b6b66] mt-0.5">
            {third.teamName || 'Squad Member'}
          </span>
          <div className="flex items-center gap-1.5 mt-4 px-3.5 py-1 rounded-full bg-[#fef3c7]/80 text-[#b45309] font-mono text-xs font-medium tabular-nums">
            <Medal className="w-3.5 h-3.5" />
            <span>{third.score} pts</span>
          </div>
          <span className="text-[11px] text-[#8c8c85] mt-1.5">
            {third.completedTasks} verified tasks
          </span>
        </div>
      ) : (
        <div className="hidden md:block order-3" />
      )}
    </div>
  );
};
