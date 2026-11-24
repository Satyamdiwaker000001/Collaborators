import React from 'react';
import { CheckSquare, Clock, AlertCircle, CheckCircle2 } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/Card';

interface TaskOverviewCardsProps {
  totalCount: number;
  inProgressCount: number;
  inReviewCount: number;
  completedCount: number;
  overdueCount: number;
  isLoading?: boolean;
}

export const TaskOverviewCards: React.FC<TaskOverviewCardsProps> = ({
  totalCount,
  inProgressCount,
  inReviewCount,
  completedCount,
  overdueCount,
  isLoading = false,
}) => {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-5 gap-3.5">
      <Card className="clay-stat-card border border-[#caf0f8] shadow-xs">
        <CardContent className="p-4 flex items-center justify-between">
          <div>
            <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
              Total Tasks
            </p>
            <p className="text-2xl font-black text-slate-900 mt-1">
              {isLoading ? '—' : totalCount}
            </p>
          </div>
          <div className="p-2.5 rounded-xl bg-[#caf0f8]/60 text-[#0077b6] clay-icon-bubble shrink-0">
            <CheckSquare className="h-5 w-5 text-[#0077b6]" />
          </div>
        </CardContent>
      </Card>

      <Card className="clay-stat-card border border-[#caf0f8] shadow-xs">
        <CardContent className="p-4 flex items-center justify-between">
          <div>
            <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
              In Progress
            </p>
            <p className="text-2xl font-black text-[#0077b6] mt-1">
              {isLoading ? '—' : inProgressCount}
            </p>
          </div>
          <div className="p-2.5 rounded-xl bg-[#caf0f8]/60 text-[#0077b6] clay-icon-bubble shrink-0">
            <Clock className="h-5 w-5 text-[#0077b6]" />
          </div>
        </CardContent>
      </Card>

      <Card className="clay-stat-card border border-[#caf0f8] shadow-xs">
        <CardContent className="p-4 flex items-center justify-between">
          <div>
            <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
              In Review
            </p>
            <p className="text-2xl font-black text-amber-700 mt-1">
              {isLoading ? '—' : inReviewCount}
            </p>
          </div>
          <div className="p-2.5 rounded-xl bg-amber-50 text-amber-600 border border-amber-200 shrink-0">
            <AlertCircle className="h-5 w-5 text-amber-600" />
          </div>
        </CardContent>
      </Card>

      <Card className="clay-stat-card border border-[#caf0f8] shadow-xs">
        <CardContent className="p-4 flex items-center justify-between">
          <div>
            <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
              Completed
            </p>
            <p className="text-2xl font-black text-emerald-700 mt-1">
              {isLoading ? '—' : completedCount}
            </p>
          </div>
          <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-200 shrink-0">
            <CheckCircle2 className="h-5 w-5 text-emerald-600" />
          </div>
        </CardContent>
      </Card>

      <Card className="clay-stat-card border border-rose-200 shadow-xs col-span-2 lg:col-span-1">
        <CardContent className="p-4 flex items-center justify-between">
          <div>
            <p className="text-[11px] font-semibold text-rose-600 uppercase tracking-wider">
              Overdue
            </p>
            <p className="text-2xl font-black text-rose-600 mt-1">
              {isLoading ? '—' : overdueCount}
            </p>
          </div>
          <div className="p-2.5 rounded-xl bg-rose-50 text-rose-600 border border-rose-200 shrink-0">
            <AlertCircle className="h-5 w-5 text-rose-600" />
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
