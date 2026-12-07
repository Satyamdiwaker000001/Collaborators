import React, { useState, useMemo, useEffect } from 'react';
import {
  Video,
  ChevronLeft,
  ChevronRight,
  Search,
  Maximize2,
  X,
  ShieldAlert,
  Radio,
  Grid2x2,
  LayoutGrid,
} from 'lucide-react';
import { RemoteCandidateVideoFeed } from '../RemoteCandidateVideoFeed';
import type { InvigilationSessionItem } from '@/types';

type GridPreset = 4 | 6 | 9 | 12;
type StatusFilter = 'ALL' | 'ACTIVE' | 'FLAGGED' | 'DISCONNECTED';

interface LiveCctvSurveillanceGridProps {
  sessions: InvigilationSessionItem[];
  title?: string;
  subtitle?: string;
  compactEmpty?: boolean;
}

const GRID_PRESETS: { size: GridPreset; label: string; colsClass: string }[] = [
  { size: 4, label: '2×2 (4)', colsClass: 'grid-cols-1 sm:grid-cols-2' },
  { size: 6, label: '3×2 (6)', colsClass: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3' },
  { size: 9, label: '3×3 (9)', colsClass: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3' },
  { size: 12, label: '4×3 (12)', colsClass: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4' },
];

export const LiveCctvSurveillanceGrid: React.FC<LiveCctvSurveillanceGridProps> = ({
  sessions,
  title = 'Live CCTV Proctoring Wall',
  subtitle = 'Real-time candidate camera feeds with paginated grid sizing and violation monitoring.',
  compactEmpty = false,
}) => {
  const [pageSize, setPageSize] = useState<GridPreset>(6);
  const [currentPage, setCurrentPage] = useState(1);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [spotlightSession, setSpotlightSession] = useState<InvigilationSessionItem | null>(null);

  const filteredSessions = useMemo(() => {
    const q = search.trim().toLowerCase();
    return sessions.filter((s) => {
      if (q && !s.candidateEmail.toLowerCase().includes(q)) return false;
      if (statusFilter === 'FLAGGED' && s.violationCount === 0 && s.status !== 'FLAGGED') return false;
      if (statusFilter === 'DISCONNECTED' && s.cameraStatus !== 'DISCONNECTED' && s.status !== 'DISCONNECTED') {
        return false;
      }
      if (statusFilter === 'ACTIVE' && s.status !== 'ACTIVE') return false;
      return true;
    });
  }, [sessions, search, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredSessions.length / pageSize));

  // Keep currentPage valid when filters or pageSize change
  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const startIndex = (currentPage - 1) * pageSize;
  const paginatedSessions = filteredSessions.slice(startIndex, startIndex + pageSize);
  const activePreset = GRID_PRESETS.find((p) => p.size === pageSize) || GRID_PRESETS[1];

  const flaggedCount = sessions.filter((s) => s.violationCount > 0 || s.status === 'FLAGGED').length;

  return (
    <div className="rounded-2xl border border-slate-200/90 bg-white shadow-xs overflow-hidden">
      {/* CCTV Control Header */}
      <div className="px-5 py-4 border-b border-slate-200/80 bg-slate-950 text-slate-100 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
            <Video className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold tracking-tight text-white">{title}</h3>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-[10px] font-semibold text-emerald-300">
                <Radio className="w-3 h-3 animate-pulse" />
                {sessions.length} Live
              </span>
              {flaggedCount > 0 && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-500/15 border border-rose-500/30 text-[10px] font-semibold text-rose-300">
                  <ShieldAlert className="w-3 h-3" />
                  {flaggedCount} Flagged
                </span>
              )}
            </div>
            <p className="text-[11px] text-slate-400 mt-0.5">{subtitle}</p>
          </div>
        </div>

        {/* Grid Density Selector & Search */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Search candidate email..."
              className="pl-8 pr-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-[#dbe3dc] w-44"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as StatusFilter);
              setCurrentPage(1);
            }}
            className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-slate-200 focus:outline-none focus:border-[#dbe3dc]"
          >
            <option value="ALL">All Feeds ({sessions.length})</option>
            <option value="ACTIVE">Active Only</option>
            <option value="FLAGGED">Flagged ({flaggedCount})</option>
            <option value="DISCONNECTED">Cam Disconnected</option>
          </select>

          <div className="flex items-center bg-slate-900 border border-slate-700 rounded-lg p-0.5">
            <span className="px-2 text-[10px] text-slate-400 flex items-center gap-1">
              {pageSize <= 4 ? <Grid2x2 className="w-3 h-3" /> : <LayoutGrid className="w-3 h-3" />}
              Grid:
            </span>
            {GRID_PRESETS.map((preset) => (
              <button
                key={preset.size}
                type="button"
                onClick={() => {
                  setPageSize(preset.size);
                  setCurrentPage(1);
                }}
                className={`px-2 py-1 rounded text-[11px] font-mono transition-colors cursor-pointer ${
                  pageSize === preset.size
                    ? 'bg-[#234d39] text-white font-semibold'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* CCTV Camera Grid */}
      <div className="p-5 bg-slate-900/5">
        {filteredSessions.length === 0 ? (
          <div className={`${compactEmpty ? 'py-6' : 'py-10'} text-center`}>
            <Video className="w-7 h-7 text-slate-300 mx-auto mb-2" />
            <p className="text-xs font-medium text-slate-500">
              {sessions.length === 0
                ? 'No active examination candidate sessions currently streaming.'
                : 'No candidate camera feeds match the selected filter.'}
            </p>
          </div>
        ) : (
          <>
            <div className={`grid ${activePreset.colsClass} gap-4`}>
              {paginatedSessions.map((sess, idx) => {
                const channelNumber = String(startIndex + idx + 1).padStart(2, '0');
                return (
                  <div
                    key={sess.id}
                    className="rounded-xl border border-slate-200 bg-white overflow-hidden shadow-xs flex flex-col"
                  >
                    {/* Channel Header Bar */}
                    <div className="px-3 py-1.5 bg-slate-950 text-slate-200 flex items-center justify-between text-[11px]">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-mono font-bold text-emerald-400">CAM-{channelNumber}</span>
                        <span className="text-slate-400 truncate">{sess.candidateEmail}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSpotlightSession(sess)}
                        title="Enlarge CCTV Feed"
                        className="text-slate-400 hover:text-white p-0.5 rounded cursor-pointer shrink-0"
                      >
                        <Maximize2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <RemoteCandidateVideoFeed
                      assignmentId={sess.assignmentId}
                      candidateEmail={sess.candidateEmail}
                      cameraStatus={sess.cameraStatus}
                    />

                    <div className="px-3 py-2 bg-slate-50 border-t border-slate-200 text-[11px] flex items-center justify-between gap-2">
                      <span className="text-slate-500">
                        State: <strong className="text-slate-800">{sess.status}</strong>
                      </span>
                      <span
                        className={`font-semibold px-1.5 py-0.5 rounded ${
                          sess.violationCount > 0
                            ? 'bg-rose-100 text-rose-700'
                            : 'bg-slate-200/70 text-slate-600'
                        }`}
                      >
                        Flags: {sess.violationCount}
                      </span>
                      <span className="text-[10px] text-slate-400 font-mono">
                        {new Date(sess.lastHeartbeatAt).toLocaleTimeString()}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Pagination Footer */}
            <div className="mt-5 pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
              <span>
                Showing <strong>{startIndex + 1}</strong>–
                <strong>{Math.min(startIndex + pageSize, filteredSessions.length)}</strong> of{' '}
                <strong>{filteredSessions.length}</strong> camera feeds (Page {currentPage} of {totalPages})
              </span>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1 font-medium cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  Prev
                </button>

                {Array.from({ length: totalPages }, (_, i) => i + 1)
                  .slice(Math.max(0, currentPage - 3), Math.min(totalPages, currentPage + 2))
                  .map((pageNum) => (
                    <button
                      key={pageNum}
                      type="button"
                      onClick={() => setCurrentPage(pageNum)}
                      className={`w-8 h-8 rounded-lg font-mono text-xs border transition-colors cursor-pointer ${
                        pageNum === currentPage
                          ? 'bg-[#234d39] border-indigo-600 text-white font-bold'
                          : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {pageNum}
                    </button>
                  ))}

                <button
                  type="button"
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1 font-medium cursor-pointer"
                >
                  Next
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Spotlight Enlarge CCTV Modal */}
      {spotlightSession && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-2xl rounded-2xl bg-slate-950 border border-slate-800 overflow-hidden shadow-2xl text-slate-100">
            <div className="px-5 py-3.5 border-b border-slate-800 flex items-center justify-between">
              <div>
                <h4 className="text-sm font-bold text-white flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
                  Spotlight CCTV Feed — {spotlightSession.candidateEmail}
                </h4>
                <p className="text-[11px] text-slate-400">
                  State: {spotlightSession.status} · Camera: {spotlightSession.cameraStatus} · Flags:{' '}
                  {spotlightSession.violationCount}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSpotlightSession(null)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <RemoteCandidateVideoFeed
                assignmentId={spotlightSession.assignmentId}
                candidateEmail={spotlightSession.candidateEmail}
                cameraStatus={spotlightSession.cameraStatus}
              />

              <div className="rounded-xl bg-slate-900 border border-slate-800 p-4">
                <h5 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                  Logged Proctoring Notes ({spotlightSession.violationNotes?.length || 0})
                </h5>
                {!spotlightSession.violationNotes || spotlightSession.violationNotes.length === 0 ? (
                  <p className="text-xs text-slate-500 italic">No violations recorded for this candidate.</p>
                ) : (
                  <ul className="space-y-1.5 max-h-40 overflow-y-auto text-xs text-rose-300 font-mono">
                    {spotlightSession.violationNotes.map((note, idx) => (
                      <li key={idx} className="bg-rose-500/10 border border-rose-500/20 rounded px-2.5 py-1.5">
                        {note}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
