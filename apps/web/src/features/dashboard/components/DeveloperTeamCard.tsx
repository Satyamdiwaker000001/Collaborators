import React from 'react';
import { Link } from 'react-router-dom';
import { Users2, ArrowRight, Shield, User, FolderKanban } from 'lucide-react';
import { DashboardEmptyState, DashboardLoadingSkeleton } from './DashboardStates';

export interface DeveloperTeamContext {
  teamName: string;
  teamId?: string;
  projectName?: string;
  projectId?: string;
  mentorName?: string;
  teamLeaderName?: string;
  peersCount?: number;
}

interface DeveloperTeamCardProps {
  team?: DeveloperTeamContext | null;
  isLoading?: boolean;
}

export const DeveloperTeamCard: React.FC<DeveloperTeamCardProps> = ({
  team,
  isLoading = false,
}) => {
  if (isLoading) {
    return <DashboardLoadingSkeleton className="h-[300px]" lines={4} />;
  }

  return (
    <div className="glass-surface rounded-2xl p-6 shadow-xs flex flex-col justify-between h-[300px] border border-[#caf0f8]">
      <div>
        <div className="flex items-center justify-between pb-3 border-b border-[#caf0f8]/60">
          <div className="flex items-center gap-2">
            <Users2 className="w-4 h-4 text-[#0077b6]" />
            <h3 className="text-sm font-bold text-slate-900">My Team</h3>
          </div>
          {team?.teamId && (
            <Link
              to={`/teams/${team.teamId}`}
              className="text-xs font-semibold text-[#0077b6] hover:text-[#00b4d8] flex items-center gap-1 transition-colors"
            >
              <span>Team Workspace</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          )}
        </div>

        {team ? (
          <div className="mt-3 space-y-3">
            <div className="p-3.5 rounded-xl bg-white/60 border border-[#caf0f8]/70">
              <span className="text-[10px] font-bold text-[#0077b6] uppercase tracking-wider block">
                Assigned Squad
              </span>
              <h4 className="text-sm font-black text-slate-900 mt-0.5">{team.teamName}</h4>
              {team.projectName && (
                <div className="flex items-center gap-1.5 mt-1 text-xs text-slate-600 font-medium">
                  <FolderKanban className="w-3.5 h-3.5 text-slate-400" />
                  <span>Project: {team.projectName}</span>
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 flex items-center gap-2">
                <Shield className="w-4 h-4 text-[#0077b6] shrink-0" />
                <div className="min-w-0">
                  <span className="text-[10px] text-slate-400 font-medium block">Lead</span>
                  <span className="text-xs font-bold text-slate-800 truncate block">
                    {team.teamLeaderName || 'Assigned Lead'}
                  </span>
                </div>
              </div>

              <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 flex items-center gap-2">
                <User className="w-4 h-4 text-emerald-600 shrink-0" />
                <div className="min-w-0">
                  <span className="text-[10px] text-slate-400 font-medium block">Mentor</span>
                  <span className="text-xs font-bold text-slate-800 truncate block">
                    {team.mentorName || 'Assigned Mentor'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <DashboardEmptyState
            icon={Users2}
            title="No team assigned yet"
            description="You will be allocated to a team upon project sprint onboarding."
            className="py-10"
          />
        )}
      </div>

      <div className="pt-2 border-t border-[#caf0f8]/40 flex items-center justify-between text-[11px] text-slate-500 font-medium">
        <span>Team Collaboration</span>
        <span className="text-slate-400">Collaborators Workspace</span>
      </div>
    </div>
  );
};
