import { useState } from 'react';
import { useProjects } from '@/features/projects/hooks/useProjects';
import { useProjectMilestones } from './hooks/useMilestones';
import { Table, TableHead, TableRow, TableHeader, TableBody, TableCell } from '@/components/ui/Table';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Select } from '@/components/ui/Select';
import { EmptyState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import { MilestoneStatuses, type MilestoneItem } from '@/types';
import { Flag, FolderKanban } from 'lucide-react';
import { Link } from 'react-router-dom';

export function MilestonesPage() {
  const { data: projectsData, isLoading: isProjectsLoading } = useProjects({ limit: 100 });
  const rawProjects = (projectsData as any)?.data;
  const projects: any[] = Array.isArray(rawProjects)
    ? rawProjects
    : Array.isArray(rawProjects?.data)
      ? rawProjects.data
      : [];

  const [selectedProjectId, setSelectedProjectId] = useState<string>('');

  // Default to first project if available and not selected
  const activeProjectId = selectedProjectId || (projects.length > 0 ? projects[0].id : '');

  const { data: milestonesData, isLoading: isMilestonesLoading } = useProjectMilestones(activeProjectId);
  const milestones: MilestoneItem[] = milestonesData?.data || [];

  const getStatusBadge = (status: string) => {
    switch (status) {
      case MilestoneStatuses.COMPLETED:
        return <Badge variant="success">COMPLETED</Badge>;
      case MilestoneStatuses.IN_PROGRESS:
        return <Badge variant="primary">IN PROGRESS</Badge>;
      case MilestoneStatuses.CANCELLED:
        return <Badge variant="danger">CANCELLED</Badge>;
      default:
        return <Badge variant="outline">PLANNED</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Milestones</h1>
          <p className="text-xs text-slate-500 mt-1">
            Track project phases, target deliverables, progress calculations, and milestone completion.
          </p>
        </div>
      </div>

      {/* Project selector */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200/90 bg-white p-3.5 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3 w-full sm:max-w-md">
          <FolderKanban className="w-4 h-4 text-slate-400 shrink-0" />
          <Select
            label="Active Project"
            value={activeProjectId}
            onChange={(e) => setSelectedProjectId(e.target.value)}
            options={[
              ...projects.map((p) => ({ label: `${p.name} (${p.code})`, value: p.id })),
            ]}
          />
        </div>
        <div className="text-xs text-slate-400">
          Backend Progress: Authoritative task calculation
        </div>
      </div>

      {/* Table */}
      <Card className="border-slate-200/90 shadow-xs overflow-hidden">
        {isProjectsLoading || isMilestonesLoading ? (
          <div className="p-6 space-y-4">
            <Skeleton className="h-9 w-full rounded-md" />
            <Skeleton className="h-12 w-full rounded-md" />
            <Skeleton className="h-12 w-full rounded-md" />
          </div>
        ) : !activeProjectId ? (
          <div className="p-8">
            <EmptyState
              icon={<Flag className="h-10 w-10 text-slate-300" />}
              title="No project selected"
              description="Provision a project first to view and manage its milestone timeline."
            />
          </div>
        ) : milestones.length === 0 ? (
          <div className="p-8">
            <EmptyState
              icon={<Flag className="h-10 w-10 text-slate-300" />}
              title="No milestones planned"
              description="This project does not have any milestones recorded yet."
            />
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Milestone</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Completion</TableHead>
                <TableHead>Start Date</TableHead>
                <TableHead>Target Due Date</TableHead>
                <TableHead className="text-right">Project</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {milestones.map((m) => (
                <TableRow key={m.id} className="hover:bg-slate-50/75 transition-colors">
                  <TableCell>
                    <div className="flex items-center gap-2.5">
                      <div className="p-1.5 rounded bg-brand-50 text-brand-600">
                        <Flag className="w-4 h-4" />
                      </div>
                      <div>
                        <span className="font-semibold text-xs text-slate-900">{m.title}</span>
                        {m.description && (
                          <p className="text-[11px] text-slate-400 line-clamp-1">{m.description}</p>
                        )}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>{getStatusBadge(m.status)}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2 text-xs font-mono">
                      <div className="w-24 h-2 rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className="h-full bg-brand-600"
                          style={{ width: `${m.completionPercentage}%` }}
                        />
                      </div>
                      <span>{m.completionPercentage}%</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <span className="text-xs text-slate-600">
                      {m.startDate ? new Date(m.startDate).toLocaleDateString() : '—'}
                    </span>
                  </TableCell>
                  <TableCell>
                    <span className="text-xs text-slate-600">
                      {m.dueDate ? new Date(m.dueDate).toLocaleDateString() : '—'}
                    </span>
                  </TableCell>
                  <TableCell className="text-right">
                    <Link to={`/projects/${m.projectId}`}>
                      <Button variant="ghost" size="sm">
                        View Project
                      </Button>
                    </Link>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>
    </div>
  );
}
export default MilestonesPage;
