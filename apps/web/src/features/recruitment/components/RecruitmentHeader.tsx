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
  const sections: { id: RecruitmentSection; label: string; icon: React.FC<{ className?: string }>; count: number }[] = [
    { id: 'drives', label: '1. Drives', icon: Briefcase, count: counts.drives },
    { id: 'applications', label: '2. Applications', icon: Users, count: counts.applications },
    { id: 'assessment', label: '3. Assessment', icon: FileCheck2, count: counts.assessment },
    { id: 'evaluation', label: '4. Evaluation', icon: Award, count: counts.evaluation },
    { id: 'merit', label: '5. Merit List', icon: Sparkles, count: counts.merit },
    { id: 'selection', label: '6. Final Selected', icon: CheckCircle2, count: counts.selection },
    { id: 'history', label: '7. History', icon: Clock, count: counts.history },
  ];

  return (
    <div className="border-b border-[#caf0f8] glass-surface rounded-2xl px-3 pt-1.5 shadow-xs">
      <div className="flex space-x-1 sm:space-x-2 overflow-x-auto no-scrollbar">
        {sections.map((sec) => {
          const Icon = sec.icon;
          const isActive = activeSection === sec.id;
          return (
            <button
              key={sec.id}
              onClick={() => onSelectSection(sec.id)}
              type="button"
              className={`py-3 px-3.5 text-xs font-bold border-b-2 transition-all cursor-pointer flex items-center gap-2 whitespace-nowrap ${
                isActive
                  ? 'border-[#0077b6] text-[#0077b6]'
                  : 'border-transparent text-slate-500 hover:text-slate-900 hover:border-[#90e0ef]'
              }`}
            >
              <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-[#0077b6]' : 'text-slate-400'}`} />
              <span>{sec.label}</span>
              <span
                className={`px-1.5 py-0.2 rounded-full text-[10px] transition-colors ${
                  isActive
                    ? 'bg-[#caf0f8] text-[#0077b6] font-extrabold'
                    : 'bg-slate-100 text-slate-500'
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
