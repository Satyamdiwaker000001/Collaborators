import React from 'react';
import { Search, X, LayoutList, Users2, User } from 'lucide-react';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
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
        <select
          value={selectedProjectFilter}
          onChange={(e) => onProjectFilterChange(e.target.value)}
          className={selectClass}
        >
          <option value="ALL">All Projects</option>
          {projects.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>

        <select
          value={selectedTeamFilter}
          onChange={(e) => onTeamFilterChange(e.target.value)}
          className={selectClass}
        >
          <option value="ALL">All Teams</option>
          {teams.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => onStatusFilterChange(e.target.value as TaskStatus | '')}
          className={selectClass}
        >
          <option value="">All Statuses</option>
          <option value={TaskStatuses.TODO}>To Do</option>
          <option value={TaskStatuses.IN_PROGRESS}>In Progress</option>
          <option value={TaskStatuses.IN_REVIEW}>In Review</option>
          <option value={TaskStatuses.COMPLETED}>Completed</option>
          <option value={TaskStatuses.BLOCKED}>Blocked</option>
        </select>

        <select
          value={priorityFilter}
          onChange={(e) => onPriorityFilterChange(e.target.value as TaskPriority | '')}
          className={selectClass}
        >
          <option value="">All Priorities</option>
          <option value={TaskPriorities.LOW}>Low</option>
          <option value={TaskPriorities.MEDIUM}>Medium</option>
          <option value={TaskPriorities.HIGH}>High</option>
          <option value={TaskPriorities.CRITICAL}>Critical</option>
        </select>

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
