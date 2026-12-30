import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { FileBarChart2, Send, AlertCircle, CheckCircle2 } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { apiClient } from '@/services/api/client';
import { useMyLeadScope } from '@/features/tasks/hooks/useTasks';

interface ProjectReportItem {
  id: string;
  projectId: string;
  submittedBy: string;
  submittedByName: string;
  title: string;
  summary: string;
  blockers?: string;
  nextSteps?: string;
  createdAt: string;
}

export function ProjectReportsTab({ projectId }: { projectId: string }) {
  const { data: leadScopeData } = useMyLeadScope();
  const isTeamLeadForProject = Boolean(leadScopeData?.data?.ledProjectIds?.includes(projectId));

  const [reports, setReports] = useState<ProjectReportItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [blockers, setBlockers] = useState('');
  const [nextSteps, setNextSteps] = useState('');

  const loadReports = useCallback(async () => {
    if (!projectId) return;
    setLoading(true);
    try {
      const res: any = await apiClient.get(`/projects/${projectId}/reports`);
      setReports(Array.isArray(res?.data) ? res.data : []);
    } catch {
      // Keep list empty if unauthorized/transient error
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (title.trim().length < 3 || summary.trim().length < 10) {
      setErrorMsg('Please enter a report title and a summary (at least 10 characters).');
      return;
    }

    setSubmitting(true);
    try {
      await apiClient.post(`/projects/${projectId}/reports`, {
        title: title.trim(),
        summary: summary.trim(),
        blockers: blockers.trim() || undefined,
        nextSteps: nextSteps.trim() || undefined,
      });
      setTitle('');
      setSummary('');
      setBlockers('');
      setNextSteps('');
      setSuccessMsg('Report submitted to your mentor.');
      await loadReports();
    } catch (err: any) {
      setErrorMsg(err?.error?.message || err?.message || 'Failed to submit report.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-5">
      {isTeamLeadForProject && (
        <Card className="border-slate-200/90 shadow-xs p-5 space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <FileBarChart2 className="w-4 h-4 text-[#234d39]" />
            <h3 className="text-sm font-bold text-slate-900">Submit Team Progress Report</h3>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3">
            {errorMsg && (
              <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}
            {successMsg && (
              <div className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-700">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{successMsg}</span>
              </div>
            )}

            <Input
              label="Report Title"
              placeholder="e.g. Week 4 Sprint Progress Report"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
            <Textarea
              label="Progress Summary"
              placeholder="Completed deliverables, PR links reviewed, overall team status..."
              rows={3}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              required
            />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <Input
                label="Blockers (Optional)"
                placeholder="Any risks or dependencies"
                value={blockers}
                onChange={(e) => setBlockers(e.target.value)}
              />
              <Input
                label="Next Steps (Optional)"
                placeholder="Planned focus for next cycle"
                value={nextSteps}
                onChange={(e) => setNextSteps(e.target.value)}
              />
            </div>

            <div className="pt-1 flex justify-end">
              <Button type="submit" variant="primary" size="sm" isLoading={submitting}>
                <Send className="w-3.5 h-3.5 mr-1.5" />
                Submit Report
              </Button>
            </div>
          </form>
        </Card>
      )}

      <Card className="border-slate-200/90 shadow-xs overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Submitted Reports</h3>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Reports submitted by the Team Lead for mentor &amp; admin visibility
            </p>
          </div>
          <span className="rounded-full bg-[#dbe3dc] px-2.5 py-0.5 text-xs font-bold text-[#234d39]">
            {reports.length} Total
          </span>
        </div>

        {loading ? (
          <p className="p-5 text-xs text-slate-500">Loading reports…</p>
        ) : reports.length === 0 ? (
          <p className="p-8 text-center text-xs text-slate-500">
            No team reports submitted yet.
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {reports.map((report) => (
              <div key={report.id} className="p-5 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="text-sm font-bold text-slate-900">{report.title}</h4>
                  <span className="text-[11px] text-slate-500">
                    {new Date(report.createdAt).toLocaleString()}
                  </span>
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
                <p className="text-[11px] text-slate-400">Submitted by {report.submittedByName}</p>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
