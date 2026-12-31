import React from 'react';
import { cn } from '@/lib/utils';
import { Inbox } from 'lucide-react';

export interface EmptyStateProps {
  title: string;
  description?: string;
  icon?: React.ReactNode;
  actionLabel?: string;
  onAction?: () => void;
  className?: string;
  compact?: boolean;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  title,
  description,
  icon,
  actionLabel,
  onAction,
  className,
  compact = false,
}) => {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center rounded-3xl border border-black/[0.05] dark:border-[#262626] bg-white dark:bg-[#141414] text-center transition-all shadow-[0_2px_12px_-4px_rgba(17,17,17,0.04)] dark:shadow-none',
        compact ? 'p-6' : 'p-10 sm:p-12',
        className,
      )}
    >
      <div
        className={cn(
          'flex items-center justify-center rounded-full bg-[#f2f2f0] dark:bg-[#262626] text-[#111111] dark:text-[#f5f5f5] mb-4',
          compact ? 'h-10 w-10' : 'h-12 w-12',
        )}
      >
        {icon || <Inbox className={compact ? 'w-5 h-5' : 'w-5 h-5'} />}
      </div>
      <h3 className="text-sm font-medium text-[#111111] dark:text-stone-100 tracking-[-0.01em]">{title}</h3>
      {description && (
        <p className="mt-1.5 text-xs text-[#6b6b66] dark:text-zinc-400 max-w-sm leading-relaxed">{description}</p>
      )}
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-5 rounded-full bg-[#111111] dark:bg-white text-white dark:text-[#0a0a0a] hover:bg-[#27272a] dark:hover:bg-[#e5e5e5] px-5 py-2 text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
};

export interface EmptyTableStateProps {
  colSpan: number;
  title?: string;
  description?: string;
  icon?: React.ReactNode;
  actionLabel?: string;
  onAction?: () => void;
}

export const EmptyTableState: React.FC<EmptyTableStateProps> = ({
  colSpan,
  title = 'No records found',
  description = 'There are no active records matching this view or query.',
  icon,
  actionLabel,
  onAction,
}) => {
  return (
    <tr>
      <td colSpan={colSpan} className="py-12 px-4 text-center">
        <div className="flex flex-col items-center justify-center max-w-md mx-auto space-y-2.5">
          <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#f2f2f0] dark:bg-white/10 text-[#111111] dark:text-white">
            {icon || <Inbox className="w-5 h-5" />}
          </div>
          <div>
            <h4 className="text-xs font-medium text-[#111111] dark:text-stone-100">{title}</h4>
            <p className="text-[11px] text-[#6b6b66] dark:text-zinc-400 mt-0.5 leading-normal">{description}</p>
          </div>
          {actionLabel && onAction && (
            <button
              type="button"
              onClick={onAction}
              className="mt-2 rounded-full bg-[#f2f2f0] dark:bg-white/10 px-4 py-1.5 text-xs font-medium text-[#111111] dark:text-white hover:bg-[#e8e8e4] dark:hover:bg-white/15 transition-colors cursor-pointer"
            >
              {actionLabel}
            </button>
          )}
        </div>
      </td>
    </tr>
  );
};
