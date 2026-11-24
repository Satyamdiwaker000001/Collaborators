import React from 'react';
import { LucideIcon, AlertCircle, AlertTriangle, Inbox, RefreshCw } from 'lucide-react';

// =====================================================================
// 1. Loading Skeleton
// =====================================================================
interface SkeletonCardProps {
  className?: string;
  lines?: number;
}

export const DashboardLoadingSkeleton: React.FC<SkeletonCardProps> = ({
  className = 'h-[280px]',
  lines = 4,
}) => {
  return (
    <div
      className={`glass-surface rounded-2xl p-6 border border-[#caf0f8] shadow-xs animate-pulse flex flex-col justify-between ${className}`}
    >
      <div className="space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-[#caf0f8]/40">
          <div className="h-4 w-32 bg-slate-200 rounded-md" />
          <div className="h-3 w-16 bg-slate-200 rounded-md" />
        </div>
        <div className="space-y-3">
          {Array.from({ length: lines }).map((_, idx) => (
            <div key={idx} className="flex items-center justify-between gap-4">
              <div
                className="h-3 bg-slate-200 rounded-md"
                style={{ width: `${80 - idx * 12}%` }}
              />
              <div className="h-3 w-10 bg-slate-200 rounded-md" />
            </div>
          ))}
        </div>
      </div>
      <div className="h-2 w-full bg-slate-200 rounded-full mt-4" />
    </div>
  );
};

// =====================================================================
// 2. Empty State
// =====================================================================
interface EmptyStateProps {
  icon?: LucideIcon;
  title: string;
  description: string;
  actionText?: string;
  onAction?: () => void;
  className?: string;
}

export const DashboardEmptyState: React.FC<EmptyStateProps> = ({
  icon: Icon = Inbox,
  title,
  description,
  actionText,
  onAction,
  className = 'py-8',
}) => {
  return (
    <div className={`flex flex-col items-center justify-center text-center px-4 ${className}`}>
      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#caf0f8]/50 text-[#0077b6] mb-2.5">
        <Icon className="w-5 h-5 text-[#0077b6]" />
      </div>
      <h4 className="text-xs font-bold text-slate-800 tracking-tight">{title}</h4>
      <p className="text-[11px] text-slate-500 max-w-xs mt-1 leading-relaxed">{description}</p>
      {actionText && onAction && (
        <button
          onClick={onAction}
          className="mt-3 px-3 py-1.5 rounded-lg bg-[#0077b6] hover:bg-[#0096c7] text-white text-[11px] font-semibold transition-colors"
        >
          {actionText}
        </button>
      )}
    </div>
  );
};

// =====================================================================
// 3. Error State
// =====================================================================
interface ErrorStateProps {
  title?: string;
  message?: string;
  onRetry?: () => void;
  className?: string;
}

export const DashboardErrorState: React.FC<ErrorStateProps> = ({
  title = 'Failed to load data',
  message = 'An unexpected error occurred while communicating with the server.',
  onRetry,
  className = 'py-8',
}) => {
  return (
    <div className={`flex flex-col items-center justify-center text-center px-4 ${className}`}>
      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-50 text-rose-600 mb-2.5 border border-rose-100">
        <AlertCircle className="w-5 h-5 text-rose-600" />
      </div>
      <h4 className="text-xs font-bold text-slate-800 tracking-tight">{title}</h4>
      <p className="text-[11px] text-rose-600/90 max-w-xs mt-1 leading-relaxed">{message}</p>
      {onRetry && (
        <button
          onClick={onRetry}
          className="mt-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 text-[11px] font-semibold border border-rose-200 transition-colors"
        >
          <RefreshCw className="w-3 h-3" />
          <span>Retry</span>
        </button>
      )}
    </div>
  );
};

// =====================================================================
// 4. Unavailable State (For features/metrics without backend support)
// =====================================================================
interface UnavailableStateProps {
  title: string;
  reason: string;
  className?: string;
}

export const DashboardUnavailableState: React.FC<UnavailableStateProps> = ({
  title,
  reason,
  className = 'py-8',
}) => {
  return (
    <div className={`flex flex-col items-center justify-center text-center px-4 ${className}`}>
      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600 mb-2.5 border border-amber-100">
        <AlertTriangle className="w-5 h-5 text-amber-600" />
      </div>
      <h4 className="text-xs font-bold text-slate-800 tracking-tight">{title}</h4>
      <p className="text-[11px] text-slate-500 max-w-xs mt-1 leading-relaxed">{reason}</p>
      <span className="mt-2.5 text-[10px] font-bold text-amber-800 bg-amber-50 px-2 py-0.5 rounded border border-amber-200 uppercase tracking-wider">
        Backend Service Pending
      </span>
    </div>
  );
};
