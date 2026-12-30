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
    <div className="group relative rounded-3xl border border-black/[0.05] bg-white p-5 transition-all duration-200 hover:border-black/[0.14] hover:shadow-[0_10px_28px_-14px_rgba(17,17,17,0.12)]">
      {/* Desktop Row */}
      <div className="hidden lg:flex items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 min-w-[300px] max-w-[420px]">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#111111] text-white font-medium text-sm">
            {team.name.charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <Link
                to={`/teams/${team.id}`}
                className="font-medium text-sm tracking-[-0.01em] text-[#111111] hover:underline truncate block"
              >
                {team.name}
              </Link>
              <span className="font-mono text-[10px] font-medium text-[#6b6b66] bg-[#f2f2f0] px-2.5 py-0.5 rounded-full shrink-0">
                {team.code || 'NO-CODE'}
              </span>
            </div>
            {team.description ? (
              <p className="text-xs text-[#6b6b66] truncate mt-0.5 max-w-sm">
                {team.description}
              </p>
            ) : (
              <p className="text-xs text-[#8c8c85] mt-0.5">No squad description provided</p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-5 shrink-0">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#dbeafe]/60 px-3 py-1 text-xs">
            <Users className="w-3.5 h-3.5 text-[#1d4ed8]" />
            <span className="font-medium text-[#111111]">{memberCount}</span>
            <span className="text-[11px] text-[#1d4ed8]/80">
              {memberCount === 1 ? 'Dev' : 'Devs'}
            </span>
          </div>

          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#ede9fe]/70 px-3 py-1 text-xs">
            <ShieldCheck className="w-3.5 h-3.5 text-[#6d28d9]" />
            <span className="font-medium text-[#111111]">{mentorCount}</span>
            <span className="text-[11px] text-[#6d28d9]/80">
              {mentorCount === 1 ? 'Mentor' : 'Mentors'}
            </span>
          </div>

          <div className="flex items-center gap-1.5 text-[11px] text-[#8c8c85]">
            <Calendar className="w-3.5 h-3.5" />
            <span>{createdDate}</span>
          </div>
        </div>

        <div className="shrink-0 w-24 text-center">
          <TeamStatusBadge status={team.status} />
        </div>

        <div className="flex items-center justify-end gap-2 shrink-0">
          <Link to={`/teams/${team.id}`}>
            <Button variant="outline" size="sm" icon={<Eye className="w-3.5 h-3.5" />}>
              Manage
            </Button>
          </Link>

          {isAdmin && team.status !== TeamStatuses.ARCHIVED && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onArchive(team.id)}
              disabled={isArchiving}
              className="text-[#be123c] hover:bg-[#ffe4e6]/70 hover:text-[#be123c]"
              title="Archive Team"
            >
              <Archive className="w-3.5 h-3.5" />
            </Button>
          )}
        </div>
      </div>

      {/* Mobile / Tablet Card */}
      <div className="flex flex-col gap-3 lg:hidden">
        <div className="flex items-start justify-between gap-2.5">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#111111] text-white font-medium text-xs">
              {team.name.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0">
              <Link
                to={`/teams/${team.id}`}
                className="font-medium text-sm text-[#111111] block truncate"
              >
                {team.name}
              </Link>
              <span className="font-mono text-[10px] font-medium text-[#6b6b66] bg-[#f2f2f0] px-2 py-0.5 rounded-full inline-block mt-0.5">
                {team.code || 'NO-CODE'}
              </span>
            </div>
          </div>
          <TeamStatusBadge status={team.status} />
        </div>

        {team.description ? (
          <p className="text-xs text-[#6b6b66] line-clamp-2">{team.description}</p>
        ) : (
          <p className="text-xs text-[#8c8c85]">No squad description provided</p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-black/[0.05] text-xs">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-[#dbeafe]/60 px-2.5 py-0.5 text-[11px] text-[#1d4ed8]">
              <Users className="w-3 h-3" /> {memberCount}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#ede9fe]/70 px-2.5 py-0.5 text-[11px] text-[#6d28d9]">
              <ShieldCheck className="w-3 h-3" /> {mentorCount}
            </span>
          </div>
          <span className="text-[11px] text-[#8c8c85] flex items-center gap-1">
            <Calendar className="w-3 h-3" />
            {createdDate}
          </span>
        </div>

        <div className="flex items-center justify-end gap-2 pt-2">
          <Link to={`/teams/${team.id}`} className="flex-1 sm:flex-initial">
            <Button variant="outline" size="sm" className="w-full" icon={<Eye className="w-3.5 h-3.5" />}>
              Manage Squad
            </Button>
          </Link>
          {isAdmin && team.status !== TeamStatuses.ARCHIVED && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onArchive(team.id)}
              disabled={isArchiving}
              className="text-[#be123c] hover:bg-[#ffe4e6]/70"
            >
              <Archive className="w-3.5 h-3.5" />
              Archive
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};
