import React from 'react';
import { UserPlus, Users } from 'lucide-react';
import { Button } from '@/components/ui/Button';

interface MemberHeaderProps {
  totalCount: number;
  canInvite: boolean;
  onInviteOpen: () => void;
}

export const MemberHeader: React.FC<MemberHeaderProps> = ({
  totalCount,
  canInvite,
  onInviteOpen,
}) => {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-2 border-b border-[#caf0f8]/50">
      <div>
        <div className="flex items-center gap-2.5">
          <div className="p-1.5 rounded-lg bg-[#caf0f8] text-[#0077b6]">
            <Users className="w-5 h-5" />
          </div>
          <h1 className="text-2xl font-black tracking-tight text-slate-900">
            Members & People Directory
          </h1>
          <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#caf0f8] text-[#0077b6]">
            {totalCount} Total
          </span>
        </div>
        <p className="text-xs text-slate-500 font-medium mt-1">
          Directory of organizational teammates, mentors, and developers across all squads and projects.
        </p>
      </div>

      {canInvite && (
        <div className="flex items-center gap-2">
          <Button
            variant="primary"
            onClick={onInviteOpen}
            className="w-full sm:w-auto shadow-sm"
          >
            <UserPlus className="mr-1.5 h-4 w-4" />
            Invite Member
          </Button>
        </div>
      )}
    </div>
  );
};
