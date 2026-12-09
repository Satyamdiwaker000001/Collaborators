import React from 'react';
import { UserPlus, Users, Upload } from 'lucide-react';
import { Button } from '@/components/ui/Button';

interface MemberHeaderProps {
  totalCount: number;
  canInvite: boolean;
  onInviteOpen: () => void;
  onBulkUploadOpen?: () => void;
}

export const MemberHeader: React.FC<MemberHeaderProps> = ({
  totalCount,
  canInvite,
  onInviteOpen,
  onBulkUploadOpen,
}) => {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-2 border-b border-[#dbe3dc]/50">
      <div>
        <div className="flex items-center gap-2.5">
          <div className="p-1.5 rounded-lg bg-[#dbe3dc] text-[#234d39]">
            <Users className="w-5 h-5" />
          </div>
          <h1 className="text-2xl font-black tracking-tight text-slate-900">
            Members & People Directory
          </h1>
          <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#dbe3dc] text-[#234d39]">
            {totalCount} Total
          </span>
        </div>
        <p className="text-xs text-slate-500 font-medium mt-1">
          Directory of organizational teammates, mentors, and developers across all squads and projects.
        </p>
      </div>

      {canInvite && (
        <div className="flex flex-wrap items-center gap-2">
          {onBulkUploadOpen && (
            <Button
              variant="secondary"
              onClick={onBulkUploadOpen}
              className="w-full sm:w-auto"
            >
              <Upload className="mr-1.5 h-4 w-4" />
              Bulk Upload
            </Button>
          )}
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
