import React from 'react';
import { Search, X } from 'lucide-react';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Select';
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
    <div className="rounded-3xl border border-black/[0.05] dark:border-[#262626] bg-white dark:bg-[#141414] p-3.5 shadow-[0_2px_12px_-4px_rgba(17,17,17,0.04)] dark:shadow-none">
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
          <div className="w-40">
            <Select
              value={statusFilter}
              onChange={(e) => onStatusFilterChange(e.target.value as TeamStatus | '')}
              options={[
                { label: 'All Statuses', value: '' },
                { label: 'Active', value: TeamStatuses.ACTIVE },
                { label: 'Inactive', value: TeamStatuses.INACTIVE },
                { label: 'Archived', value: TeamStatuses.ARCHIVED },
              ]}
            />
          </div>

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
