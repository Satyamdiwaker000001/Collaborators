import React from 'react';
import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/Button';

interface NoticeHeaderProps {
  totalCount: number;
  activeCount: number;
  draftCount: number;
  isAdmin?: boolean;
  onCreateNotice?: () => void;
}

export const NoticeHeader: React.FC<NoticeHeaderProps> = ({
  totalCount,
  activeCount,
  draftCount,
  isAdmin = false,
  onCreateNotice,
}) => {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
      <div>
        <div className="flex items-center gap-2.5 flex-wrap">
          <h1 className="text-3xl font-normal tracking-[-0.03em] text-[#111111] dark:text-stone-100 leading-tight">
            Notice Board
          </h1>
          <span className="inline-flex items-center rounded-full bg-white dark:bg-[#161619] border border-black/[0.06] dark:border-white/10 px-3 py-1 text-xs font-medium text-[#6b6b66] dark:text-zinc-300">
            {totalCount} total
          </span>
          {activeCount > 0 && (
            <span className="inline-flex items-center rounded-full bg-[#ecfccb] text-[#3f6212] dark:bg-lime-400/15 dark:text-lime-300 px-3 py-1 text-xs font-medium">
              {activeCount} active
            </span>
          )}
          {isAdmin && draftCount > 0 && (
            <span className="inline-flex items-center rounded-full bg-[#fef3c7] text-[#b45309] dark:bg-amber-400/15 dark:text-amber-300 px-3 py-1 text-xs font-medium">
              {draftCount} drafts
            </span>
          )}
        </div>
        <p className="text-sm text-[#6b6b66] dark:text-zinc-400 mt-1">
          Official announcements, milestone releases, and platform broadcasts.
        </p>
      </div>

      {isAdmin && onCreateNotice && (
        <Button
          variant="primary"
          onClick={onCreateNotice}
          icon={<Plus className="w-4 h-4" />}
          className="self-start sm:self-auto shrink-0"
        >
          New Bulletin
        </Button>
      )}
    </div>
  );
};
