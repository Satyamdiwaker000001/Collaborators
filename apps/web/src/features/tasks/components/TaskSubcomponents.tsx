import React from 'react';
import {
  CheckCircle2,
  Clock,
  AlertCircle,
  HelpCircle,
  AlertTriangle,
  Calendar,
} from 'lucide-react';
import { TaskStatuses, TaskPriorities, type TaskStatus, type TaskPriority } from '@/types';
import { Avatar } from '@/components/ui/Avatar';

// =====================================================================
// 1. TaskStatusBadge
// =====================================================================
interface TaskStatusBadgeProps {
  status: TaskStatus | string;
  className?: string;
}

export const TaskStatusBadge: React.FC<TaskStatusBadgeProps> = ({ status, className = '' }) => {
  switch (status) {
    case TaskStatuses.COMPLETED:
    case 'VERIFIED':
      return (
        <span
          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 ${className}`}
        >
          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
          <span>Completed</span>
        </span>
      );
    case TaskStatuses.IN_PROGRESS:
      return (
        <span
          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#dbe3dc] text-[#234d39] border border-[#b7c9bd] ${className}`}
        >
          <Clock className="w-3 h-3 text-[#234d39]" />
          <span>In Progress</span>
        </span>
      );
    case TaskStatuses.IN_REVIEW:
    case 'SUBMITTED':
      return (
        <span
          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-700 border border-amber-200 ${className}`}
        >
          <AlertCircle className="w-3 h-3 text-amber-600" />
          <span>In Review</span>
        </span>
      );
    case TaskStatuses.BLOCKED:
    case 'REJECTED':
      return (
        <span
          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-200 ${className}`}
        >
          <AlertCircle className="w-3 h-3 text-rose-600" />
          <span>Blocked</span>
        </span>
      );
    case TaskStatuses.TODO:
    case 'PENDING':
    default:
      return (
        <span
          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-slate-100 text-slate-700 border border-slate-200 ${className}`}
        >
          <HelpCircle className="w-3 h-3 text-slate-400" />
          <span>To Do</span>
        </span>
      );
  }
};

// =====================================================================
// 2. TaskPriorityBadge
// =====================================================================
interface TaskPriorityBadgeProps {
  priority: TaskPriority | string;
  className?: string;
}

export const TaskPriorityBadge: React.FC<TaskPriorityBadgeProps> = ({ priority, className = '' }) => {
  switch (priority) {
    case TaskPriorities.CRITICAL:
    case 'URGENT':
      return (
        <span
          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider bg-rose-100 text-rose-800 border border-rose-300 ${className}`}
        >
          <AlertTriangle className="w-2.5 h-2.5" />
          <span>Critical</span>
        </span>
      );
    case TaskPriorities.HIGH:
      return (
        <span
          className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-amber-50 text-amber-800 border border-amber-200 ${className}`}
        >
          High
        </span>
      );
    case TaskPriorities.MEDIUM:
      return (
        <span
          className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold uppercase tracking-wider bg-[#dbe3dc]/50 text-[#234d39] border border-[#dbe3dc] ${className}`}
        >
          Medium
        </span>
      );
    case TaskPriorities.LOW:
    default:
      return (
        <span
          className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-medium uppercase tracking-wider bg-slate-100 text-slate-600 border border-slate-200 ${className}`}
        >
          Low
        </span>
      );
  }
};

// =====================================================================
// 3. TaskAssignee
// =====================================================================
interface TaskAssigneeProps {
  name?: string;
  email?: string;
  avatarUrl?: string;
  className?: string;
}

export const TaskAssignee: React.FC<TaskAssigneeProps> = ({
  name,
  email,
  avatarUrl,
  className = '',
}) => {
  const displayName = name || email || 'Unassigned';

  return (
    <div className={`flex items-center gap-2 min-w-0 ${className}`}>
      <Avatar
        name={displayName}
        src={avatarUrl}
        size="sm"
        className="border border-slate-200 shrink-0"
      />
      <div className="flex flex-col min-w-0">
        <span className="text-xs font-bold text-slate-800 truncate leading-tight">
          {displayName}
        </span>
        {email && name && (
          <span className="text-[10px] text-slate-400 truncate">
            {email}
          </span>
        )}
      </div>
    </div>
  );
};

// =====================================================================
// 4. TaskDeadline
// =====================================================================
interface TaskDeadlineProps {
  dueDate?: string | null;
  status?: string;
  className?: string;
}

export const TaskDeadline: React.FC<TaskDeadlineProps> = ({
  dueDate,
  status,
  className = '',
}) => {
  if (!dueDate) {
    return <span className={`text-xs text-slate-400 ${className}`}>No deadline</span>;
  }

  const due = new Date(dueDate);
  const now = new Date();
  const isOverdue = due < now && status !== 'COMPLETED' && status !== 'VERIFIED';

  return (
    <div className={`flex items-center gap-1.5 text-xs ${className}`}>
      <Calendar
        className={`w-3.5 h-3.5 ${isOverdue ? 'text-rose-600' : 'text-slate-400'}`}
      />
      <span className={isOverdue ? 'font-bold text-rose-600' : 'text-slate-600 font-medium'}>
        {due.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
      </span>
      {isOverdue && (
        <span className="px-1.5 py-0.2 rounded text-[10px] font-black uppercase tracking-wider bg-rose-100 text-rose-800">
          Overdue
        </span>
      )}
    </div>
  );
};
