import React from 'react';
import { Link } from 'react-router-dom';
import { Trophy, ArrowRight, Award, UserCheck } from 'lucide-react';
import { DashboardEmptyState, DashboardLoadingSkeleton } from './DashboardStates';

export interface DeveloperLeaderboardItem {
  rank: number;
  developerName: string;
  score: number;
  metricLabel?: string;
}

interface DeveloperLeaderboardProps {
  developers: DeveloperLeaderboardItem[];
  title?: string;
  viewAllHref?: string;
  isLoading?: boolean;
}

export const DeveloperLeaderboard: React.FC<DeveloperLeaderboardProps> = ({
  developers,
  title = 'Developer Leaderboard',
  viewAllHref = '/leaderboard',
  isLoading = false,
}) => {
  if (isLoading) {
    return <DashboardLoadingSkeleton className="h-[300px]" lines={4} />;
  }

  const getRankBadge = (rank: number) => {
    if (rank === 1) return 'bg-amber-100 text-amber-800 border-amber-200';
    if (rank === 2) return 'bg-slate-200 text-slate-700 border-slate-300';
    if (rank === 3) return 'bg-amber-50 text-amber-900 border-amber-200';
    return 'bg-[#dbe3dc]/50 text-[#234d39] border-[#b7c9bd]';
  };

  return (
    <div className="glass-surface rounded-2xl p-6 shadow-xs flex flex-col justify-between h-[300px] border border-[#dbe3dc]">
      <div>
        <div className="flex items-center justify-between pb-3 border-b border-[#dbe3dc]/60">
          <div className="flex items-center gap-2">
            <Trophy className="w-4 h-4 text-[#234d39]" />
            <h3 className="text-sm font-bold text-slate-900">{title}</h3>
          </div>
          {viewAllHref && (
            <Link
              to={viewAllHref}
              className="text-xs font-semibold text-[#234d39] hover:text-[#2f664c] flex items-center gap-1 transition-colors"
            >
              <span>View Leaderboard</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          )}
        </div>

        {/* Ranked Developers List */}
        <div className="divide-y divide-[#dbe3dc]/40 mt-1 max-h-[195px] overflow-y-auto no-scrollbar pr-1">
          {developers.length > 0 ? (
            developers.slice(0, 5).map((dev) => (
              <div key={dev.rank} className="py-2.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={`flex h-6 w-6 items-center justify-center rounded-lg text-xs font-bold border shrink-0 ${getRankBadge(
                      dev.rank,
                    )}`}
                  >
                    #{dev.rank}
                  </span>
                  <div className="truncate">
                    <span className="text-xs font-bold text-slate-800 truncate block">
                      {dev.developerName}
                    </span>
                    <span className="text-[10px] text-slate-400 font-medium">
                      {dev.metricLabel || 'Verified Contributor'}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <Award className="w-3.5 h-3.5 text-[#234d39]" />
                  <span className="text-xs font-extrabold text-[#234d39]">
                    {dev.score} pts
                  </span>
                </div>
              </div>
            ))
          ) : (
            <DashboardEmptyState
              icon={UserCheck}
              title="No ranked developers"
              description="Completed tasks and peer reviews establish contributor points."
              className="py-10"
            />
          )}
        </div>
      </div>

      <div className="pt-2 border-t border-[#dbe3dc]/40 flex items-center justify-between text-[11px] text-slate-500 font-medium">
        <span>Verified Performance Ranking</span>
        <span className="text-slate-400">Collaborators Points Engine</span>
      </div>
    </div>
  );
};
