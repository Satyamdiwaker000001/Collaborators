import React from 'react';
import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/Button';

interface TaskHeaderProps {
  totalCount: number;
  canCreate: boolean;
  onCreateOpen: () => void;
}

export const TaskHeader: React.FC<TaskHeaderProps> = ({
  totalCount,
  canCreate,
  onCreateOpen,
}) => {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-2 border-b border-[#caf0f8]/50">
      <div>
        <div className="flex items-center gap-2.5">
          <h1 className="text-2xl font-black tracking-tight text-slate-900">
            Tasks Directory
          </h1>
          <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#caf0f8] text-[#0077b6]">
            {totalCount} Total
          </span>
        </div>
        <p className="text-xs text-slate-500 font-medium mt-1">
          Track project milestones, sprint deliverables, assignments, and review pipelines.
        </p>
      </div>

      {canCreate && (
        <Button
          variant="primary"
          onClick={onCreateOpen}
          className="clay-btn-primary px-4 py-2 text-xs font-bold inline-flex items-center gap-2 shadow-xs shrink-0 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Create Task</span>
        </Button>
      )}
    </div>
  );
};
