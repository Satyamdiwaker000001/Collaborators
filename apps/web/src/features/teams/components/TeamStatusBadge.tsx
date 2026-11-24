import React from 'react';
import { CheckCircle2, AlertCircle, Archive } from 'lucide-react';
import { TeamStatuses, type TeamStatus } from '@/types';

interface TeamStatusBadgeProps {
  status: TeamStatus;
  className?: string;
}

export const TeamStatusBadge: React.FC<TeamStatusBadgeProps> = ({ status, className = '' }) => {
  switch (status) {
    case TeamStatuses.ACTIVE:
      return (
        <span
          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 ${className}`}
        >
          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
          ACTIVE
        </span>
      );
    case TeamStatuses.INACTIVE:
      return (
        <span
          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-700 border border-amber-200 ${className}`}
        >
          <AlertCircle className="w-3 h-3 text-amber-600" />
          INACTIVE
        </span>
      );
    case TeamStatuses.ARCHIVED:
      return (
        <span
          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 text-slate-600 border border-slate-200 ${className}`}
        >
          <Archive className="w-3 h-3 text-slate-500" />
          ARCHIVED
        </span>
      );
    default:
      return (
        <span
          className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 text-slate-600 ${className}`}
        >
          {status}
        </span>
      );
  }
};
