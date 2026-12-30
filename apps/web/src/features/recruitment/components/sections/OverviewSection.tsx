import React from 'react';
import {
  Briefcase,
  Users,
  FileCheck2,
  Award,
  ShieldCheck,
  ArrowRight,
} from 'lucide-react';
import type { RecruitmentDrive, ApplicationItem } from '../../types';

interface OverviewSectionProps {
  drives: RecruitmentDrive[];
  applications: ApplicationItem[];
  onNavigate: (section: any, driveId?: string) => void;
  isAdmin: boolean;
}

export const OverviewSection: React.FC<OverviewSectionProps> = ({
  drives,
  applications,
  onNavigate,
}) => {
  const activeDrives = drives.filter((d) => d.status === 'OPEN');
  const totalApps = applications.length;

  const shortlistedCount = applications.filter(
    (a) =>
      a.status === 'SHORTLISTED' ||
      a.status === 'ASSESSMENT_PENDING' ||
      a.status === 'ASSESSMENT_COMPLETED' ||
      a.status === 'SELECTED',
  ).length;

  const inExamCount = applications.filter(
    (a) => a.status === 'ASSESSMENT_PENDING' || a.status === 'ASSESSMENT_COMPLETED',
  ).length;

  const recruitedCount = applications.filter((a) => a.status === 'SELECTED').length;
  const yieldRate = totalApps > 0 ? ((recruitedCount / totalApps) * 100).toFixed(1) : '0.0';

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="px-1">
        <h2 className="text-2xl sm:text-3xl font-normal tracking-[-0.03em] text-[#111111] dark:text-stone-100 leading-tight">
          Recruitment Overview
        </h2>
        <p className="text-sm text-[#6b6b66] dark:text-zinc-400 mt-1">
          Candidate pipeline health and active intake drive activity.
        </p>
      </div>

      {/* Atrium Hero KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="atrium-grad-green rounded-3xl p-5 text-[#111111] flex flex-col justify-between min-h-[132px]">
          <span className="text-xs font-medium text-[#111111]/75">Total Applications</span>
          <div>
            <div className="atrium-dot-num text-3xl font-bold tabular-nums">{totalApps}</div>
            <span className="text-[11px] text-[#111111]/65 mt-0.5 block">Across all drives</span>
          </div>
        </div>

        <div className="rounded-3xl border border-black/[0.05] dark:border-white/10 bg-white dark:bg-[#161619] p-5 flex flex-col justify-between min-h-[132px]">
          <span className="text-xs font-medium text-[#6b6b66] dark:text-zinc-400">Shortlisted</span>
          <div>
            <div className="text-3xl font-normal tracking-[-0.03em] text-[#111111] dark:text-stone-100 tabular-nums">
              {shortlistedCount}
            </div>
            <span className="text-[11px] text-[#6b6b66] dark:text-zinc-400 mt-0.5 block">
              Qualified for exam
            </span>
          </div>
        </div>

        <div className="rounded-3xl border border-black/[0.05] dark:border-white/10 bg-white dark:bg-[#161619] p-5 flex flex-col justify-between min-h-[132px]">
          <span className="text-xs font-medium text-[#6b6b66] dark:text-zinc-400">In Evaluation</span>
          <div>
            <div className="text-3xl font-normal tracking-[-0.03em] text-[#111111] dark:text-stone-100 tabular-nums">
              {inExamCount}
            </div>
            <span className="text-[11px] text-[#6b6b66] dark:text-zinc-400 mt-0.5 block">
              Exam or review
            </span>
          </div>
        </div>

        <div className="atrium-grad-violet rounded-3xl p-5 text-white flex flex-col justify-between min-h-[132px]">
          <span className="text-xs font-medium text-white/85">Selected</span>
          <div>
            <div className="atrium-dot-num text-3xl font-bold tabular-nums">{recruitedCount}</div>
            <span className="text-[11px] text-white/80 mt-0.5 block">Yield: {yieldRate}%</span>
          </div>
        </div>
      </div>

      {/* Active Drives Snapshot */}
      <div className="rounded-3xl border border-black/[0.05] dark:border-white/10 bg-white dark:bg-[#161619] p-6 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Briefcase className="w-4 h-4 text-[#111111] dark:text-stone-100" />
            <h3 className="text-sm font-medium text-[#111111] dark:text-stone-100">
              Active Recruitment Drives
            </h3>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('drives')}
            className="rounded-full border border-black/[0.08] dark:border-white/10 px-3.5 py-1 text-xs font-medium text-[#111111] dark:text-white hover:bg-[#f2f2f0] dark:hover:bg-white/10 transition-colors cursor-pointer"
          >
            View all drives
          </button>
        </div>

        {activeDrives.length === 0 ? (
          <div className="rounded-2xl bg-[#f7f7f5] dark:bg-white/[0.04] py-8 px-4 text-center text-xs text-[#6b6b66] dark:text-zinc-400">
            No active open drives right now. Go to <strong className="text-[#111111] dark:text-white">Drives</strong> to publish an intake drive.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {activeDrives.map((drive) => {
              const driveApps = applications.filter((a) => a.drive_id === drive.id);
              return (
                <div
                  key={drive.id}
                  className="p-4 rounded-2xl bg-[#f7f7f5] dark:bg-white/[0.04] border border-black/[0.04] dark:border-white/10 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <h4 className="text-sm font-medium text-[#111111] dark:text-stone-100 truncate">
                      {drive.name}
                    </h4>
                    <span className="text-xs text-[#6b6b66] dark:text-zinc-400">
                      {driveApps.length} applications
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate('applications', drive.id)}
                    className="inline-flex h-8 shrink-0 items-center gap-1.5 px-3.5 text-xs font-medium text-white dark:text-[#111111] bg-[#111111] dark:bg-white hover:bg-[#27272a] dark:hover:bg-stone-200 rounded-full transition-colors cursor-pointer"
                  >
                    Manage
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Pipeline Quick Steps */}
      <div className="rounded-3xl border border-black/[0.05] dark:border-white/10 bg-white dark:bg-[#161619] p-6 space-y-3">
        <h3 className="text-xs font-medium text-[#8c8c85] dark:text-zinc-400">
          Pipeline stages
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
          {[
            { id: 'drives', label: 'Drives', desc: 'Create & publish', icon: Briefcase },
            { id: 'applications', label: 'Applications', desc: 'Screen profiles', icon: Users },
            { id: 'assessment', label: 'Assessments', desc: 'Conduct exams', icon: FileCheck2 },
            { id: 'evaluation', label: 'Evaluation', desc: 'Scores & review', icon: Award },
            { id: 'selection', label: 'Selection', desc: 'Provision devs', icon: ShieldCheck },
          ].map((step) => {
            const Icon = step.icon;
            return (
              <button
                key={step.id}
                type="button"
                onClick={() => onNavigate(step.id)}
                className="p-4 rounded-2xl bg-[#f7f7f5] dark:bg-white/[0.04] border border-black/[0.04] dark:border-white/10 text-left hover:border-black/[0.14] dark:hover:border-white/20 transition-all cursor-pointer"
              >
                <Icon className="w-4 h-4 text-[#111111] dark:text-stone-200 mb-2" />
                <p className="text-xs font-medium text-[#111111] dark:text-stone-100">{step.label}</p>
                <p className="text-[11px] text-[#6b6b66] dark:text-zinc-400 mt-0.5">{step.desc}</p>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
