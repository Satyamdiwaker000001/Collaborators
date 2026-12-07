import React from 'react';
import { Award, CheckCircle2, Clock, Eye } from 'lucide-react';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import type { LeaderboardRankItem } from './LeaderboardPodium';

interface LeaderboardTableProps {
  items: LeaderboardRankItem[];
  onSelectDeveloper?: (dev: LeaderboardRankItem) => void;
}

export const LeaderboardTable: React.FC<LeaderboardTableProps> = ({
  items,
  onSelectDeveloper,
}) => {
  return (
    <div className="rounded-2xl border border-[#dbe3dc] bg-white shadow-xs overflow-hidden">
      <div className="p-4 bg-[#dbe3dc]/20 border-b border-[#dbe3dc]/60 flex items-center justify-between">
        <h3 className="text-sm font-bold text-slate-900">Ranked Contributor Standings</h3>
        <span className="text-xs text-slate-500 font-medium">
          {items.length} {items.length === 1 ? 'Engineer' : 'Engineers'} Evaluated
        </span>
      </div>

      <div className="divide-y divide-slate-100">
        {items.map((item) => {
          const rankColor =
            item.rank === 1
              ? 'bg-amber-100 text-amber-900 border-amber-300'
              : item.rank === 2
                ? 'bg-slate-200 text-slate-700 border-slate-300'
                : item.rank === 3
                  ? 'bg-amber-50 text-amber-800 border-amber-200'
                  : 'bg-slate-100 text-slate-600 border-slate-200';

          return (
            <div
              key={item.userId}
              className={`flex items-center justify-between p-3.5 sm:p-4 transition-colors hover:bg-slate-50/70 ${
                item.isCurrentUser ? 'bg-sky-50/40 border-l-4 border-l-[#234d39]' : ''
              }`}
            >
              {/* Left: Rank & Contributor Info */}
              <div className="flex items-center gap-3 sm:gap-4 min-w-0">
                <span
                  className={`flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-xl text-xs font-black border shrink-0 ${rankColor}`}
                >
                  #{item.rank}
                </span>

                <Avatar name={item.name} size="sm" />

                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-xs sm:text-sm text-slate-900 truncate">
                      {item.name}
                    </span>
                    {item.isCurrentUser && (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#dbe3dc] text-[#234d39]">
                        YOU
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 text-[11px] text-slate-400 mt-0.5">
                    <span className="truncate">{item.email}</span>
                    {item.teamName && (
                      <>
                        <span>•</span>
                        <span className="text-slate-500 font-medium truncate">{item.teamName}</span>
                      </>
                    )}
                  </div>
                </div>
              </div>

              {/* Right: Metrics & Score */}
              <div className="flex items-center gap-3 sm:gap-6 shrink-0">
                <div className="hidden sm:flex items-center gap-3 text-xs text-slate-500">
                  <div className="flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    <span className="font-bold text-slate-800">{item.completedTasks}</span>
                    <span className="text-[10px] text-slate-400">done</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-amber-500" />
                    <span className="font-bold text-slate-800">{item.inProgressTasks}</span>
                    <span className="text-[10px] text-slate-400">in-progress</span>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 px-3 py-1 rounded-xl bg-[#dbe3dc]/50 text-[#234d39] font-black text-xs sm:text-sm border border-[#b7c9bd]/60">
                  <Award className="w-4 h-4 text-[#234d39]" />
                  <span>{item.score} pts</span>
                </div>

                {onSelectDeveloper && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => onSelectDeveloper(item)}
                    className="h-8 px-2 text-xs text-[#234d39] hover:bg-[#dbe3dc]/30"
                    title="View Performance Dossier"
                  >
                    <Eye className="w-3.5 h-3.5" />
                  </Button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
