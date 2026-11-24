import { Search, RotateCcw } from 'lucide-react';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Button } from '@/components/ui/Button';
import { Roles, type Role } from '@/types';
import { AccountStatuses, type AccountStatus } from '@/types/user.types';

interface UserToolbarProps {
  search: string;
  onSearchChange: (value: string) => void;
  roleFilter: Role | '';
  onRoleFilterChange: (value: Role | '') => void;
  statusFilter: AccountStatus | '';
  onStatusFilterChange: (value: AccountStatus | '') => void;
  onReset: () => void;
  isFiltered: boolean;
}

export function UserToolbar({
  search,
  onSearchChange,
  roleFilter,
  onRoleFilterChange,
  statusFilter,
  onStatusFilterChange,
  onReset,
  isFiltered,
}: UserToolbarProps) {
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-slate-200/90 bg-white p-3.5 shadow-xs sm:flex-row sm:items-center sm:justify-between">
      <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
        {/* Search input */}
        <div className="w-full sm:max-w-xs">
          <Input
            placeholder="Search by name, email..."
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            leftIcon={<Search className="h-4 w-4" />}
          />
        </div>

        {/* Role filter */}
        <div className="w-full sm:w-44">
          <Select
            value={roleFilter}
            onChange={(e) => onRoleFilterChange(e.target.value as Role | '')}
            options={[
              { label: 'All Roles', value: '' },
              { label: 'Admin', value: Roles.ADMIN },
              { label: 'Mentor', value: Roles.MENTOR },
              { label: 'Developer', value: Roles.DEVELOPER },
            ]}
          />
        </div>

        {/* Status filter */}
        <div className="w-full sm:w-44">
          <Select
            value={statusFilter}
            onChange={(e) => onStatusFilterChange(e.target.value as AccountStatus | '')}
            options={[
              { label: 'All Statuses', value: '' },
              { label: 'Active', value: AccountStatuses.ACTIVE },
              { label: 'Invited', value: AccountStatuses.INVITED },
              { label: 'Suspended', value: AccountStatuses.SUSPENDED },
              { label: 'Deactivated', value: AccountStatuses.DEACTIVATED },
            ]}
          />
        </div>
      </div>

      {isFiltered && (
        <Button
          variant="ghost"
          size="sm"
          onClick={onReset}
          className="self-end text-xs text-slate-500 hover:text-slate-800"
        >
          <RotateCcw className="mr-1.5 h-3.5 w-3.5" />
          Clear filters
        </Button>
      )}
    </div>
  );
}

