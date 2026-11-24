import React from 'react';
import { Search, X } from 'lucide-react';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';

interface LeaderboardFiltersToolbarProps {
  search: string;
  onSearchChange: (val: string) => void;
  selectedTeam: string;
  onTeamChange: (val: string) => void;
  teams: Array<{ id: string; name: string }>;
  sortBy: 'score' | 'completed' | 'inProgress';
  onSortByChange: (val: 'score' | 'completed' | 'inProgress') => void;
  onReset: () => void;
  isFiltered: boolean;
}

export const LeaderboardFiltersToolbar: React.FC<LeaderboardFiltersToolbarProps> = ({
  search,
  onSearchChange,
  selectedTeam,
  onTeamChange,
  teams,
  sortBy,
  onSortByChange,
  onReset,
  isFiltered,
}) => {
  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-[#caf0f8] bg-white p-3.5 shadow-xs">
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        {/* Search */}
        <div className="relative flex-1 min-w-[200px]">
          <Input
            placeholder="Search ranked engineers by name or email..."
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            leftIcon={<Search className="h-4 w-4 text-slate-400" />}
            className="h-9 text-xs bg-slate-50/50"
          />
        </div>

        {/* Filters & Sorting */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Squad Filter */}
          <div className="w-full sm:w-40">
            <select
              value={selectedTeam}
              onChange={(e) => onTeamChange(e.target.value)}
              className="w-full h-9 px-2.5 rounded-lg border border-slate-200 bg-white text-xs text-slate-700 font-medium focus:outline-none focus:ring-1 focus:ring-[#0077b6] cursor-pointer"
            >
              <option value="ALL">All Squads</option>
              {teams.map((t) => (
                <option key={t.id} value={t.name}>
                  {t.name}
                </option>
              ))}
            </select>
          </div>

          {/* Sort By Criteria */}
          <div className="w-full sm:w-44">
            <select
              value={sortBy}
              onChange={(e) => onSortByChange(e.target.value as any)}
              className="w-full h-9 px-2.5 rounded-lg border border-slate-200 bg-white text-xs text-slate-700 font-medium focus:outline-none focus:ring-1 focus:ring-[#0077b6] cursor-pointer"
            >
              <option value="score">Sort: Total Score (Highest)</option>
              <option value="completed">Sort: Completed Deliverables</option>
              <option value="inProgress">Sort: Active Workload</option>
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
