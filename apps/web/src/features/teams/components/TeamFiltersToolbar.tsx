import React from 'react';
import { Search, X } from 'lucide-react';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { TeamStatuses, type TeamStatus } from '@/types';

interface TeamFiltersToolbarProps {
  search: string;
  onSearchChange: (val: string) => void;
  statusFilter: TeamStatus | '';
  onStatusFilterChange: (val: TeamStatus | '') => void;
  onReset: () => void;
  isFiltered: boolean;
}

export const TeamFiltersToolbar: React.FC<TeamFiltersToolbarProps> = ({
  search,
  onSearchChange,
  statusFilter,
  onStatusFilterChange,
  onReset,
  isFiltered,
}) => {
  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-[#caf0f8] bg-white p-3.5 shadow-xs">
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        {/* Search */}
        <div className="relative flex-1 min-w-[200px]">
          <Input
            placeholder="Search teams by name, unique code, or purpose..."
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            leftIcon={<Search className="h-4 w-4 text-slate-400" />}
            className="h-9 text-xs bg-slate-50/50"
          />
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Status Filter */}
          <div className="w-full sm:w-36">
            <select
              value={statusFilter}
              onChange={(e) => onStatusFilterChange(e.target.value as TeamStatus | '')}
              className="w-full h-9 px-2.5 rounded-lg border border-slate-200 bg-white text-xs text-slate-700 font-medium focus:outline-none focus:ring-1 focus:ring-[#0077b6] cursor-pointer"
            >
              <option value="">All Statuses</option>
              <option value={TeamStatuses.ACTIVE}>Active</option>
              <option value={TeamStatuses.INACTIVE}>Inactive</option>
              <option value={TeamStatuses.ARCHIVED}>Archived</option>
            </select>
          </div>

          {/* Reset Action */}
          {isFiltered && (
            <Button
              variant="ghost"
              size="sm"
              onClick={onReset}
              className="h-9 px-2.5 text-xs text-slate-500 hover:text-slate-800 shrink-0"
            >
              <X className="w-3.5 h-3.5 mr-1" />
              Reset
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};
