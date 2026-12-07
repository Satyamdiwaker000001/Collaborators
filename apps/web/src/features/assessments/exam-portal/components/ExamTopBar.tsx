import React from 'react';
import { Clock, Maximize2, ShieldAlert, Radio } from 'lucide-react';
import { CollaboratorsLogo } from './CollaboratorsLogo';

interface ExamTopBarProps {
  candidateName?: string;
  examTitle?: string;
  timeRemainingSeconds: number;
  webrtcState: 'DISCONNECTED' | 'CONNECTING' | 'LIVE_STREAMING';
  isFullscreen: boolean;
  isSafeExamBrowser: boolean;
  violationCount: number;
  onEnterFullscreen: () => void;
  onOpenSubmitModal: () => void;
}

const formatTime = (secs: number) => {
  const hrs = Math.floor(secs / 3600);
  const mins = Math.floor((secs % 3600) / 60);
  const s = secs % 60;
  return `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
};

export const ExamTopBar: React.FC<ExamTopBarProps> = ({
  examTitle,
  timeRemainingSeconds,
  webrtcState,
  isFullscreen,
  isSafeExamBrowser,
  violationCount,
  onEnterFullscreen,
  onOpenSubmitModal,
}) => {
  const isCriticalTime = timeRemainingSeconds > 0 && timeRemainingSeconds <= 60;
  const isLowTime = timeRemainingSeconds > 60 && timeRemainingSeconds <= 300;

  return (
    <header className="sticky top-0 z-30 h-14 border-b border-slate-200 bg-white px-4 sm:px-6 flex items-center justify-between gap-3 shrink-0">
      <div className="flex items-center gap-3 min-w-0">
        <CollaboratorsLogo compact theme="light" />
        <span className="hidden sm:inline-block h-4 w-px bg-slate-200" />
        <h1 className="text-xs sm:text-sm font-semibold text-slate-800 truncate">
          {examTitle || 'Objective & Technical Assessment'}
        </h1>
      </div>

      <div className="flex items-center gap-3">
        {!isSafeExamBrowser && !isFullscreen && (
          <button
            type="button"
            onClick={onEnterFullscreen}
            className="px-2.5 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-800 text-xs font-semibold flex items-center gap-1 cursor-pointer"
          >
            <Maximize2 className="w-3.5 h-3.5" />
            Fullscreen
          </button>
        )}

        {violationCount > 0 && (
          <div className="flex items-center gap-1 px-2 py-1 rounded-md bg-rose-50 border border-rose-200 text-rose-700 text-[11px] font-semibold">
            <ShieldAlert className="w-3.5 h-3.5" />
            <span>{violationCount}</span>
          </div>
        )}

        <div className="hidden md:flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
          <Radio
            className={`w-3.5 h-3.5 ${
              webrtcState === 'LIVE_STREAMING' ? 'text-emerald-600 animate-pulse' : 'text-amber-500'
            }`}
          />
          <span>{webrtcState === 'LIVE_STREAMING' ? 'Live Proctored' : 'Cam Active'}</span>
        </div>

        <div
          className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-mono font-semibold ${
            isCriticalTime
              ? 'bg-rose-600 text-white animate-pulse'
              : isLowTime
                ? 'bg-amber-50 text-amber-800 border border-amber-200'
                : 'text-slate-700 bg-slate-100'
          }`}
        >
          <Clock className="w-3.5 h-3.5" />
          <span className="hidden sm:inline font-sans font-medium text-slate-500">Time Remaining:</span>
          <span>{formatTime(timeRemainingSeconds)}</span>
        </div>

        <button
          type="button"
          onClick={onOpenSubmitModal}
          className="px-3.5 py-1.5 rounded-lg bg-[#234d39] hover:bg-[#1a3b2c] text-white text-xs font-semibold cursor-pointer shadow-2xs transition-colors"
        >
          Finish Test
        </button>
      </div>
    </header>
  );
};
