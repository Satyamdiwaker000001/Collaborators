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
    <div className="glass-surface rounded-2xl p-4 border border-[#dbe3dc] shadow-xs space-y-3 font-sans">
      <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
        {/* Search */}
        <div className="relative flex-1 min-w-[240px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
          <Input
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search tasks by title, description or deliverable..."
            className="pl-9 pr-8 h-9 text-xs bg-white/80 border-slate-200 focus:bg-white rounded-xl"
          />
          {search && (
            <button
              onClick={() => onSearchChange('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* View Mode Switcher */}
        <div className="flex items-center gap-1 p-1 bg-white/70 border border-slate-200 rounded-xl self-start lg:self-auto shrink-0">
          <button
            onClick={() => onViewModeChange('all')}
            className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold transition-all ${
              viewMode === 'all'
                ? 'bg-[#234d39] text-white shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <LayoutList className="w-3.5 h-3.5" />
            <span>List View</span>
          </button>
          <button
            onClick={() => onViewModeChange('teams')}
            className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold transition-all ${
              viewMode === 'teams'
                ? 'bg-[#234d39] text-white shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Users2 className="w-3.5 h-3.5" />
            <span>By Team</span>
          </button>
          <button
            onClick={() => onViewModeChange('members')}
            className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold transition-all ${
              viewMode === 'members'
                ? 'bg-[#234d39] text-white shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <User className="w-3.5 h-3.5" />
            <span>By Contributor</span>
          </button>
        </div>
      </div>

      {/* Filter Dropdowns Strip */}
      <div className="flex items-center gap-2.5 flex-wrap pt-1">
        {/* Project Filter */}
        <select
          value={selectedProjectFilter}
          onChange={(e) => onProjectFilterChange(e.target.value)}
          className="h-8.5 px-3 rounded-xl border border-slate-200 bg-white/90 text-xs font-semibold text-slate-700 hover:bg-white focus:outline-hidden focus:ring-1 focus:ring-[#234d39] cursor-pointer"
        >
          <option value="ALL">All Projects</option>
          {projects.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>

        {/* Team Filter */}
        <select
          value={selectedTeamFilter}
          onChange={(e) => onTeamFilterChange(e.target.value)}
          className="h-8.5 px-3 rounded-xl border border-slate-200 bg-white/90 text-xs font-semibold text-slate-700 hover:bg-white focus:outline-hidden focus:ring-1 focus:ring-[#234d39] cursor-pointer"
        >
          <option value="ALL">All Teams</option>
          {teams.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </select>

        {/* Status Filter */}
        <select
          value={statusFilter}
          onChange={(e) => onStatusFilterChange(e.target.value as TaskStatus | '')}
          className="h-8.5 px-3 rounded-xl border border-slate-200 bg-white/90 text-xs font-semibold text-slate-700 hover:bg-white focus:outline-hidden focus:ring-1 focus:ring-[#234d39] cursor-pointer"
        >
          <option value="">All Statuses</option>
          <option value={TaskStatuses.TODO}>To Do</option>
          <option value={TaskStatuses.IN_PROGRESS}>In Progress</option>
          <option value={TaskStatuses.IN_REVIEW}>In Review</option>
          <option value={TaskStatuses.COMPLETED}>Completed</option>
          <option value={TaskStatuses.BLOCKED}>Blocked</option>
        </select>

        {/* Priority Filter */}
        <select
          value={priorityFilter}
          onChange={(e) => onPriorityFilterChange(e.target.value as TaskPriority | '')}
          className="h-8.5 px-3 rounded-xl border border-slate-200 bg-white/90 text-xs font-semibold text-slate-700 hover:bg-white focus:outline-hidden focus:ring-1 focus:ring-[#234d39] cursor-pointer"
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
            className="h-8.5 text-xs text-rose-600 hover:bg-rose-50 hover:text-rose-700 font-semibold"
          >
            Reset Filters
          </Button>
        )}
      </div>
    </div>
  );
};
