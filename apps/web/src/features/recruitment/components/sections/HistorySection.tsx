import React, { useState, useMemo } from 'react';
import {
  Clock,
  Briefcase,
  Search,
  X,
} from 'lucide-react';
import type { RecruitmentDrive, ApplicationItem } from '../../types';
import { EmptyState } from '@/components/ui/EmptyState';

interface HistorySectionProps {
  drives: RecruitmentDrive[];
  applications: ApplicationItem[];
  isLoading: boolean;
  onSelectDrive: (driveId: string) => void;
  onNavigateToApplications: (driveId: string) => void;
}

interface HistoricalDriveMetrics {
  drive: RecruitmentDrive;
  totalApplications: number;
  totalScreened: number;
  totalAssessment: number;
  totalEvaluated: number;
  totalRecruited: number;
  selectionPercentage: string;
}

export const HistorySection: React.FC<HistorySectionProps> = ({
  drives,
  applications,
  onSelectDrive,
  onNavigateToApplications,
}) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [selectedReportDrive, setSelectedReportDrive] = useState<HistoricalDriveMetrics | null>(null);

  // Calculate drive-wise metrics
  const driveMetrics: HistoricalDriveMetrics[] = useMemo(() => {
    return drives.map((drive) => {
      const driveApps = applications.filter((app) => app.drive_id === drive.id);
      const totalApplications = driveApps.length;

      const totalScreened = driveApps.filter(
        (a) =>
          a.status === 'SHORTLISTED' ||
          a.status === 'ASSESSMENT_PENDING' ||
          a.status === 'ASSESSMENT_COMPLETED' ||
          a.status === 'SELECTED'
      ).length;

      const totalAssessment = driveApps.filter(
        (a) =>
          a.status === 'ASSESSMENT_PENDING' ||
          a.status === 'ASSESSMENT_COMPLETED' ||
          a.status === 'SELECTED' ||
          (a.assessment_assignments && a.assessment_assignments.length > 0)
      ).length;

      const totalEvaluated = driveApps.filter(
        (a) =>
          a.status === 'ASSESSMENT_COMPLETED' ||
          a.status === 'SELECTED' ||
          a.assessment_assignments?.some((asm) => asm.assessment_attempts?.some((att: any) => att.assessment_results))
      ).length;

      const totalRecruited = driveApps.filter((a) => a.status === 'SELECTED').length;

      const selectionPercentage =
        totalApplications > 0
          ? `${((totalRecruited / totalApplications) * 100).toFixed(1)}%`
          : '0.0%';

      return {
        drive,
        totalApplications,
        totalScreened,
        totalAssessment,
        totalEvaluated,
        totalRecruited,
        selectionPercentage,
      };
    });
  }, [drives, applications]);

  const filteredMetrics = useMemo(() => {
    return driveMetrics.filter((m) => {
      const matchesSearch =
        search.trim() === '' ||
        m.drive.name.toLowerCase().includes(search.toLowerCase()) ||
        (m.drive.description && m.drive.description.toLowerCase().includes(search.toLowerCase()));

      const matchesStatus = statusFilter === 'ALL' || m.drive.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [driveMetrics, search, statusFilter]);

  return (
    <div className="space-y-5">
      {/* Historical Reporting Header */}
      <div className="rounded-3xl border border-black/[0.05] dark:border-white/10 bg-white dark:bg-[#161619] p-5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-800 text-white shadow-2xs">
              <Clock className="w-4 h-4" />
            </div>
            <h2 className="text-base font-medium tracking-[-0.015em] text-[#111111] dark:text-stone-100 tracking-tight">
              Recruitment Drive History & Conversion Reports
            </h2>
          </div>
          <p className="text-xs text-[#6b6b66] dark:text-zinc-400 mt-1 max-w-xl">
            Audit-ready drive reporting: Review end-to-end applicant conversion funnels, screening rates, assessment participation, and final hire yield.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <div className="relative min-w-[220px]">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search historical drives..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 text-xs rounded-xl border border-slate-200 bg-white focus:outline-hidden focus:border-[#111111]"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="text-xs font-bold text-slate-700 bg-white border border-slate-200 rounded-xl px-3 py-1.5 focus:outline-hidden"
          >
            <option value="ALL">All Drives ({drives.length})</option>
            <option value="OPEN">Open (Live Intake)</option>
            <option value="CLOSED">Closed Drives</option>
            <option value="ARCHIVED">Archived Drives</option>
            <option value="DRAFT">Draft</option>
          </select>
        </div>
      </div>

      {/* Main Historical Table */}
      {filteredMetrics.length === 0 ? (
        <EmptyState
          title="No recruitment drives in history"
          description="Create and run recruitment drives to track candidate history and analytics."
          icon={<Clock className="w-6 h-6 text-slate-700" />}
        />
      ) : (
        <div className="rounded-3xl border border-black/[0.05] dark:border-white/10 bg-white dark:bg-[#161619] overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#e8e8e4]/40 border-b border-black/[0.06] dark:border-white/10 text-[#6b6b66] dark:text-zinc-300 font-bold uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="py-3 px-4">Drive Name</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Created Date</th>
                  <th className="py-3 px-4">Applicants</th>
                  <th className="py-3 px-4">Screened</th>
                  <th className="py-3 px-4">Assessed</th>
                  <th className="py-3 px-4">Recruited</th>
                  <th className="py-3 px-4">Selection %</th>
                  <th className="py-3 px-4 text-right">Report</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredMetrics.map((m) => (
                  <tr key={m.drive.id} className="hover:bg-slate-50/70 transition-colors">
                    {/* Drive Name */}
                    <td className="py-3 px-4 font-medium tracking-[-0.015em] text-[#111111] dark:text-stone-100">
                      <div>{m.drive.name}</div>
                      <div className="text-[11px] font-normal text-slate-400 line-clamp-1 max-w-xs">
                        {m.drive.description || 'General engineering talent acquisition'}
                      </div>
                    </td>

                    {/* Status Badge */}
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
                        {m.drive.status}
                      </span>
                    </td>

                    {/* Created Date */}
                    <td className="py-3 px-4 text-[#6b6b66] dark:text-zinc-400 text-[11px]">
                      {new Date(m.drive.created_at).toLocaleDateString()}
                    </td>

                    {/* Funnel Columns */}
                    <td className="py-3 px-4 font-bold text-[#111111] dark:text-stone-100">{m.totalApplications}</td>
                    <td className="py-3 px-4 font-bold text-[#111111]">{m.totalScreened}</td>
                    <td className="py-3 px-4 font-bold text-[#111111]">{m.totalAssessment}</td>
                    <td className="py-3 px-4 font-semibold tracking-[-0.02em] text-emerald-700">{m.totalRecruited}</td>

                    {/* Selection % */}
                    <td className="py-3 px-4 font-bold text-slate-800">
                      <span className="bg-emerald-50 text-emerald-800 px-2 py-0.5 rounded-md border border-emerald-200">
                        {m.selectionPercentage}
                      </span>
                    </td>

                    {/* Action Button */}
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedReportDrive(m)}
                        className="inline-flex items-center gap-1 px-3 py-1 text-xs font-bold text-[#111111] bg-[#f2f2f0] hover:bg-[#e8e8e4] border border-black/[0.06] dark:border-white/10 rounded-lg transition-colors cursor-pointer"
                      >
                        <span>View Report</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Read-Only Historical Drive Report Modal */}
      {selectedReportDrive && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="w-full max-w-2xl rounded-2xl bg-white border border-black/[0.06] dark:border-white/10 shadow-2xl p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-white">
                  <Briefcase className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-semibold tracking-[-0.02em] text-base text-[#111111] dark:text-stone-100">
                    {selectedReportDrive.drive.name}
                  </h3>
                  <span className="text-xs text-[#6b6b66] dark:text-zinc-400">
                    Drive Performance & Conversion Report
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedReportDrive(null)}
                className="text-slate-400 hover:text-[#6b6b66] dark:text-zinc-300"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Funnel Visual Bar */}
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
              <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                Applicant Conversion Funnel
              </span>
              <div className="grid grid-cols-4 gap-2 text-center">
                <div className="p-2.5 rounded-full bg-white border border-slate-200">
                  <span className="text-[10px] text-slate-400 uppercase font-bold">1. Applied</span>
                  <div className="text-base font-semibold tracking-[-0.02em] text-[#111111] dark:text-stone-100 mt-0.5">
                    {selectedReportDrive.totalApplications}
                  </div>
                </div>
                <div className="p-2.5 rounded-lg bg-[#f2f2f0] border border-black/[0.06] dark:border-white/10">
                  <span className="text-[10px] text-[#111111] uppercase font-bold">2. Screened</span>
                  <div className="text-base font-semibold tracking-[-0.02em] text-[#111111] mt-0.5">
                    {selectedReportDrive.totalScreened}
                  </div>
                </div>
                <div className="p-2.5 rounded-lg bg-[#f2f2f0] border border-black/[0.06] dark:border-white/10">
                  <span className="text-[10px] text-[#111111] uppercase font-bold">3. Assessed</span>
                  <div className="text-base font-semibold tracking-[-0.02em] text-[#111111] mt-0.5">
                    {selectedReportDrive.totalAssessment}
                  </div>
                </div>
                <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200">
                  <span className="text-[10px] text-emerald-700 uppercase font-bold">4. Recruited</span>
                  <div className="text-base font-semibold tracking-[-0.02em] text-emerald-800 mt-0.5">
                    {selectedReportDrive.totalRecruited}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs text-[#6b6b66] dark:text-zinc-300 pt-2 border-t border-slate-200/80">
                <span>Final Yield Ratio (Selected / Applied):</span>
                <span className="font-semibold tracking-[-0.02em] text-emerald-700 text-sm">
                  {selectedReportDrive.selectionPercentage}
                </span>
              </div>
            </div>

            {/* Drive Metadata */}
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-white border border-slate-200">
                <span className="text-[10px] text-slate-400 font-bold uppercase">Creation Date</span>
                <div className="font-bold text-slate-800 mt-0.5">
                  {new Date(selectedReportDrive.drive.created_at).toLocaleString()}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-white border border-slate-200">
                <span className="text-[10px] text-slate-400 font-bold uppercase">Status</span>
                <div className="font-bold text-slate-800 mt-0.5">
                  {selectedReportDrive.drive.status}
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  const driveId = selectedReportDrive.drive.id;
                  setSelectedReportDrive(null);
                  onSelectDrive(driveId);
                  onNavigateToApplications(driveId);
                }}
                className="px-4 py-2 text-xs font-bold text-white bg-[#111111] hover:bg-[#27272a] rounded-xl shadow-xs transition-colors cursor-pointer"
              >
                Inspect Live Drive Candidates
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
