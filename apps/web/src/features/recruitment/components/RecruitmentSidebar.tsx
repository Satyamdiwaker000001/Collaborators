import React from 'react';
import {
  LayoutDashboard,
  Briefcase,
  Users,
  Filter,
  FileCheck2,
  Award,
  Sparkles,
  CheckCircle2,
  ShieldCheck,
  Clock,
} from 'lucide-react';

export type RecruitmentSection =
  | 'overview'
  | 'drives'
  | 'applications'
  | 'screening'
  | 'assessment'
  | 'evaluation'
  | 'merit'
  | 'selection'
  | 'onboarding'
  | 'history';

interface RecruitmentSidebarProps {
  activeSection: RecruitmentSection;
  onSelectSection: (section: RecruitmentSection) => void;
  counts: Partial<Record<RecruitmentSection, number>>;
}

interface NavItem {
  id: RecruitmentSection;
  label: string;
  icon: React.FC<{ className?: string }>;
}

export const RecruitmentSidebar: React.FC<RecruitmentSidebarProps> = ({
  activeSection,
  onSelectSection,
  counts,
}) => {
  const navItems: NavItem[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'drives', label: 'Drives', icon: Briefcase },
    { id: 'applications', label: 'Applications', icon: Users },
    { id: 'screening', label: 'Screening', icon: Filter },
    { id: 'assessment', label: 'Assessments', icon: FileCheck2 },
    { id: 'evaluation', label: 'Evaluation', icon: Award },
    { id: 'merit', label: 'Merit List', icon: Sparkles },
    { id: 'selection', label: 'Final Selection', icon: CheckCircle2 },
    { id: 'onboarding', label: 'Onboarding', icon: ShieldCheck },
    { id: 'history', label: 'History', icon: Clock },
  ];

  return (
    <aside className="w-full lg:w-64 shrink-0">
      <div className="glass-surface rounded-2xl border border-[#dbe3dc] dark:border-slate-800 p-4 shadow-xs">
        {/* Header Title */}
        <div className="pb-3 border-b border-[#dbe3dc] dark:border-slate-800">
          <h2 className="text-sm font-extrabold text-slate-900 dark:text-slate-100 tracking-tight flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[#234d39] dark:bg-[#2f664c] animate-pulse" />
            Recruitment Management
          </h2>
          <div className="mt-1 flex items-center justify-between">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#234d39] dark:text-[#2f664c] bg-[#dbe3dc]/60 dark:bg-sky-950/70 px-2 py-0.5 rounded-md">
              WORKSPACE
            </span>
            <span className="text-[10px] text-slate-400 dark:text-slate-500 font-semibold">10 Stages</span>
          </div>
        </div>

        {/* Navigation Items List */}
        <nav className="mt-3 space-y-1" aria-label="Recruitment stages">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            const count = counts[item.id] ?? 0;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectSection(item.id)}
                className={`w-full flex items-center justify-between px-3 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer text-left ${
                  isActive
                    ? 'bg-[#234d39] dark:bg-[#234d39] text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-[#dbe3dc]/30 dark:hover:bg-slate-800/60'
                }`}
              >
                <div className="flex items-center gap-2.5 truncate">
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      isActive ? 'text-white' : 'text-slate-400 dark:text-slate-500 group-hover:text-slate-600 dark:group-hover:text-slate-300'
                    }`}
                  />
                  <span className="truncate">{item.label}</span>
                </div>
                {count > 0 && (
                  <span
                    className={`ml-2 px-1.5 py-0.2 rounded-full text-[10px] font-extrabold shrink-0 ${
                      isActive ? 'bg-white/20 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>
    </aside>
  );
};
