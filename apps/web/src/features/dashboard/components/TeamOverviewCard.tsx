import React from 'react';
import { Link } from 'react-router-dom';
import { Users2, ArrowRight, UserCheck, Shield } from 'lucide-react';
import { DashboardEmptyState, DashboardLoadingSkeleton } from './DashboardStates';

export interface TeamOverviewItem {
  id: string;
  name: string;
  leaderName?: string;
  memberCount: number;
  projectCount?: number;
  status?: string;
}

interface TeamOverviewCardProps {
  teams: TeamOverviewItem[];
  title?: string;
  subtitle?: string;
  viewAllHref?: string;
  isLoading?: boolean;
}

export const TeamOverviewCard: React.FC<TeamOverviewCardProps> = ({
  teams,
  title = 'Team Overview',
  subtitle = 'Assigned teams & member allocations',
  viewAllHref = '/teams',
  isLoading = false,
}) => {
  if (isLoading) {
    return <DashboardLoadingSkeleton className="h-[300px]" lines={4} />;
  }

  return (
    <div className="glass-surface rounded-2xl p-6 shadow-xs flex flex-col justify-between h-[300px] border border-[#dbe3dc]">
      <div>
        <div className="flex items-center justify-between pb-3 border-b border-[#dbe3dc]/60">
          <div className="flex items-center gap-2">
            <Users2 className="w-4 h-4 text-[#234d39]" />
            <h3 className="text-sm font-bold text-slate-900">{title}</h3>
          </div>
          {viewAllHref && (
            <Link
              to={viewAllHref}
              className="text-xs font-semibold text-[#234d39] hover:text-[#2f664c] flex items-center gap-1 transition-colors"
            >
              <span>View Teams</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          )}
        </div>

        <div className="divide-y divide-[#dbe3dc]/40 mt-1 max-h-[195px] overflow-y-auto no-scrollbar pr-1">
          {teams.length > 0 ? (
            teams.map((team) => (
              <div key={team.id} className="py-2.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-slate-900 truncate">
                      {team.name}
                    </span>
                    {team.status && (
                      <span className="text-[10px] font-semibold px-1.5 py-0.2 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                        {team.status}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-3 mt-1 text-[11px] text-slate-500 font-medium">
                    {team.leaderName && (
                      <span className="flex items-center gap-1 text-slate-600 truncate">
                        <Shield className="w-3 h-3 text-[#234d39]" />
                        <span>Lead: {team.leaderName}</span>
                      </span>
                    )}
                    <span className="flex items-center gap-1">
                      <UserCheck className="w-3 h-3 text-slate-400" />
                      <span>{team.memberCount} members</span>
                    </span>
                  </div>
                </div>

                {viewAllHref && (
                  <Link
                    to={`${viewAllHref}/${team.id}`}
                    className="px-2.5 py-1 rounded-lg text-[11px] font-semibold text-[#234d39] bg-[#dbe3dc]/40 hover:bg-[#dbe3dc] transition-colors shrink-0"
                  >
                    Details
                  </Link>
                )}
              </div>
            ))
          ) : (
            <DashboardEmptyState
              icon={Users2}
              title="No teams assigned"
              description="Teams assigned to your supervision scope will appear here."
              className="py-10"
            />
          )}
        </div>
      </div>

      <div className="pt-2 border-t border-[#dbe3dc]/40 flex items-center justify-between text-[11px] text-slate-500 font-medium">
        <span>{teams.length} Active {teams.length === 1 ? 'Team' : 'Teams'}</span>
        <span className="text-slate-400">{subtitle}</span>
      </div>
    </div>
  );
};
