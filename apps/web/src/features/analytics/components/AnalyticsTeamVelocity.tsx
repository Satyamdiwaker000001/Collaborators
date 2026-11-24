import React from 'react';
import { Users2, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/Button';

export interface TeamVelocityMetric {
  teamId: string;
  teamName: string;
  totalTasks: number;
  completedTasks: number;
  completionRate: number;
  activeMembers: number;
}

interface AnalyticsTeamVelocityProps {
  teams: TeamVelocityMetric[];
  onSelectTeam?: (team: TeamVelocityMetric) => void;
}

export const AnalyticsTeamVelocity: React.FC<AnalyticsTeamVelocityProps> = ({
  teams,
  onSelectTeam,
}) => {
  return (
    <div className="rounded-2xl border border-[#caf0f8] bg-white p-5 shadow-xs">
      <div className="flex items-center justify-between pb-3 border-b border-slate-100">
        <div className="flex items-center gap-2">
          <Users2 className="w-4 h-4 text-[#0077b6]" />
          <h3 className="text-sm font-bold text-slate-900">Squad Delivery & Velocity</h3>
        </div>
        <span className="text-xs text-slate-500 font-medium">{teams.length} Squads Active</span>
      </div>

      <div className="divide-y divide-slate-100 mt-2">
        {teams.length === 0 ? (
          <div className="py-8 text-center text-xs text-slate-400">
            No team squad velocity records available.
          </div>
        ) : (
          teams.map((t) => (
            <div key={t.teamId} className="py-3.5 space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="font-bold text-xs sm:text-sm text-slate-900 truncate">
                    {t.teamName}
                  </span>
                  <span className="text-[10px] font-semibold text-slate-400">
                    ({t.activeMembers} {t.activeMembers === 1 ? 'dev' : 'devs'})
                  </span>
                </div>

                <div className="flex items-center gap-3 shrink-0 text-xs">
                  <span className="text-slate-500">
                    <strong className="text-slate-900">{t.completedTasks}</strong> / {t.totalTasks} done
                  </span>
                  <span className="font-black text-[#0077b6] w-12 text-right">
                    {t.completionRate}%
                  </span>
                  {onSelectTeam && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => onSelectTeam(t)}
                      className="h-7 px-2 text-[11px] font-bold text-[#0077b6] hover:bg-[#caf0f8]/40"
                    >
                      Details
                      <ArrowRight className="w-3 h-3 ml-1" />
                    </Button>
                  )}
                </div>
              </div>

              {/* Progress Bar */}
              <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                <div
                  style={{ width: `${t.completionRate}%` }}
                  className="h-full rounded-full bg-gradient-to-r from-[#00b4d8] to-[#0077b6] transition-all duration-300"
                />
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
