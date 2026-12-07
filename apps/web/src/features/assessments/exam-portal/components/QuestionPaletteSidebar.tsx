import React, { useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  FileText,
  LayoutGrid,
  List,
  ShieldAlert,
} from 'lucide-react';
import type { ExamQuestion, QuestionVisitStatus } from '../types';

interface QuestionPaletteSidebarProps {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  heartbeatCount: number;
  violationCount: number;
  questions: ExamQuestion[];
  currentIndex: number;
  getStatus: (q: ExamQuestion) => QuestionVisitStatus;
  onSelectQuestion: (index: number) => void;
  onOpenInstructions: () => void;
}

export const QuestionPaletteSidebar: React.FC<QuestionPaletteSidebarProps> = ({
  videoRef,
  heartbeatCount,
  violationCount,
  questions,
  currentIndex,
  getStatus,
  onSelectQuestion,
  onOpenInstructions,
}) => {
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [hideVideoPreview, setHideVideoPreview] = useState(false);

  const counts = questions.reduce(
    (acc, q) => {
      const s = getStatus(q);
      acc[s] = (acc[s] || 0) + 1;
      return acc;
    },
    {} as Record<QuestionVisitStatus, number>
  );

  const total = questions.length;
  const answeredCount = (counts.ANSWERED || 0) + (counts.ANSWERED_AND_MARKED || 0);
  const skippedCount = counts.NOT_ANSWERED || 0;
  const notVisitedCount = counts.UNVISITED || 0;

  return (
    <aside className="w-full lg:w-[290px] shrink-0 bg-white border-b lg:border-b-0 lg:border-r border-slate-200 flex flex-col justify-between">
      <div className="p-4 space-y-4">
        {/* List | Grid Toggle */}
        <div className="grid grid-cols-2 bg-slate-100 p-1 rounded-lg text-xs font-medium">
          <button
            type="button"
            onClick={() => setViewMode('list')}
            className={`py-1.5 rounded-md flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              viewMode === 'list' ? 'bg-white text-slate-900 shadow-2xs font-semibold' : 'text-slate-500'
            }`}
          >
            <List className="w-3.5 h-3.5" />
            List
          </button>
          <button
            type="button"
            onClick={() => setViewMode('grid')}
            className={`py-1.5 rounded-md flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              viewMode === 'grid' ? 'bg-white text-slate-900 shadow-2xs font-semibold' : 'text-slate-500'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            Grid
          </button>
        </div>

        {/* 3-Column Counters (ANSWERED / SKIPPED / NOT VISITED) */}
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="rounded-xl bg-emerald-50/70 border border-emerald-200/70 py-2 px-1">
            <div className="text-sm font-bold text-emerald-700 font-mono">
              {answeredCount}<span className="text-[11px] font-normal text-emerald-600">/{total}</span>
            </div>
            <div className="text-[9px] font-bold tracking-wider text-emerald-700 uppercase mt-0.5">
              Answered
            </div>
          </div>
          <div className="rounded-xl bg-rose-50/70 border border-rose-200/70 py-2 px-1">
            <div className="text-sm font-bold text-rose-700 font-mono">
              {skippedCount}<span className="text-[11px] font-normal text-rose-600">/{total}</span>
            </div>
            <div className="text-[9px] font-bold tracking-wider text-rose-700 uppercase mt-0.5">
              Skipped
            </div>
          </div>
          <div className="rounded-xl bg-slate-50 border border-slate-200 py-2 px-1">
            <div className="text-sm font-bold text-slate-700 font-mono">
              {notVisitedCount}<span className="text-[11px] font-normal text-slate-500">/{total}</span>
            </div>
            <div className="text-[9px] font-bold tracking-wider text-slate-500 uppercase mt-0.5">
              Not Visited
            </div>
          </div>
        </div>

        {/* Instructions Modal Trigger */}
        <button
          type="button"
          onClick={onOpenInstructions}
          className="w-full py-2 px-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 flex items-center justify-center gap-2 cursor-pointer transition-colors"
        >
          <FileText className="w-3.5 h-3.5 text-[#234d39]" />
          Instructions
        </button>

        {/* Question Palette: Grid (Circles with Green Check) OR List */}
        {viewMode === 'grid' ? (
          <div className="grid grid-cols-5 gap-2.5 pt-1 max-h-[260px] overflow-y-auto pr-1">
            {questions.map((q, idx) => {
              const st = getStatus(q);
              const isCurrent = idx === currentIndex;
              const isAnswered = st === 'ANSWERED' || st === 'ANSWERED_AND_MARKED';
              const isMarked = st === 'MARKED_FOR_REVIEW' || st === 'ANSWERED_AND_MARKED';

              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => onSelectQuestion(idx)}
                  className={`relative w-10 h-10 mx-auto rounded-full text-xs font-semibold flex items-center justify-center border transition-all cursor-pointer ${
                    isCurrent
                      ? 'border-2 border-[#234d39] bg-[#eef1eb] text-[#234d39] font-bold'
                      : isMarked
                        ? 'border-[#dbe3dc] bg-[#eef1eb] text-[#234d39]'
                        : isAnswered
                          ? 'border-slate-300 bg-white text-slate-800'
                          : 'border-slate-200 bg-slate-50 text-slate-500 hover:border-slate-300'
                  }`}
                >
                  {idx + 1}
                  {isAnswered && (
                    <span className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-emerald-500 text-white flex items-center justify-center border border-white">
                      <Check className="w-2.5 h-2.5 stroke-[3]" />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        ) : (
          <div className="space-y-1.5 max-h-[260px] overflow-y-auto pr-1">
            {questions.map((q, idx) => {
              const st = getStatus(q);
              const isCurrent = idx === currentIndex;
              const isAnswered = st === 'ANSWERED' || st === 'ANSWERED_AND_MARKED';
              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => onSelectQuestion(idx)}
                  className={`w-full text-left px-3 py-2 rounded-lg border text-xs flex items-center justify-between gap-2 cursor-pointer ${
                    isCurrent
                      ? 'border-[#234d39] bg-[#eef1eb] text-[#234d39] font-semibold'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <span className="truncate">
                    Q{idx + 1}. {q.questionText}
                  </span>
                  {isAnswered && <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Bottom Proctor Camera Dock (Matches Pod.ai Screenshot) */}
      <div className="border-t border-slate-200 bg-slate-50/80 p-3 space-y-2">
        <div className={hideVideoPreview ? 'hidden' : 'block'}>
          <div className="w-full h-36 bg-slate-950 rounded-xl overflow-hidden border border-slate-200 relative">
            <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover" />
            <span className="absolute top-2 right-2 px-1.5 py-0.5 bg-rose-600/90 rounded text-[9px] font-bold text-white uppercase">
              REC
            </span>
          </div>
        </div>

        <div className="flex items-center justify-between text-[11px] text-slate-500 px-1">
          <button
            type="button"
            onClick={() => setHideVideoPreview((v) => !v)}
            className="inline-flex items-center gap-1.5 hover:text-slate-800 font-medium cursor-pointer"
          >
            <span>{hideVideoPreview ? 'Click here to show video' : 'Click here to hide video'}</span>
            {hideVideoPreview ? <ChevronUp className="w-3.5 h-3.5 text-[#234d39]" /> : <ChevronDown className="w-3.5 h-3.5 text-[#234d39]" />}
          </button>

          <span className="inline-flex items-center gap-1 font-mono text-[10px]">
            <ShieldAlert className={`w-3 h-3 ${violationCount > 0 ? 'text-rose-600' : 'text-slate-400'}`} />
            {heartbeatCount}
          </span>
        </div>
      </div>
    </aside>
  );
};
