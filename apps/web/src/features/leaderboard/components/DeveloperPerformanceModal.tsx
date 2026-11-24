import React from 'react';
import { Dialog } from '@/components/ui/Dialog';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { Award, CheckCircle2, Clock, Mail } from 'lucide-react';
import type { LeaderboardRankItem } from './LeaderboardPodium';
import { Link } from 'react-router-dom';

interface DeveloperPerformanceModalProps {
  developer: LeaderboardRankItem | null;
  isOpen: boolean;
  onClose: () => void;
}

export const DeveloperPerformanceModal: React.FC<DeveloperPerformanceModalProps> = ({
  developer,
  isOpen,
  onClose,
}) => {
  if (!developer) return null;

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      title="Performance Dossier & Standing"
      description={`Ranked standing and deliverable breakdown for ${developer.name}.`}
    >
      <div className="space-y-5 font-sans">
        {/* Header Profile Info */}
        <div className="flex items-center gap-4 p-4 rounded-2xl bg-slate-50 border border-slate-200/80">
          <Avatar name={developer.name} size="lg" />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#0077b6] text-white font-black text-xs">
                #{developer.rank}
              </span>
              <h3 className="font-black text-base text-slate-900 truncate">{developer.name}</h3>
              {developer.isCurrentUser && (
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#caf0f8] text-[#0077b6]">
                  YOU
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 flex items-center gap-1 mt-1 truncate">
              <Mail className="w-3.5 h-3.5 shrink-0" />
              <span>{developer.email}</span>
            </p>
          </div>
        </div>

        {/* Metrics Grid */}
        <div className="grid grid-cols-3 gap-3 text-center">
          <div className="p-3 rounded-2xl bg-amber-50/60 border border-amber-200">
            <Award className="w-4 h-4 text-amber-700 mx-auto mb-1" />
            <span className="text-lg font-black text-slate-900 block">{developer.score}</span>
            <span className="text-[10px] font-bold uppercase tracking-wider text-amber-800">
              Total Points
            </span>
          </div>

          <div className="p-3 rounded-2xl bg-emerald-50/60 border border-emerald-200">
            <CheckCircle2 className="w-4 h-4 text-emerald-700 mx-auto mb-1" />
            <span className="text-lg font-black text-slate-900 block">{developer.completedTasks}</span>
            <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800">
              Verified Deliverables
            </span>
          </div>

          <div className="p-3 rounded-2xl bg-sky-50/60 border border-sky-200">
            <Clock className="w-4 h-4 text-sky-700 mx-auto mb-1" />
            <span className="text-lg font-black text-slate-900 block">{developer.inProgressTasks}</span>
            <span className="text-[10px] font-bold uppercase tracking-wider text-sky-800">
              In-Progress Active
            </span>
          </div>
        </div>

        {/* Scoring Breakdown & Policy */}
        <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2 text-xs text-slate-600">
          <span className="font-bold text-slate-900 block">Scoring Policy & Velocity Rules</span>
          <p className="leading-relaxed text-[11px] text-slate-500">
            Points are awarded upon verified mentor evaluation (+20 base pts) plus priority multipliers (Critical: +30, High: +20, Medium: +10, Low: +5). Active deliverables receive a minor velocity bonus (+5 pts).
          </p>
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between pt-3 border-t border-slate-100">
          <Button variant="ghost" size="sm" onClick={onClose}>
            Close
          </Button>

          <Link to={`/tasks?assigneeId=${developer.userId}`}>
            <Button variant="primary" size="sm" className="text-xs font-bold">
              View Developer Deliverables
            </Button>
          </Link>
        </div>
      </div>
    </Dialog>
  );
};
