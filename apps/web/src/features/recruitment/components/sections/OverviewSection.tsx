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
      a.status === 'SELECTED'
  ).length;

  const inExamCount = applications.filter(
    (a) => a.status === 'ASSESSMENT_PENDING' || a.status === 'ASSESSMENT_COMPLETED'
  ).length;

  const recruitedCount = applications.filter((a) => a.status === 'SELECTED').length;

  const yieldRate = totalApps > 0 ? ((recruitedCount / totalApps) * 100).toFixed(1) : '0.0';

  return (
    <div className="space-y-6">
      {/* Overview Header */}
      <div className="glass-surface rounded-2xl border border-[#dbe3dc] p-5 shadow-xs">
        <h2 className="text-base font-extrabold text-slate-900 tracking-tight">
          Recruitment Workspace Overview
        </h2>
        <p className="text-xs text-slate-500 mt-0.5">
          Real-time candidate pipeline health and recruitment drive activity.
        </p>

        {/* 4 Pipeline Stat Cards */}
        <div className="mt-4 grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-2xs">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
              Total Applications
            </span>
            <div className="text-2xl font-black text-slate-900 mt-1">{totalApps}</div>
            <span className="text-[11px] text-slate-400 mt-0.5 block">Across all hiring drives</span>
          </div>

          <div className="p-4 rounded-xl bg-[#eef1eb] border border-[#dbe3dc]/80 shadow-2xs">
            <span className="text-[10px] font-bold text-[#234d39] uppercase tracking-wider">
              Screened & Shortlisted
            </span>
            <div className="text-2xl font-black text-[#234d39] mt-1">{shortlistedCount}</div>
            <span className="text-[11px] text-[#234d39] mt-0.5 block">Qualified for technical round</span>
          </div>

          <div className="p-4 rounded-xl bg-[#eef1eb] border border-[#dbe3dc]/80 shadow-2xs">
            <span className="text-[10px] font-bold text-[#234d39] uppercase tracking-wider">
              Assessment & Evaluation
            </span>
            <div className="text-2xl font-black text-[#234d39] mt-1">{inExamCount}</div>
            <span className="text-[11px] text-[#234d39] mt-0.5 block">In test or review</span>
          </div>

          <div className="p-4 rounded-xl bg-emerald-50/60 border border-emerald-200/80 shadow-2xs">
            <span className="text-[10px] font-bold text-emerald-700 uppercase tracking-wider">
              Recruited Developers
            </span>
            <div className="text-2xl font-black text-emerald-700 mt-1">{recruitedCount}</div>
            <span className="text-[11px] text-emerald-600 mt-0.5 block">Yield ratio: {yieldRate}%</span>
          </div>
        </div>
      </div>

      {/* Active Drives Snapshot */}
      <div className="glass-surface rounded-2xl border border-[#dbe3dc] p-5 shadow-xs">
        <div className="flex items-center justify-between pb-3 border-b border-[#dbe3dc]/60">
          <div className="flex items-center gap-2">
            <Briefcase className="w-4.5 h-4.5 text-[#234d39]" />
            <h3 className="text-sm font-extrabold text-slate-900">Active Recruitment Drives</h3>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('drives')}
            className="text-xs font-bold text-[#234d39] hover:text-[#2f664c] transition-colors cursor-pointer"
          >
            View All Drives &rarr;
          </button>
        </div>

        {activeDrives.length === 0 ? (
          <div className="py-8 text-center text-xs text-slate-500">
            No active open drives right now. Go to <strong>Drives</strong> to publish an intake drive.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-4">
            {activeDrives.map((drive) => {
              const driveApps = applications.filter((a) => a.drive_id === drive.id);
              return (
                <div
                  key={drive.id}
                  className="p-4 rounded-xl bg-white border border-slate-200 flex items-center justify-between hover:border-[#b7c9bd] hover:shadow-xs transition-all"
                >
                  <div>
                    <h4 className="text-xs font-extrabold text-slate-900">{drive.name}</h4>
                    <span className="text-[11px] text-slate-500 font-medium">
                      {driveApps.length} candidate applications submitted
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate('applications', drive.id)}
                    className="inline-flex items-center gap-1 px-3 py-1 text-xs font-bold text-[#234d39] bg-[#eef1eb] hover:bg-[#dbe3dc] rounded-lg transition-colors cursor-pointer"
                  >
                    <span>Manage</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Quick Action Funnel Stepper */}
      <div className="glass-surface rounded-2xl border border-[#dbe3dc] p-5 shadow-xs">
        <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">
          Recruitment Workflow Pipeline
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          {[
            { id: 'drives', label: '1. Drives', desc: 'Create & Publish', icon: Briefcase },
            { id: 'applications', label: '2. Applications', desc: 'Screen Profiles', icon: Users },
            { id: 'assessments', label: '3. Assessments', desc: 'Conduct Exams', icon: FileCheck2 },
            { id: 'evaluation', label: '4. Evaluation', desc: 'Scores & Interview', icon: Award },
            { id: 'selection', label: '5. Final Selection', desc: 'Provision Devs', icon: ShieldCheck },
          ].map((step) => {
            const Icon = step.icon;
            return (
              <button
                key={step.id}
                type="button"
                onClick={() => onNavigate(step.id)}
                className="p-3 rounded-xl bg-white/80 border border-slate-200 text-left hover:border-[#b7c9bd] hover:shadow-2xs transition-all cursor-pointer group"
              >
                <Icon className="w-4 h-4 text-[#234d39] group-hover:scale-110 transition-transform mb-1.5" />
                <div className="text-xs font-bold text-slate-900">{step.label}</div>
                <div className="text-[10px] text-slate-400 mt-0.5">{step.desc}</div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
