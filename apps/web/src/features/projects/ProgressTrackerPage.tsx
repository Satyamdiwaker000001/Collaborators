import { useProgressTracker } from './hooks/useProjects';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Skeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { Target, CheckCircle2, Clock } from 'lucide-react';

export function ProgressTrackerPage() {
  const { data, isLoading } = useProgressTracker();
  const items = data?.data || [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Progress Tracker</h1>
        <p className="text-xs text-slate-500 mt-1">
          Shared goal visibility across all active teams. Only high-level progress metrics are displayed here.
        </p>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((n) => (
            <Skeleton key={n} className="h-44 w-full rounded-xl" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <Card className="p-8 border-slate-200/90 shadow-xs">
          <EmptyState
            icon={<Target className="h-10 w-10 text-slate-300" />}
            title="No active projects tracked yet"
            description="Once projects are created, their high-level goal progress will appear here."
          />
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {items.map((item) => (
            <Card key={item.projectId} className="border-slate-200/90 shadow-xs p-5 space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="text-sm font-bold text-slate-900">{item.projectName}</h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {item.team?.name || 'Unassigned Team'}
                    {item.currentPhase ? ` · ${item.currentPhase}` : ''}
                  </p>
                </div>
                <Badge variant={item.status === 'ACTIVE' ? 'success' : 'outline'}>
                  {item.status}
                </Badge>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-500">Goal Completion</span>
                  <span className="font-mono font-bold text-slate-900">{item.progressPercent}%</span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-brand-600 transition-all"
                    style={{ width: `${item.progressPercent}%` }}
                  />
                </div>
              </div>

              <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1 border-t border-slate-100">
                <span className="inline-flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  {item.completedTasks} / {item.totalTasks} done
                </span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-amber-500" />
                  {item.remainingTasks} remaining
                </span>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export default ProgressTrackerPage;
