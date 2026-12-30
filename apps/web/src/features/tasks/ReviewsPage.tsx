import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ClipboardCheck, ArrowRight, CheckCircle2, Clock } from 'lucide-react';
import { useTasks } from '@/features/tasks/hooks/useTasks';
import { useAuthStore } from '@/features/auth/authStore';
import { Roles } from '@/types';
import { Skeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';

export function ReviewsPage() {
  const user = useAuthStore((s) => s.user);
  const isMentor = user?.role === Roles.MENTOR;
  const { data, isLoading } = useTasks({ limit: 200 });
  const [tab, setTab] = useState<'pending' | 'reviewed'>('pending');

  const tasks: any[] = useMemo(() => {
    const raw = (data as any)?.data;
    if (Array.isArray(raw)) return raw;
    if (Array.isArray(raw?.data)) return raw.data;
    return [];
  }, [data]);

  const pendingTasks = useMemo(() => tasks.filter((t) => t.status === 'SUBMITTED'), [tasks]);
  const reviewedTasks = useMemo(
    () => tasks.filter((t) => t.status === 'VERIFIED' || t.status === 'REJECTED'),
    [tasks],
  );

  const visible = tab === 'pending' ? pendingTasks : reviewedTasks;

  return (
    <div className="space-y-5 max-w-7xl mx-auto pb-12">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-2 border-b border-[#e8e8e4]/50">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <div className="p-1.5 rounded-lg bg-[#e8e8e4] text-[#111111]">
              <ClipboardCheck className="w-5 h-5" />
            </div>
            <h1 className="text-2xl font-black tracking-tight text-slate-900">
              Reviews &amp; Approvals
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#e8e8e4] text-[#111111]">
              {pendingTasks.length} Pending
            </span>
          </div>
          <p className="text-xs text-slate-500 font-medium mt-1">
            {isMentor
              ? 'Verify or reject submitted PR deliverables from your assigned teams.'
              : 'Observer view of PR reviews. Only assigned mentors can verify or reject submissions.'}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-1.5 rounded-xl border border-slate-200/90 bg-white p-2 shadow-xs w-fit">
        <button
          type="button"
          onClick={() => setTab('pending')}
          className={`h-8 rounded-lg px-3.5 text-xs font-semibold transition-colors cursor-pointer ${
            tab === 'pending' ? 'bg-[#111111] text-white' : 'text-slate-600 hover:bg-slate-50'
          }`}
        >
          Pending Queue ({pendingTasks.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('reviewed')}
          className={`h-8 rounded-lg px-3.5 text-xs font-semibold transition-colors cursor-pointer ${
            tab === 'reviewed' ? 'bg-[#111111] text-white' : 'text-slate-600 hover:bg-slate-50'
          }`}
        >
          Reviewed History ({reviewedTasks.length})
        </button>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((n) => (
            <Skeleton key={n} className="h-20 w-full rounded-xl" />
          ))}
        </div>
      ) : visible.length === 0 ? (
        <div className="rounded-xl border border-slate-200/90 bg-white p-10 shadow-xs">
          <EmptyState
            icon={
              tab === 'pending' ? (
                <CheckCircle2 className="h-10 w-10 text-emerald-500" />
              ) : (
                <Clock className="h-10 w-10 text-slate-300" />
              )
            }
            title={tab === 'pending' ? 'All caught up!' : 'No reviewed submissions yet'}
            description={
              tab === 'pending'
                ? 'No PR submissions are currently waiting for verification.'
                : 'Completed mentor reviews will appear here.'
            }
          />
        </div>
      ) : (
        <div className="rounded-xl border border-slate-200/90 bg-white shadow-xs divide-y divide-slate-100 overflow-hidden">
          {visible.map((task) => {
            const projectName = task?.projects?.name || task?.projectName || 'Project';
            const assignee =
              task?.task_assignments?.[0]?.users_task_assignments_developer_user_idTousers?.full_name ||
              task?.assigneeName ||
              'Team Member';
            return (
              <div
                key={task.id}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70 transition-colors"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-bold text-slate-900 truncate">{task.title}</span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                        task.status === 'VERIFIED'
                          ? 'bg-emerald-50 text-emerald-700'
                          : task.status === 'REJECTED'
                          ? 'bg-rose-50 text-rose-700'
                          : 'bg-amber-50 text-amber-700'
                      }`}
                    >
                      {task.status}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500">
                    {projectName} · {assignee}
                  </p>
                </div>

                <Link
                  to={`/tasks/${task.id}`}
                  className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg bg-[#111111] px-3 text-xs font-semibold text-white hover:bg-[#27272a] transition-colors self-start sm:self-auto"
                >
                  {isMentor && tab === 'pending' ? 'Review PR' : 'View'}
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default ReviewsPage;
