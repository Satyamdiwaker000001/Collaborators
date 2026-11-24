import React from 'react';
import { Dialog } from '@/components/ui/Dialog';
import { Button } from '@/components/ui/Button';
import { Users2, CheckCircle2, Clock, FolderGit2 } from 'lucide-react';
import type { TeamVelocityMetric } from './AnalyticsTeamVelocity';
import { Link } from 'react-router-dom';

interface TeamVelocityDrilldownModalProps {
  team: TeamVelocityMetric | null;
  isOpen: boolean;
  onClose: () => void;
}

export const TeamVelocityDrilldownModal: React.FC<TeamVelocityDrilldownModalProps> = ({
  team,
  isOpen,
  onClose,
}) => {
  if (!team) return null;

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      title="Squad Delivery & Velocity Telemetry"
      description={`Operational delivery performance metrics for ${team.teamName}.`}
    >
      <div className="space-y-5 font-sans">
        {/* Header Block */}
        <div className="flex items-center justify-between p-4 rounded-2xl bg-slate-50 border border-slate-200/80">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#caf0f8] text-[#0077b6] font-black text-sm">
              <Users2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-black text-sm text-slate-900">{team.teamName}</h3>
              <span className="text-xs text-slate-500">{team.activeMembers} Allocated Developers</span>
            </div>
          </div>
          <span className="text-sm font-black text-[#0077b6] bg-white px-3 py-1 rounded-xl border border-[#caf0f8]">
            {team.completionRate}% Velocity
          </span>
        </div>

        {/* Deliverables Breakdown */}
        <div className="grid grid-cols-2 gap-3 text-center">
          <div className="p-3.5 rounded-2xl bg-emerald-50/60 border border-emerald-200">
            <CheckCircle2 className="w-4 h-4 text-emerald-700 mx-auto mb-1" />
            <span className="text-xl font-black text-slate-900 block">{team.completedTasks}</span>
            <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800">
              Completed Deliverables
            </span>
          </div>

          <div className="p-3.5 rounded-2xl bg-sky-50/60 border border-sky-200">
            <Clock className="w-4 h-4 text-sky-700 mx-auto mb-1" />
            <span className="text-xl font-black text-slate-900 block">
              {team.totalTasks - team.completedTasks}
            </span>
            <span className="text-[10px] font-bold uppercase tracking-wider text-sky-800">
              In-Flight / Queued
            </span>
          </div>
        </div>

        {/* Informational Guidance */}
        <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-600 leading-relaxed">
          <span className="font-bold text-slate-900 block mb-1">Telemetry Integrity Notice</span>
          Velocity percentage is calculated from verified task completions against total scoped deliverables within this squad boundary.
        </div>

        {/* Actions */}
        <div className="flex items-center justify-between pt-3 border-t border-slate-100">
          <Button variant="ghost" size="sm" onClick={onClose}>
            Close
          </Button>

          <Link to={`/teams/${team.teamId}`}>
            <Button variant="primary" size="sm" className="text-xs font-bold">
              <FolderGit2 className="w-3.5 h-3.5 mr-1.5" />
              Manage Squad Workspace
            </Button>
          </Link>
        </div>
      </div>
    </Dialog>
  );
};
