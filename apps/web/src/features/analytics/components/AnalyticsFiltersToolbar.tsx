import React from 'react';
import { X } from 'lucide-react';
import { Button } from '@/components/ui/Button';

export type TimeWindow = 'ALL' | '30D' | '90D' | 'YEAR';

interface AnalyticsFiltersToolbarProps {
  timeWindow: TimeWindow;
  onTimeWindowChange: (window: TimeWindow) => void;
  selectedTeam: string;
  onTeamChange: (teamId: string) => void;
  teams: Array<{ id: string; name: string }>;
  onReset: () => void;
  isFiltered: boolean;
}

export const AnalyticsFiltersToolbar: React.FC<AnalyticsFiltersToolbarProps> = ({
  timeWindow,
  onTimeWindowChange,
  selectedTeam,
  onTeamChange,
  teams,
  onReset,
  isFiltered,
}) => {
  const windows: Array<{ id: TimeWindow; label: string }> = [
    { id: 'ALL', label: 'All-Time' },
    { id: '30D', label: 'Last 30 Days' },
    { id: '90D', label: 'Last Quarter' },
    { id: 'YEAR', label: 'Current Year' },
  ];

  return (
    <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 p-3.5 rounded-2xl border border-[#caf0f8] bg-white shadow-xs">
      {/* Time Window Tabs */}
      <div className="flex items-center p-0.5 rounded-xl bg-slate-100 border border-slate-200">
        {windows.map((w) => (
          <button
            key={w.id}
            type="button"
            onClick={() => onTimeWindowChange(w.id)}
            className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all ${
              timeWindow === w.id
                ? 'bg-white text-[#0077b6] shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {w.label}
          </button>
        ))}
      </div>

      {/* Squad Dropdown & Reset */}
      <div className="flex items-center gap-2">
        <div className="w-full sm:w-44">
          <select
            value={selectedTeam}
            onChange={(e) => onTeamChange(e.target.value)}
            className="w-full h-9 px-2.5 rounded-lg border border-slate-200 bg-white text-xs text-slate-700 font-medium focus:outline-none focus:ring-1 focus:ring-[#0077b6] cursor-pointer"
          >
            <option value="ALL">All Squads & Projects</option>
            {teams.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </div>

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
  );
};
