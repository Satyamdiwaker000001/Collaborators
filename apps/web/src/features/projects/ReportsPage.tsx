import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { FileBarChart2, ArrowRight } from 'lucide-react';
import { useProjects, useMyProjects } from '@/features/projects/hooks/useProjects';
import { useAuthStore } from '@/features/auth/authStore';
import { apiClient } from '@/services/api/client';
import { Roles } from '@/types';
import { Skeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';

interface AggregatedReport {
  id: string;
  projectId: string;
  projectName: string;
  submittedByName: string;
  title: string;
  summary: string;
  blockers?: string;
  nextSteps?: string;
  createdAt: string;
}

export function ReportsPage() {
  const user = useAuthStore((s) => s.user);
  const isAdmin = user?.role === Roles.ADMIN;

  const { data: allProjectsData, isLoading: isLoadingAll } = useProjects({ limit: 100 });
  const { data: myProjectsData, isLoading: isLoadingMy } = useMyProjects();

  const projects: any[] = useMemo(() => {
    const source = isAdmin ? allProjectsData : myProjectsData;
    const raw = (source as any)?.data;
    if (Array.isArray(raw)) return raw;
    if (Array.isArray(raw?.data)) return raw.data;
    return [];
  }, [isAdmin, allProjectsData, myProjectsData]);

  const [reports, setReports] = useState<AggregatedReport[]>([]);
  const [loadingReports, setLoadingReports] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function loadAll() {
      if (projects.length === 0) {
        setReports([]);
        return;
      }
      setLoadingReports(true);
      try {
        const results = await Promise.all(
          projects.map(async (p) => {
            try {
              const res: any = await apiClient.get(`/projects/${p.id}/reports`);
              const list = Array.isArray(res?.data) ? res.data : [];
              return list.map((r: any) => ({ ...r, projectName: p.name }));
            } catch {
              return [];
            }
          }),
        );
        if (!cancelled) {
          const merged = results
            .flat()
            .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
          setReports(merged);
        }
      } finally {
        if (!cancelled) setLoadingReports(false);
      }
    }
    loadAll();
    return () => {
      cancelled = true;
    };
  }, [projects]);

  const isLoading = (isAdmin ? isLoadingAll : isLoadingMy) || loadingReports;

  return (
    <div className="space-y-5 max-w-7xl mx-auto pb-12">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-2 border-b border-[#dbe3dc]/50">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <div className="p-1.5 rounded-lg bg-[#dbe3dc] text-[#234d39]">
              <FileBarChart2 className="w-5 h-5" />
            </div>
            <h1 className="text-2xl font-black tracking-tight text-slate-900">
              Project Progress Reports
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#dbe3dc] text-[#234d39]">
              {reports.length} Total
            </span>
          </div>
          <p className="text-xs text-slate-500 font-medium mt-1">
            Consolidated progress reports submitted by Team Leads across your accessible projects.
          </p>
        </div>

        <Link
          to="/projects"
          className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#234d39] px-4 text-xs font-semibold text-white hover:bg-[#1c3e2e] shadow-sm transition-colors shrink-0"
        >
          Go to Projects
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((n) => (
            <Skeleton key={n} className="h-28 w-full rounded-xl" />
          ))}
        </div>
      ) : reports.length === 0 ? (
        <div className="rounded-xl border border-slate-200/90 bg-white p-10 shadow-xs">
          <EmptyState
            icon={<FileBarChart2 className="h-10 w-10 text-slate-300" />}
            title="No project reports submitted yet"
            description="Team Leads can submit sprint reports from their project's Reports tab."
          />
        </div>
      ) : (
        <div className="space-y-3">
          {reports.map((report) => (
            <article
              key={report.id}
              className="rounded-xl border border-slate-200/90 bg-white p-5 shadow-xs space-y-2.5 hover:border-[#234d39]/40 transition-colors"
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                <div>
                  <span className="text-[11px] font-semibold text-[#234d39]">
                    {report.projectName}
                  </span>
                  <h2 className="text-base font-bold text-slate-900">{report.title}</h2>
                </div>
                <Link
                  to={`/projects/${report.projectId}`}
                  className="inline-flex h-8 shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Open Project
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
              <p className="text-xs text-slate-700 whitespace-pre-wrap">{report.summary}</p>
              {report.blockers && (
                <p className="text-xs text-amber-800">
                  <strong>Blockers:</strong> {report.blockers}
                </p>
              )}
              {report.nextSteps && (
                <p className="text-xs text-[#234d39]">
                  <strong>Next Steps:</strong> {report.nextSteps}
                </p>
              )}
              <p className="text-[11px] text-slate-400">
                Submitted by {report.submittedByName} ·{' '}
                {new Date(report.createdAt).toLocaleString()}
              </p>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

export default ReportsPage;
