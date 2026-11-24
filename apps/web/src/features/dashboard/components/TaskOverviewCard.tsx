import React from 'react';
import { Link } from 'react-router-dom';
import { CheckSquare, ArrowRight, Clock, AlertCircle } from 'lucide-react';
import { DashboardEmptyState, DashboardLoadingSkeleton } from './DashboardStates';

export interface TaskOverviewItem {
  id: string;
  title: string;
  projectName?: string;
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
  status: string;
  dueDate?: string;
  isOverdue?: boolean;
}

interface TaskOverviewCardProps {
  tasks: TaskOverviewItem[];
  title?: string;
  subtitle?: string;
  viewAllHref?: string;
  isLoading?: boolean;
}

export const TaskOverviewCard: React.FC<TaskOverviewCardProps> = ({
  tasks,
  title = 'My Tasks',
  subtitle = 'Assigned deliverables & deadlines',
  viewAllHref = '/tasks',
  isLoading = false,
}) => {
  if (isLoading) {
    return <DashboardLoadingSkeleton className="h-[300px]" lines={4} />;
  }

  const getPriorityBadge = (priority: string) => {
    switch (priority) {
      case 'URGENT':
      case 'HIGH':
        return 'bg-rose-50 text-rose-700 border-rose-200';
      case 'MEDIUM':
        return 'bg-amber-50 text-amber-700 border-amber-200';
      default:
        return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  return (
    <div className="glass-surface rounded-2xl p-6 shadow-xs flex flex-col justify-between h-[300px] border border-[#caf0f8]">
      <div>
        <div className="flex items-center justify-between pb-3 border-b border-[#caf0f8]/60">
          <div className="flex items-center gap-2">
            <CheckSquare className="w-4 h-4 text-[#0077b6]" />
            <h3 className="text-sm font-bold text-slate-900">{title}</h3>
          </div>
          {viewAllHref && (
            <Link
              to={viewAllHref}
              className="text-xs font-semibold text-[#0077b6] hover:text-[#00b4d8] flex items-center gap-1 transition-colors"
            >
              <span>View All</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          )}
        </div>

        <div className="divide-y divide-[#caf0f8]/40 mt-1 max-h-[195px] overflow-y-auto no-scrollbar pr-1">
          {tasks.length > 0 ? (
            tasks.map((task) => (
              <div key={task.id} className="py-2.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-slate-900 truncate">
                      {task.title}
                    </span>
                    <span
                      className={`text-[10px] font-bold px-1.5 py-0.2 rounded border ${getPriorityBadge(
                        task.priority,
                      )}`}
                    >
                      {task.priority}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 mt-1 text-[11px] text-slate-500 font-medium">
                    {task.projectName && (
                      <span className="text-slate-600 truncate max-w-[130px]">
                        {task.projectName}
                      </span>
                    )}
                    {task.dueDate && (
                      <span
                        className={`flex items-center gap-1 ${
                          task.isOverdue ? 'text-rose-600 font-bold' : 'text-slate-500'
                        }`}
                      >
                        {task.isOverdue ? (
                          <AlertCircle className="w-3 h-3 text-rose-600" />
                        ) : (
                          <Clock className="w-3 h-3 text-slate-400" />
                        )}
                        <span>{new Date(task.dueDate).toLocaleDateString()}</span>
                      </span>
                    )}
                  </div>
                </div>

                <Link
                  to={`${viewAllHref}/${task.id}`}
                  className="px-2.5 py-1 rounded-lg text-[11px] font-semibold text-[#0077b6] bg-[#caf0f8]/40 hover:bg-[#caf0f8] transition-colors shrink-0"
                >
                  Inspect
                </Link>
              </div>
            ))
          ) : (
            <DashboardEmptyState
              icon={CheckSquare}
              title="No tasks found"
              description="You have no tasks assigned in this status."
              className="py-10"
            />
          )}
        </div>
      </div>

      <div className="pt-2 border-t border-[#caf0f8]/40 flex items-center justify-between text-[11px] text-slate-500 font-medium">
        <span>{tasks.length} Assigned {tasks.length === 1 ? 'Task' : 'Tasks'}</span>
        <span className="text-slate-400">{subtitle}</span>
      </div>
    </div>
  );
};
