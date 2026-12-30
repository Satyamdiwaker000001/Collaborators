import React from 'react';
import { Briefcase, Plus, CheckCircle2, Clock, Archive } from 'lucide-react';
import type { RecruitmentDrive } from '../types';

interface DriveContextSelectorProps {
  drives: RecruitmentDrive[];
  selectedDriveId: string;
  onSelectDrive: (driveId: string) => void;
  onCreateDriveClick?: () => void;
  className?: string;
}

export const DriveContextSelector: React.FC<DriveContextSelectorProps> = ({
  drives,
  selectedDriveId,
  onSelectDrive,
  onCreateDriveClick,
  className = '',
}) => {
  const selectedDrive = drives.find((d) => d.id === selectedDriveId) || drives[0];

  const getStatusBadge = (status?: string) => {
    switch (status) {
      case 'OPEN':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-medium bg-[#ecfccb] text-[#3f6212] dark:bg-lime-400/15 dark:text-lime-300">
            OPEN
          </span>
        );
      case 'DRAFT':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-medium bg-[#fef3c7] text-[#b45309] dark:bg-amber-400/15 dark:text-amber-300">
            <Clock className="w-3 h-3" />
            DRAFT
          </span>
        );
      case 'CLOSED':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-medium bg-[#f2f2f0] text-[#6b6b66] dark:bg-white/10 dark:text-zinc-300">
            <CheckCircle2 className="w-3 h-3" />
            CLOSED
          </span>
        );
      case 'ARCHIVED':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-medium bg-[#f2f2f0] text-[#8c8c85] dark:bg-white/5 dark:text-zinc-500">
            <Archive className="w-3 h-3" />
            ARCHIVED
          </span>
        );
      default:
        return null;
    }
  };

  if (!drives || drives.length === 0) {
    return (
      <div
        className={`flex flex-wrap items-center justify-between gap-3 p-4 rounded-3xl border border-dashed border-black/[0.12] dark:border-white/15 bg-white/70 dark:bg-[#161619] ${className}`}
      >
        <div className="flex items-center gap-2.5">
          <Briefcase className="w-4 h-4 text-[#6b6b66] dark:text-zinc-400" />
          <span className="text-xs font-medium text-[#6b6b66] dark:text-zinc-400">
            No recruitment drives available yet.
          </span>
        </div>
        {onCreateDriveClick && (
          <button
            onClick={onCreateDriveClick}
            type="button"
            className="inline-flex h-9 items-center gap-1.5 px-4 text-xs font-medium text-white bg-[#111111] hover:bg-[#27272a] dark:bg-white dark:text-[#111111] dark:hover:bg-stone-200 rounded-full transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Create First Drive
          </button>
        )}
      </div>
    );
  }

  return (
    <div
      className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-3xl border border-black/[0.05] dark:border-white/10 bg-white dark:bg-[#161619] shadow-[0_2px_12px_-4px_rgba(17,17,17,0.04)] ${className}`}
    >
      <div className="flex items-center gap-3 min-w-0">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#f2f2f0] dark:bg-white/10 text-[#111111] dark:text-white">
          <Briefcase className="w-4 h-4" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[11px] font-medium text-[#8c8c85] dark:text-zinc-400">
              Active drive
            </span>
            {selectedDrive && getStatusBadge(selectedDrive.status)}
          </div>
          <select
            value={selectedDriveId || selectedDrive?.id || ''}
            onChange={(e) => onSelectDrive(e.target.value)}
            className="mt-0.5 w-full sm:w-auto min-w-[220px] max-w-full font-medium text-sm text-[#111111] dark:text-stone-100 bg-transparent pr-6 py-0.5 focus:outline-none cursor-pointer truncate"
          >
            {drives.map((drive) => (
              <option key={drive.id} value={drive.id}>
                {drive.name} ({drive.status})
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="flex items-center gap-3 shrink-0">
        {selectedDrive && (
          <div className="hidden md:flex flex-col text-right pr-3 border-r border-black/[0.06] dark:border-white/10">
            <span className="text-[10px] text-[#8c8c85] dark:text-zinc-500">Timeline</span>
            <span className="text-xs font-medium text-[#111111] dark:text-stone-200">
              {selectedDrive.closes_at
                ? `Closes ${new Date(selectedDrive.closes_at).toLocaleDateString()}`
                : selectedDrive.opens_at
                ? `Opened ${new Date(selectedDrive.opens_at).toLocaleDateString()}`
                : 'No deadline'}
            </span>
          </div>
        )}
        {onCreateDriveClick && (
          <button
            onClick={onCreateDriveClick}
            type="button"
            className="inline-flex h-9 items-center gap-1.5 px-4 text-xs font-medium text-[#111111] dark:text-white bg-[#f2f2f0] dark:bg-white/10 hover:bg-[#e8e8e4] dark:hover:bg-white/15 rounded-full transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">New Drive</span>
          </button>
        )}
      </div>
    </div>
  );
};
