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
    <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
      <div>
        <div className="flex items-center gap-3 flex-wrap">
          <h1 className="text-3xl font-normal tracking-[-0.03em] text-[#111111] dark:text-stone-100 leading-tight">
            Tasks
          </h1>
          <span className="inline-flex items-center rounded-full bg-white dark:bg-[#161619] border border-black/[0.06] dark:border-white/10 px-3 py-1 text-xs font-medium text-[#6b6b66] dark:text-zinc-300">
            {totalCount} total
          </span>
        </div>
        <p className="text-sm text-[#6b6b66] dark:text-zinc-400 mt-1">
          Deliverables, pull request links, and mentor verification pipelines.
        </p>
      </div>

      {canCreate && (
        <Button
          variant="primary"
          onClick={onCreateOpen}
          icon={<Plus className="w-4 h-4" />}
          className="shrink-0 self-start sm:self-auto"
        >
          Create Task
        </Button>
      )}
    </div>
  );
};
