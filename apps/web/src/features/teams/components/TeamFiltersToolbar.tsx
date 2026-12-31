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
    <div className="rounded-3xl border border-black/[0.05] dark:border-slate-400/[0.14] bg-white dark:bg-[#11182c] p-3.5 shadow-[0_2px_12px_-4px_rgba(17,17,17,0.04)] dark:shadow-[0_18px_42px_-18px_rgba(2,6,23,0.85)]">
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Input
            placeholder="Search teams by name, code, or purpose..."
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            leftIcon={<Search className="h-4 w-4" />}
            className="h-10 text-xs"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => onStatusFilterChange(e.target.value as TeamStatus | '')}
            className="h-10 px-4 rounded-full border border-black/[0.08] dark:border-slate-400/[0.18] bg-[#f7f7f5] dark:bg-[#0d1426] text-xs font-medium text-[#111111] dark:text-slate-100 hover:bg-white dark:hover:bg-[#161f38] focus:bg-white dark:focus:bg-[#161f38] focus:outline-none focus:ring-2 focus:ring-[#111111]/15 dark:focus:ring-sky-400/25 cursor-pointer transition-colors"
          >
            <option value="">All Statuses</option>
            <option value={TeamStatuses.ACTIVE}>Active</option>
            <option value={TeamStatuses.INACTIVE}>Inactive</option>
            <option value={TeamStatuses.ARCHIVED}>Archived</option>
          </select>

          {isFiltered && (
            <Button
              variant="ghost"
              size="sm"
              onClick={onReset}
              className="text-xs text-[#6b6b66] hover:text-[#111111]"
            >
              <X className="w-3.5 h-3.5" />
              Reset
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};
