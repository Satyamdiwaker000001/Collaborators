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
      <div className="rounded-3xl border border-black/[0.05] dark:border-white/10 bg-white dark:bg-[#161619] p-4 shadow-[0_2px_12px_-4px_rgba(17,17,17,0.04)]">
        <div className="pb-3.5 border-b border-black/[0.06] dark:border-white/10 px-1">
          <h2 className="text-sm font-medium tracking-[-0.02em] text-[#111111] dark:text-stone-100">
            Recruitment Pipeline
          </h2>
          <div className="mt-1.5 flex items-center justify-between">
            <span className="text-[10px] font-medium uppercase tracking-wider text-[#6b6b66] dark:text-zinc-300 bg-[#f2f2f0] dark:bg-white/10 px-2.5 py-0.5 rounded-full">
              Workspace
            </span>
            <span className="text-[11px] text-[#8c8c85] dark:text-zinc-500">10 stages</span>
          </div>
        </div>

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
                className={`w-full flex items-center justify-between px-3.5 py-2.5 text-xs font-medium rounded-full transition-all cursor-pointer text-left ${
                  isActive
                    ? 'bg-[#111111] dark:bg-white text-white dark:text-[#111111]'
                    : 'text-[#6b6b66] dark:text-zinc-300 hover:text-[#111111] dark:hover:text-white hover:bg-[#f2f2f0] dark:hover:bg-white/[0.06]'
                }`}
              >
                <div className="flex items-center gap-2.5 truncate">
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      isActive ? 'text-current' : 'text-[#8c8c85] dark:text-zinc-500'
                    }`}
                  />
                  <span className="truncate">{item.label}</span>
                </div>
                {count > 0 && (
                  <span
                    className={`ml-2 min-w-[20px] h-5 px-1.5 rounded-full text-[10px] font-medium inline-flex items-center justify-center shrink-0 tabular-nums ${
                      isActive
                        ? 'bg-white/20 text-white dark:bg-black/15 dark:text-[#111111]'
                        : 'bg-[#f2f2f0] dark:bg-white/10 text-[#6b6b66] dark:text-zinc-300'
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
