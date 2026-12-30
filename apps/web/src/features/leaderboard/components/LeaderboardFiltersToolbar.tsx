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

const selectClass =
  'w-full h-10 px-4 rounded-full border border-black/[0.08] bg-[#f7f7f5] text-xs font-medium text-[#111111] hover:bg-white focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#111111]/15 cursor-pointer transition-colors';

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
    <div className="rounded-3xl border border-black/[0.05] bg-white p-3.5 shadow-[0_2px_12px_-4px_rgba(17,17,17,0.04)]">
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Input
            placeholder="Search ranked engineers by name or email..."
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            leftIcon={<Search className="h-4 w-4" />}
            className="h-10 text-xs"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="w-full sm:w-44">
            <select
              value={selectedTeam}
              onChange={(e) => onTeamChange(e.target.value)}
              className={selectClass}
            >
              <option value="ALL">All Squads</option>
              {teams.map((t) => (
                <option key={t.id} value={t.name}>
                  {t.name}
                </option>
              ))}
            </select>
          </div>

          <div className="w-full sm:w-52">
            <select
              value={sortBy}
              onChange={(e) => onSortByChange(e.target.value as any)}
              className={selectClass}
            >
              <option value="score">Sort: Total Score</option>
              <option value="completed">Sort: Verified Tasks</option>
              <option value="inProgress">Sort: Active Workload</option>
            </select>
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
