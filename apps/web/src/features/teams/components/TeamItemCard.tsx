import React from 'react';
import { Link } from 'react-router-dom';
import { Eye, Archive, Users, ShieldCheck, Calendar } from 'lucide-react';
import { TeamStatuses, type TeamItem } from '@/types';
import { Button } from '@/components/ui/Button';
import { TeamStatusBadge } from './TeamStatusBadge';

interface TeamItemCardProps {
  team: TeamItem;
  isAdmin: boolean;
  onArchive: (teamId: string) => void;
  isArchiving?: boolean;
}

export const TeamItemCard: React.FC<TeamItemCardProps> = ({
  team,
  isAdmin,
  onArchive,
  isArchiving = false,
}) => {
  const memberCount = team.activeMemberCount ?? 0;
  const mentorCount = team.activeMentorCount ?? 0;
  const createdDate = new Date(team.createdAt).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });

  return (
    <div className="group relative rounded-xl border border-slate-200/80 bg-white p-4 transition-all duration-200 hover:border-[#90e0ef] hover:shadow-sm">
      {/* =========================================================================
          DESKTOP PRESENTATION (Row Layout)
      ========================================================================== */}
      <div className="hidden lg:flex items-center justify-between gap-4">
        {/* Left: Identity & Info */}
        <div className="flex items-center gap-3.5 min-w-[320px] max-w-[420px]">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#0077b6] to-[#03045e] text-white font-black text-sm shadow-xs">
            {team.name.charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <Link
                to={`/teams/${team.id}`}
                className="font-bold text-sm text-slate-900 group-hover:text-[#0077b6] transition-colors truncate block"
              >
                {team.name}
              </Link>
              <span className="font-mono text-[11px] font-bold text-slate-600 bg-slate-100 border border-slate-200/80 px-2 py-0.5 rounded shrink-0">
                {team.code || 'NO-CODE'}
              </span>
            </div>
            {team.description ? (
              <p className="text-xs text-slate-500 truncate mt-0.5 max-w-sm">
                {team.description}
              </p>
            ) : (
              <p className="text-xs text-slate-400 italic mt-0.5">No squad description provided</p>
            )}
          </div>
        </div>

        {/* Center-Left: Allocations (Developers & Mentors) */}
        <div className="flex items-center gap-6 shrink-0">
          <div className="flex items-center gap-1.5 text-xs text-slate-600">
            <Users className="w-3.5 h-3.5 text-sky-600" />
            <span className="font-bold text-slate-900">{memberCount}</span>
            <span className="text-[11px] text-slate-400">
              {memberCount === 1 ? 'Dev' : 'Devs'}
            </span>
          </div>

          <div className="flex items-center gap-1.5 text-xs text-slate-600">
            <ShieldCheck className="w-3.5 h-3.5 text-indigo-600" />
            <span className="font-bold text-slate-900">{mentorCount}</span>
            <span className="text-[11px] text-slate-400">
              {mentorCount === 1 ? 'Mentor' : 'Mentors'}
            </span>
          </div>

          <div className="flex items-center gap-1.5 text-xs text-slate-400">
            <Calendar className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-[11px]">{createdDate}</span>
          </div>
        </div>

        {/* Center-Right: Status */}
        <div className="shrink-0 w-28 text-center">
          <TeamStatusBadge status={team.status} />
        </div>

        {/* Right: Actions */}
        <div className="flex items-center justify-end gap-2 shrink-0">
          <Link to={`/teams/${team.id}`}>
            <Button
              variant="outline"
              size="sm"
              className="h-8 px-2.5 text-xs font-semibold hover:border-[#0077b6] hover:text-[#0077b6]"
            >
              <Eye className="w-3.5 h-3.5 mr-1" />
              Manage
            </Button>
          </Link>

          {isAdmin && team.status !== TeamStatuses.ARCHIVED && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onArchive(team.id)}
              disabled={isArchiving}
              className="h-8 px-2 text-xs text-rose-600 hover:text-rose-700 hover:bg-rose-50"
              title="Archive Team"
            >
              <Archive className="w-3.5 h-3.5 mr-1" />
              Archive
            </Button>
          )}
        </div>
      </div>

      {/* =========================================================================
          MOBILE / TABLET PRESENTATION (Stacked Card Layout)
      ========================================================================== */}
      <div className="flex flex-col gap-3 lg:hidden">
        {/* Top Header */}
        <div className="flex items-start justify-between gap-2.5">
          <div className="flex items-start gap-3 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#0077b6] to-[#03045e] text-white font-black text-xs shadow-xs mt-0.5">
              {team.name.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0">
              <Link
                to={`/teams/${team.id}`}
                className="font-bold text-sm text-slate-900 group-hover:text-[#0077b6] transition-colors block truncate"
              >
                {team.name}
              </Link>
              <span className="font-mono text-[10px] font-bold text-slate-600 bg-slate-100 border border-slate-200/80 px-1.5 py-0.5 rounded inline-block mt-0.5">
                {team.code || 'NO-CODE'}
              </span>
            </div>
          </div>
          <TeamStatusBadge status={team.status} />
        </div>

        {/* Description */}
        {team.description ? (
          <p className="text-xs text-slate-500 line-clamp-2">{team.description}</p>
        ) : (
          <p className="text-xs text-slate-400 italic">No squad description provided</p>
        )}

        {/* Allocations & Created Date */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 text-xs">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1 text-slate-600">
              <Users className="w-3.5 h-3.5 text-sky-600" />
              <span className="font-bold text-slate-900">{memberCount}</span>
              <span className="text-[10px] text-slate-400">Devs</span>
            </div>
            <div className="flex items-center gap-1 text-slate-600">
              <ShieldCheck className="w-3.5 h-3.5 text-indigo-600" />
              <span className="font-bold text-slate-900">{mentorCount}</span>
              <span className="text-[10px] text-slate-400">Mentors</span>
            </div>
          </div>
          <span className="text-[10px] text-slate-400 flex items-center gap-1">
            <Calendar className="w-3 h-3" />
            {createdDate}
          </span>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
          <Link to={`/teams/${team.id}`} className="flex-1 sm:flex-initial">
            <Button
              variant="outline"
              size="sm"
              className="w-full text-xs font-semibold hover:border-[#0077b6] hover:text-[#0077b6]"
            >
              <Eye className="w-3.5 h-3.5 mr-1" />
              Manage Squad
            </Button>
          </Link>
          {isAdmin && team.status !== TeamStatuses.ARCHIVED && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onArchive(team.id)}
              disabled={isArchiving}
              className="text-xs text-rose-600 hover:text-rose-700 hover:bg-rose-50"
            >
              <Archive className="w-3.5 h-3.5 mr-1" />
              Archive
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};
