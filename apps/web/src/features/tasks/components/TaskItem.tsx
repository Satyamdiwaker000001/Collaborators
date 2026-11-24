import React from 'react';
import { Link } from 'react-router-dom';
import { Eye, ArrowRight, FolderGit2 } from 'lucide-react';
import type { TaskItem as TaskItemType } from '@/types';
import {
  TaskStatusBadge,
  TaskPriorityBadge,
  TaskAssignee,
  TaskDeadline,
} from './TaskSubcomponents';

interface TaskItemProps {
  task: TaskItemType;
  projectName?: string;
  projectCode?: string;
  assigneeName?: string;
  assigneeEmail?: string;
}

export const TaskItem: React.FC<TaskItemProps> = ({
  task,
  projectName,
  projectCode,
  assigneeName,
  assigneeEmail,
}) => {
  return (
    <div className="group w-full rounded-2xl border border-slate-200/90 transition-all duration-200 bg-white/80 hover:bg-white hover:border-[#0077b6]/40 shadow-2xs hover:shadow-xs">
      {/* ============================================================== */}
      {/* DESKTOP LAYOUT (Hidden on mobile/tablet)                       */}
      {/* ============================================================== */}
      <div className="hidden lg:flex items-center justify-between gap-4 px-5 py-3.5">
        {/* Left: Task Identity & Title */}
        <div className="flex-1 min-w-[260px] max-w-md">
          <Link
            to={`/tasks/${task.id}`}
            className="text-sm font-bold text-slate-900 group-hover:text-[#0077b6] transition-colors line-clamp-1"
          >
            {task.title}
          </Link>
          {task.description && (
            <p className="text-xs text-slate-500 line-clamp-1 mt-0.5">
              {task.description}
            </p>
          )}
        </div>

        {/* Project Context */}
        <div className="w-[160px] shrink-0 min-w-0">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800 truncate">
            <FolderGit2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span className="truncate">{projectName || 'Project'}</span>
          </div>
          {projectCode && (
            <span className="text-[10px] text-slate-400 font-medium block mt-0.5">
              {projectCode}
            </span>
          )}
        </div>

        {/* Assignee */}
        <div className="w-[160px] shrink-0">
          <TaskAssignee name={assigneeName} email={assigneeEmail} />
        </div>

        {/* Status & Priority */}
        <div className="w-[190px] shrink-0 flex items-center gap-2">
          <TaskStatusBadge status={task.status} />
          <TaskPriorityBadge priority={task.priority} />
        </div>

        {/* Deadline */}
        <div className="w-[130px] shrink-0">
          <TaskDeadline dueDate={task.dueDate} status={task.status} />
        </div>

        {/* Inspect Action */}
        <div className="shrink-0 flex items-center justify-end">
          <Link
            to={`/tasks/${task.id}`}
            className="inline-flex items-center gap-1 px-3 py-1 rounded-xl text-xs font-semibold text-[#0077b6] bg-[#caf0f8]/40 hover:bg-[#caf0f8] transition-colors"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Inspect</span>
          </Link>
        </div>
      </div>

      {/* ============================================================== */}
      {/* MOBILE & TABLET STACKED CARD                                   */}
      {/* ============================================================== */}
      <div className="flex lg:hidden flex-col p-4 space-y-3">
        {/* Title & Priority */}
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <Link
              to={`/tasks/${task.id}`}
              className="text-sm font-bold text-slate-900 group-hover:text-[#0077b6] transition-colors line-clamp-2"
            >
              {task.title}
            </Link>
            {projectName && (
              <span className="text-xs text-slate-500 font-medium flex items-center gap-1 mt-1">
                <FolderGit2 className="w-3.5 h-3.5 text-slate-400" />
                <span>{projectName}</span>
              </span>
            )}
          </div>
          <div className="shrink-0">
            <TaskPriorityBadge priority={task.priority} />
          </div>
        </div>

        {/* Status & Deadline */}
        <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2 flex-wrap">
          <TaskStatusBadge status={task.status} />
          <TaskDeadline dueDate={task.dueDate} status={task.status} />
        </div>

        {/* Assignee & Inspect CTA */}
        <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-3">
          <TaskAssignee name={assigneeName} email={assigneeEmail} />
          <Link
            to={`/tasks/${task.id}`}
            className="inline-flex items-center gap-1 px-3 py-1 rounded-xl text-xs font-semibold text-[#0077b6] bg-[#caf0f8]/40 hover:bg-[#caf0f8] transition-colors shrink-0"
          >
            <span>View Details</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
};
