import React from 'react';
import { Search, X, LayoutList, Users2, User } from 'lucide-react';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Select';
import { TaskStatuses, TaskPriorities, type TaskStatus, type TaskPriority } from '@/types';

export type TaskViewMode = 'all' | 'teams' | 'members';

interface TaskFiltersToolbarProps {
  search: string;
  onSearchChange: (val: string) => void;
  statusFilter: TaskStatus | '';
  onStatusFilterChange: (val: TaskStatus | '') => void;
  priorityFilter: TaskPriority | '';
  onPriorityFilterChange: (val: TaskPriority | '') => void;
  selectedTeamFilter: string;
  onTeamFilterChange: (val: string) => void;
  teams: Array<{ id: string; name: string }>;
  projects: Array<{ id: string; name: string }>;
  selectedProjectFilter: string;
  onProjectFilterChange: (val: string) => void;
  viewMode: TaskViewMode;
  onViewModeChange: (mode: TaskViewMode) => void;
  onReset: () => void;
  isFiltered: boolean;
}

const selectClass =
  'h-9 px-3.5 rounded-full border border-black/[0.08] dark:border-[#2e2e2e] bg-[#f7f7f5] dark:bg-[#141414] text-xs font-medium text-[#111111] dark:text-[#f5f5f5] hover:bg-white dark:hover:bg-[#1f1f1f] focus:bg-white dark:focus:bg-[#1f1f1f] focus:outline-none focus:ring-2 focus:ring-[#111111]/15 dark:focus:ring-white/20 cursor-pointer transition-colors';

export const TaskFiltersToolbar: React.FC<TaskFiltersToolbarProps> = ({
  search,
  onSearchChange,
  statusFilter,
  onStatusFilterChange,
  priorityFilter,
  onPriorityFilterChange,
  selectedTeamFilter,
  onTeamFilterChange,
  teams,
  projects,
  selectedProjectFilter,
  onProjectFilterChange,
  viewMode,
  onViewModeChange,
  onReset,
  isFiltered,
}) => {
  return (
    <div className="rounded-3xl border border-black/[0.05] dark:border-[#262626] bg-white dark:bg-[#141414] p-4 shadow-[0_2px_12px_-4px_rgba(17,17,17,0.04)] dark:shadow-none space-y-3">
      <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
        {/* Search */}
        <div className="relative flex-1 min-w-[240px]">
          <Input
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search tasks by title, description or deliverable..."
            leftIcon={<Search className="w-4 h-4" />}
            className="pr-9 h-10 text-xs"
          />
          {search && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6b6b66] hover:text-[#111111] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* View Mode Pill Switcher */}
        <div className="flex items-center gap-1 p-1 bg-[#f2f2f0] dark:bg-[#0f0f0f] dark:border dark:border-[#262626] rounded-full self-start lg:self-auto shrink-0">
          {[
            { id: 'all' as const, label: 'List', icon: LayoutList },
            { id: 'teams' as const, label: 'By Team', icon: Users2 },
            { id: 'members' as const, label: 'By Member', icon: User },
          ].map((mode) => {
            const Icon = mode.icon;
            const active = viewMode === mode.id;
            return (
              <button
                key={mode.id}
                type="button"
                onClick={() => onViewModeChange(mode.id)}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium transition-all cursor-pointer ${
                  active
                    ? 'bg-[#111111] dark:bg-white text-white dark:text-[#0a0a0a] shadow-xs'
                    : 'text-[#6b6b66] dark:text-[#a3a3a3] hover:text-[#111111] dark:hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{mode.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Filter Dropdowns Strip */}
      <div className="flex items-center gap-2 flex-wrap pt-2 border-t border-black/[0.05] dark:border-[#262626]">
        <div className="w-40">
          <Select
            value={selectedProjectFilter}
            onChange={(e) => onProjectFilterChange(e.target.value)}
            options={[
              { label: 'All Projects', value: 'ALL' },
              ...projects.map((p) => ({ label: p.name, value: p.id })),
            ]}
          />
        </div>

        <div className="w-36">
          <Select
            value={selectedTeamFilter}
            onChange={(e) => onTeamFilterChange(e.target.value)}
            options={[
              { label: 'All Teams', value: 'ALL' },
              ...teams.map((t) => ({ label: t.name, value: t.id })),
            ]}
          />
        </div>

        <div className="w-36">
          <Select
            value={statusFilter}
            onChange={(e) => onStatusFilterChange(e.target.value as TaskStatus | '')}
            options={[
              { label: 'All Statuses', value: '' },
              { label: 'To Do', value: TaskStatuses.TODO },
              { label: 'In Progress', value: TaskStatuses.IN_PROGRESS },
              { label: 'In Review', value: TaskStatuses.IN_REVIEW },
              { label: 'Completed', value: TaskStatuses.COMPLETED },
              { label: 'Blocked', value: TaskStatuses.BLOCKED },
            ]}
          />
        </div>

        <div className="w-36">
          <Select
            value={priorityFilter}
            onChange={(e) => onPriorityFilterChange(e.target.value as TaskPriority | '')}
            options={[
              { label: 'All Priorities', value: '' },
              { label: 'Low', value: TaskPriorities.LOW },
              { label: 'Medium', value: TaskPriorities.MEDIUM },
              { label: 'High', value: TaskPriorities.HIGH },
              { label: 'Critical', value: TaskPriorities.CRITICAL },
            ]}
          />
        </div>

        {isFiltered && (
          <Button
            variant="ghost"
            size="sm"
            onClick={onReset}
            className="text-xs text-[#be123c] hover:bg-[#ffe4e6]/60 hover:text-[#be123c]"
          >
            <X className="w-3.5 h-3.5" />
            Reset
          </Button>
        )}
      </div>
    </div>
  );
};
