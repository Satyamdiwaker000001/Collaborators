import React from 'react';
import { UserPlus, Upload } from 'lucide-react';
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
    <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
      <div>
        <div className="flex items-center gap-3 flex-wrap">
          <h1 className="text-3xl font-normal tracking-[-0.03em] text-[#111111] dark:text-stone-100 leading-tight">
            Members
          </h1>
          <span className="inline-flex items-center rounded-full bg-white dark:bg-[#161619] border border-black/[0.06] dark:border-white/10 px-3 py-1 text-xs font-medium text-[#6b6b66] dark:text-zinc-300">
            {totalCount} total
          </span>
        </div>
        <p className="text-sm text-[#6b6b66] dark:text-zinc-400 mt-1">
          Directory of mentors, developers, credentials, and workspace roles.
        </p>
      </div>

      {canInvite && (
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {onBulkUploadOpen && (
            <Button
              variant="outline"
              onClick={onBulkUploadOpen}
              icon={<Upload className="h-4 w-4" />}
              className="w-full sm:w-auto"
            >
              Bulk Upload
            </Button>
          )}
          <Button
            variant="primary"
            onClick={onInviteOpen}
            icon={<UserPlus className="h-4 w-4" />}
            className="w-full sm:w-auto"
          >
            Invite Member
          </Button>
        </div>
      )}
    </div>
  );
};
