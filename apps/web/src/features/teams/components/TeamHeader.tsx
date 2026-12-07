import React from 'react';
import { Plus, Users2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';

interface TeamHeaderProps {
  totalCount: number;
  canCreate: boolean;
  onCreateOpen: () => void;
}

export const TeamHeader: React.FC<TeamHeaderProps> = ({
  totalCount,
  canCreate,
  onCreateOpen,
}) => {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-2 border-b border-[#dbe3dc]/50">
      <div>
        <div className="flex items-center gap-2.5">
          <div className="p-1.5 rounded-lg bg-[#dbe3dc] text-[#234d39]">
            <Users2 className="w-5 h-5" />
          </div>
          <h1 className="text-2xl font-black tracking-tight text-slate-900">
            Teams & Squads
          </h1>
          <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#dbe3dc] text-[#234d39]">
            {totalCount} Total
          </span>
        </div>
        <p className="text-xs text-slate-500 font-medium mt-1">
          Manage organizational teams, mentor allocations, developer rosters, and project governance boundaries.
        </p>
      </div>

      {canCreate && (
        <div className="flex items-center gap-2">
          <Button
            variant="primary"
            onClick={onCreateOpen}
            className="w-full sm:w-auto shadow-sm"
          >
            <Plus className="mr-1.5 h-4 w-4" />
            Create Team
          </Button>
        </div>
      )}
    </div>
  );
};
