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
        'flex flex-col items-center justify-center rounded-2xl border border-[#caf0f8] bg-white/70 backdrop-blur-xs text-center transition-all shadow-xs',
        compact ? 'p-6' : 'p-10 sm:p-12',
        className
      )}
    >
      <div
        className={cn(
          'flex items-center justify-center rounded-2xl bg-[#caf0f8]/60 text-[#0077b6] clay-icon-bubble mb-3.5',
          compact ? 'h-10 w-10' : 'h-13 w-13'
        )}
      >
        {icon || <Inbox className={compact ? 'w-5 h-5' : 'w-6 h-6'} />}
      </div>
      <h3 className="text-sm font-bold text-slate-900 tracking-tight">{title}</h3>
      {description && (
        <p className="mt-1.5 text-xs text-slate-500 max-w-sm leading-relaxed">{description}</p>
      )}
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-4 clay-btn-primary px-4 py-2 text-xs font-bold inline-flex items-center gap-1.5"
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
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#caf0f8]/50 text-[#0077b6] clay-icon-bubble">
            {icon || <Inbox className="w-5 h-5 text-[#0077b6]" />}
          </div>
          <div>
            <h4 className="text-xs font-bold text-slate-900">{title}</h4>
            <p className="text-[11px] text-slate-500 mt-0.5 leading-normal">{description}</p>
          </div>
          {actionLabel && onAction && (
            <button
              type="button"
              onClick={onAction}
              className="mt-2 text-xs font-bold text-[#0077b6] hover:text-[#00b4d8] underline decoration-[#90e0ef] underline-offset-2 transition-colors cursor-pointer"
            >
              {actionLabel}
            </button>
          )}
        </div>
      </td>
    </tr>
  );
};
