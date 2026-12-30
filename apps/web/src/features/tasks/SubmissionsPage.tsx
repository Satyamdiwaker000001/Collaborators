import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { FileCheck2, Search, ArrowRight, Clock, CheckCircle2, XCircle } from 'lucide-react';
import { useTasks } from '@/features/tasks/hooks/useTasks';
import { Skeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';

const STATUS_FILTERS = ['ALL', 'SUBMITTED', 'VERIFIED', 'REJECTED'] as const;

export function SubmissionsPage() {
  const { data, isLoading } = useTasks({ limit: 200 });
  const [statusFilter, setStatusFilter] = useState<(typeof STATUS_FILTERS)[number]>('ALL');
  const [search, setSearch] = useState('');

  const tasks: any[] = useMemo(() => {
    const raw = (data as any)?.data;
    if (Array.isArray(raw)) return raw;
    if (Array.isArray(raw?.data)) return raw.data;
    return [];
  }, [data]);

  const submissionTasks = useMemo(() => {
    return tasks.filter(
      (t) => t.status === 'SUBMITTED' || t.status === 'VERIFIED' || t.status === 'REJECTED',
    );
  }, [tasks]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return submissionTasks.filter((t) => {
      if (statusFilter !== 'ALL' && t.status !== statusFilter) return false;
      if (!q) return true;
      const projectName = String(t?.projects?.name || t?.projectName || '').toLowerCase();
      return String(t?.title || '').toLowerCase().includes(q) || projectName.includes(q);
    });
  }, [submissionTasks, statusFilter, search]);

  return (
    <div className="space-y-5 max-w-7xl mx-auto pb-12">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-2 border-b border-[#e8e8e4]/50">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <div className="p-1.5 rounded-lg bg-[#e8e8e4] text-[#111111]">
              <FileCheck2 className="w-5 h-5" />
            </div>
            <h1 className="text-2xl font-black tracking-tight text-slate-900">
              Submissions &amp; Deliverables
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#e8e8e4] text-[#111111]">
              {submissionTasks.length} Total
            </span>
          </div>
          <p className="text-xs text-slate-500 font-medium mt-1">
            Submitted PR deliverables and verification status across your accessible projects.
          </p>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-xl border border-slate-200/90 bg-white p-3 shadow-xs">
        <div className="flex flex-wrap gap-1.5">
          {STATUS_FILTERS.map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`h-8 rounded-lg px-3 text-xs font-semibold transition-colors cursor-pointer ${
                statusFilter === st
                  ? 'bg-[#111111] text-white'
                  : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
              }`}
            >
              {st}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search task or project..."
            className="w-full h-8 rounded-lg border border-slate-200 bg-white pl-8 pr-3 text-xs text-slate-800 focus:border-[#111111] focus:outline-none"
          />
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((n) => (
            <Skeleton key={n} className="h-20 w-full rounded-xl" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-slate-200/90 bg-white p-10 shadow-xs">
          <EmptyState
            icon={<FileCheck2 className="h-10 w-10 text-slate-300" />}
            title="No submissions found"
            description="Submit a Pull Request link from any assigned task to see it tracked here."
          />
        </div>
      ) : (
        <div className="rounded-xl border border-slate-200/90 bg-white shadow-xs divide-y divide-slate-100 overflow-hidden">
          {filtered.map((task) => {
            const projectName = task?.projects?.name || task?.projectName || 'Project';
            const updatedAt = task?.updated_at || task?.updatedAt || task?.created_at;
            return (
              <div
                key={task.id}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70 transition-colors"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-bold text-slate-900 truncate">{task.title}</span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                        task.status === 'VERIFIED'
                          ? 'bg-emerald-50 text-emerald-700'
                          : task.status === 'REJECTED'
                          ? 'bg-rose-50 text-rose-700'
                          : 'bg-amber-50 text-amber-700'
                      }`}
                    >
                      {task.status === 'VERIFIED' ? (
                        <CheckCircle2 className="w-3 h-3" />
                      ) : task.status === 'REJECTED' ? (
                        <XCircle className="w-3 h-3" />
                      ) : (
                        <Clock className="w-3 h-3" />
                      )}
                      {task.status}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500">
                    {projectName}
                    {updatedAt ? ` · Updated ${new Date(updatedAt).toLocaleDateString()}` : ''}
                  </p>
                </div>

                <Link
                  to={`/tasks/${task.id}`}
                  className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg bg-[#111111] px-3 text-xs font-semibold text-white hover:bg-[#27272a] transition-colors self-start sm:self-auto"
                >
                  Open Task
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

export default SubmissionsPage;
