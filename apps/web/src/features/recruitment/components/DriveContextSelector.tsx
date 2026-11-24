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
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse" />
            OPEN
          </span>
        );
      case 'DRAFT':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-100 text-amber-800 border border-amber-300">
            <Clock className="w-3 h-3" />
            DRAFT
          </span>
        );
      case 'CLOSED':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-700 border border-slate-300">
            <CheckCircle2 className="w-3 h-3" />
            CLOSED
          </span>
        );
      case 'ARCHIVED':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-gray-100 text-gray-500 border border-gray-300">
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
      <div className={`flex items-center justify-between p-3.5 rounded-xl border border-dashed border-[#90e0ef] bg-[#caf0f8]/20 ${className}`}>
        <div className="flex items-center gap-2.5">
          <Briefcase className="w-4 h-4 text-[#0077b6]" />
          <span className="text-xs font-medium text-slate-600">No recruitment drives available yet.</span>
        </div>
        {onCreateDriveClick && (
          <button
            onClick={onCreateDriveClick}
            type="button"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-[#0077b6] hover:bg-[#0096c7] rounded-lg shadow-xs transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            Create First Drive
          </button>
        )}
      </div>
    );
  }

  return (
    <div className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl border border-[#caf0f8] bg-white/80 backdrop-blur-xs shadow-2xs ${className}`}>
      <div className="flex items-center gap-3 min-w-0">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#caf0f8] text-[#0077b6]">
          <Briefcase className="w-4.5 h-4.5" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Active Drive Context</span>
            {selectedDrive && getStatusBadge(selectedDrive.status)}
          </div>
          <div className="relative mt-0.5">
            <select
              value={selectedDriveId || selectedDrive?.id || ''}
              onChange={(e) => onSelectDrive(e.target.value)}
              className="w-full sm:w-auto min-w-[240px] max-w-full font-bold text-sm text-slate-900 bg-transparent pr-8 py-0.5 border-b border-transparent hover:border-[#90e0ef] focus:outline-hidden focus:border-[#0077b6] cursor-pointer truncate transition-colors"
            >
              {drives.map((drive) => (
                <option key={drive.id} value={drive.id}>
                  {drive.name} ({drive.status})
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        {selectedDrive && (
          <div className="hidden md:flex flex-col text-right pr-2 border-r border-slate-200">
            <span className="text-[10px] text-slate-400 font-medium">Drive Timeline</span>
            <span className="text-xs font-semibold text-slate-600">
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
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-[#0077b6] bg-[#caf0f8]/50 hover:bg-[#caf0f8] border border-[#90e0ef] rounded-lg transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">New Drive</span>
          </button>
        )}
      </div>
    </div>
  );
};
