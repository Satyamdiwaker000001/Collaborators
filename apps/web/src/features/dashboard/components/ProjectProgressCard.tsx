import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, FolderKanban } from 'lucide-react';
import { DashboardEmptyState, DashboardLoadingSkeleton } from './DashboardStates';

export interface ProjectProgressItem {
  id: string;
  name: string;
  progressPercentage: number;
  status?: string;
}

interface ProjectProgressCardProps {
  projects: ProjectProgressItem[];
  title?: string;
  subtitle?: string;
  viewAllHref?: string;
  isLoading?: boolean;
}

export const ProjectProgressCard: React.FC<ProjectProgressCardProps> = ({
  projects,
  title = 'Project Progress',
  subtitle = 'Delivery velocity & milestones',
  viewAllHref = '/projects',
  isLoading = false,
}) => {
  if (isLoading) {
    return <DashboardLoadingSkeleton className="h-[300px]" lines={4} />;
  }

  return (
    <div className="glass-surface rounded-2xl p-4 sm:p-6 shadow-xs flex flex-col justify-between min-h-[260px] border border-[#e8e8e4] dark:border-[#262626] w-full min-w-0 overflow-hidden">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#e8e8e4]/60 dark:border-[#262626]">
          <div className="flex items-center gap-2 min-w-0">
            <FolderKanban className="w-4 h-4 text-[#111111] dark:text-white shrink-0" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">{title}</h3>
          </div>
          {viewAllHref && (
            <Link
              to={viewAllHref}
              className="text-xs font-semibold text-[#111111] dark:text-white hover:opacity-75 flex items-center gap-1 transition-colors shrink-0"
            >
              <span>View Projects</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          )}
        </div>

        <div className="divide-y divide-[#e8e8e4]/40 dark:divide-[#262626] mt-1 max-h-[210px] overflow-y-auto no-scrollbar pr-1">
          {projects.length > 0 ? (
            projects.map((proj) => (
              <div key={proj.id} className="py-2.5 space-y-1.5 min-w-0">
                <div className="flex items-center justify-between gap-2 text-xs font-semibold min-w-0">
                  <span className="text-slate-800 dark:text-[#f5f5f5] truncate min-w-0 flex-1">
                    {proj.name}
                  </span>
                  <div className="flex items-center gap-2 shrink-0">
                    {proj.status && (
                      <span className="hidden sm:inline text-[10px] text-slate-400 font-medium uppercase">
                        {proj.status}
                      </span>
                    )}
                    <span className="text-[#111111] dark:text-white font-bold tabular-nums">
                      {proj.progressPercentage}%
                    </span>
                  </div>
                </div>
                {/* Thin, clean progress bar */}
                <div className="w-full bg-[#e8e8e4]/70 rounded-full h-1.5 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-[#111111] to-[#3f3f46] rounded-full transition-all duration-500"
                    style={{ width: `${Math.min(100, Math.max(0, proj.progressPercentage))}%` }}
                  />
                </div>
              </div>
            ))
          ) : (
            <DashboardEmptyState
              icon={FolderKanban}
              title="No active projects"
              description="No active projects match your authorized view."
              className="py-10"
            />
          )}
        </div>
      </div>

      <div className="pt-2 border-t border-[#e8e8e4]/40 flex items-center justify-between text-[11px] text-slate-500 font-medium">
        <span>{projects.length} Tracked {projects.length === 1 ? 'Project' : 'Projects'}</span>
        <span className="text-slate-400">{subtitle}</span>
      </div>
    </div>
  );
};
