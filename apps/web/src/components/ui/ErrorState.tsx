import React from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface ErrorStateProps {
  title?: string;
  message?: string;
  onRetry?: () => void;
  className?: string;
  compact?: boolean;
}

export const ErrorState: React.FC<ErrorStateProps> = ({
  title = 'Unable to load content',
  message = 'An unexpected network error occurred while retrieving data.',
  onRetry,
  className,
  compact = false,
}) => {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center rounded-2xl border border-rose-200/90 bg-rose-50/50 backdrop-blur-xs text-center transition-all shadow-xs',
        compact ? 'p-6' : 'p-10',
        className
      )}
    >
      <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-rose-100/90 text-rose-600 mb-3 shadow-xs">
        <AlertCircle className="w-5 h-5" />
      </div>
      <h3 className="text-sm font-bold text-rose-950">{title}</h3>
      {message && <p className="mt-1 text-xs text-rose-700/90 max-w-sm leading-relaxed">{message}</p>}
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-4 px-3.5 py-1.5 rounded-xl border border-rose-300 bg-white hover:bg-rose-50/80 text-rose-800 text-xs font-bold inline-flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Try Again</span>
        </button>
      )}
    </div>
  );
};
