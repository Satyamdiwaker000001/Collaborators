import React from 'react';
import { Megaphone, Plus } from 'lucide-react';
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
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-2 border-b border-[#dbe3dc]/50">
      <div>
        <div className="flex items-center gap-2.5">
          <div className="p-1.5 rounded-lg bg-[#dbe3dc] text-[#234d39]">
            <Megaphone className="w-5 h-5" />
          </div>
          <h1 className="text-2xl font-black tracking-tight text-slate-900">
            Notice & Bulletin Board
          </h1>
          <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#dbe3dc] text-[#234d39]">
            {totalCount} Total
          </span>
          {activeCount > 0 && (
            <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
              {activeCount} Active
            </span>
          )}
          {isAdmin && draftCount > 0 && (
            <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-800 border border-amber-200">
              {draftCount} Drafts
            </span>
          )}
        </div>
        <p className="text-xs text-slate-500 font-medium mt-1">
          Official organization announcements, delivery milestone releases, squad updates, and platform broadcasts.
        </p>
      </div>

      {isAdmin && onCreateNotice && (
        <Button
          size="sm"
          onClick={onCreateNotice}
          className="bg-[#234d39] hover:bg-[#1a3b2c] text-white font-bold gap-2 self-start sm:self-auto shadow-xs"
        >
          <Plus className="w-4 h-4" />
          <span>New Bulletin</span>
        </Button>
      )}
    </div>
  );
};
