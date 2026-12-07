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
    <div className="glass-surface rounded-2xl p-6 shadow-xs flex flex-col justify-between h-[300px] border border-[#dbe3dc]">
      <div>
        <div className="flex items-center justify-between pb-3 border-b border-[#dbe3dc]/60">
          <div className="flex items-center gap-2">
            <FolderKanban className="w-4 h-4 text-[#234d39]" />
            <h3 className="text-sm font-bold text-slate-900">{title}</h3>
          </div>
          {viewAllHref && (
            <Link
              to={viewAllHref}
              className="text-xs font-semibold text-[#234d39] hover:text-[#2f664c] flex items-center gap-1 transition-colors"
            >
              <span>View Projects</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          )}
        </div>

        <div className="divide-y divide-[#dbe3dc]/40 mt-1 max-h-[195px] overflow-y-auto no-scrollbar pr-1">
          {projects.length > 0 ? (
            projects.map((proj) => (
              <div key={proj.id} className="py-2.5 space-y-1.5">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="text-slate-800 truncate max-w-[240px]">
                    {proj.name}
                  </span>
                  <div className="flex items-center gap-2">
                    {proj.status && (
                      <span className="text-[10px] text-slate-400 font-medium uppercase">
                        {proj.status}
                      </span>
                    )}
                    <span className="text-[#234d39] font-bold">
                      {proj.progressPercentage}%
                    </span>
                  </div>
                </div>
                {/* Thin, clean progress bar */}
                <div className="w-full bg-[#dbe3dc]/70 rounded-full h-1.5 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-[#234d39] to-[#2f664c] rounded-full transition-all duration-500"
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

      <div className="pt-2 border-t border-[#dbe3dc]/40 flex items-center justify-between text-[11px] text-slate-500 font-medium">
        <span>{projects.length} Tracked {projects.length === 1 ? 'Project' : 'Projects'}</span>
        <span className="text-slate-400">{subtitle}</span>
      </div>
    </div>
  );
};
