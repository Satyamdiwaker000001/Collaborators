import React from 'react';
import {
  Briefcase,
  Users,
  FileCheck2,
  Award,
  CheckCircle2,
  Clock,
  Sparkles,
} from 'lucide-react';

export type RecruitmentSection =
  | 'drives'
  | 'applications'
  | 'assessment'
  | 'evaluation'
  | 'merit'
  | 'selection'
  | 'history';

interface RecruitmentHeaderProps {
  activeSection: RecruitmentSection;
  onSelectSection: (section: RecruitmentSection) => void;
  counts: {
    drives: number;
    applications: number;
    assessment: number;
    evaluation: number;
    merit: number;
    selection: number;
    history: number;
  };
}

export const RecruitmentHeader: React.FC<RecruitmentHeaderProps> = ({
  activeSection,
  onSelectSection,
  counts,
}) => {
  const sections: {
    id: RecruitmentSection;
    label: string;
    icon: React.FC<{ className?: string }>;
    count: number;
  }[] = [
    { id: 'drives', label: 'Drives', icon: Briefcase, count: counts.drives },
    { id: 'applications', label: 'Applications', icon: Users, count: counts.applications },
    { id: 'assessment', label: 'Assessment', icon: FileCheck2, count: counts.assessment },
    { id: 'evaluation', label: 'Evaluation', icon: Award, count: counts.evaluation },
    { id: 'merit', label: 'Merit List', icon: Sparkles, count: counts.merit },
    { id: 'selection', label: 'Final Selected', icon: CheckCircle2, count: counts.selection },
    { id: 'history', label: 'History', icon: Clock, count: counts.history },
  ];

  return (
    <div className="rounded-full border border-black/[0.05] dark:border-white/10 bg-white dark:bg-[#161619] p-1.5 shadow-[0_2px_12px_-4px_rgba(17,17,17,0.04)]">
      <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
        {sections.map((sec) => {
          const Icon = sec.icon;
          const isActive = activeSection === sec.id;
          return (
            <button
              key={sec.id}
              onClick={() => onSelectSection(sec.id)}
              type="button"
              className={`h-9 px-3.5 text-xs font-medium rounded-full transition-all cursor-pointer flex items-center gap-2 whitespace-nowrap ${
                isActive
                  ? 'bg-[#111111] dark:bg-white text-white dark:text-[#111111]'
                  : 'text-[#6b6b66] dark:text-zinc-300 hover:text-[#111111] dark:hover:text-white hover:bg-[#f2f2f0] dark:hover:bg-white/[0.06]'
              }`}
            >
              <Icon className="w-3.5 h-3.5 text-current" />
              <span>{sec.label}</span>
              <span
                className={`min-w-[18px] h-[18px] px-1.5 rounded-full text-[10px] font-medium inline-flex items-center justify-center tabular-nums ${
                  isActive
                    ? 'bg-white/20 text-white dark:bg-black/15 dark:text-[#111111]'
                    : 'bg-[#f2f2f0] dark:bg-white/10 text-[#6b6b66] dark:text-zinc-300'
                }`}
              >
                {sec.count}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
