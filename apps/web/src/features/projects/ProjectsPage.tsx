import { useState } from 'react';
import { useProjects, useCreateProject, useArchiveProject } from './hooks/useProjects';
import { useTeams } from '@/features/teams/hooks/useTeams';
import { Table, TableHead, TableRow, TableHeader, TableBody, TableCell } from '@/components/ui/Table';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Dialog } from '@/components/ui/Dialog';
import { Textarea } from '@/components/ui/Textarea';
import { EmptyTableState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Skeleton } from '@/components/ui/Skeleton';
import { useAuthStore } from '@/features/auth/authStore';
import {
  Roles,
  ProjectStatuses,
  ProjectPriorities,
  ProjectTypes,
  type ProjectStatus,
  type ProjectPriority,
  type ProjectType,
  type ProjectItem,
} from '@/types';
import { FolderKanban, Plus, Search, Archive, Eye } from 'lucide-react';
import { Link } from 'react-router-dom';

export function ProjectsPage() {
  const { user } = useAuthStore();
  const isAdmin = user?.role === Roles.ADMIN;

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<ProjectStatus | ''>('');
  const [priorityFilter, setPriorityFilter] = useState<ProjectPriority | ''>('');
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  // Form state
  const [teamId, setTeamId] = useState('');
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<ProjectPriority>(ProjectPriorities.MEDIUM);
  const [projectType, setProjectType] = useState<ProjectType>(ProjectTypes.INTERNAL);
  const [formError, setFormError] = useState('');

  const { data: teamsData } = useTeams({ limit: 100 });
  const teams = teamsData?.data || [];

  const { data, isLoading, isError, error, refetch } = useProjects({
    search: search.trim() || undefined,
    status: statusFilter || undefined,
    priority: priorityFilter || undefined,
  });

  const { mutate: createProject, isPending: isCreating } = useCreateProject();
  const { mutate: archiveProject, isPending: isArchiving } = useArchiveProject();

  const rawProjects = (data as any)?.data;
  const projects: ProjectItem[] = Array.isArray(rawProjects)
    ? rawProjects
    : Array.isArray(rawProjects?.data)
      ? rawProjects.data
      : [];

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !code.trim() || !teamId) {
      setFormError('Parent team, project name, and code are required.');
      return;
    }
    setFormError('');

    createProject(
      {
        teamId,
        name: name.trim(),
        code: code.trim().toUpperCase(),
        description: description.trim() || undefined,
        priority,
        projectType,
      },
      {
        onSuccess: () => {
          setIsCreateOpen(false);
          setName('');
          setCode('');
          setDescription('');
          setTeamId('');
        },
        onError: (err: any) => {
          setFormError(err.message || 'Failed to create project. Ensure code is unique.');
        },
      }
    );
  };

  const handleArchive = (projectId: string) => {
    if (confirm('Archive this project? Submissions and task assignments will be frozen.')) {
      archiveProject(projectId);
    }
  };

  const getStatusBadge = (status: ProjectStatus) => {
    switch (status) {
      case ProjectStatuses.ACTIVE:
        return <Badge variant="success">ACTIVE</Badge>;
      case ProjectStatuses.PLANNING:
        return <Badge variant="warning">PLANNING</Badge>;
      case ProjectStatuses.COMPLETED:
        return <Badge variant="primary">COMPLETED</Badge>;
      case ProjectStatuses.ARCHIVED:
        return <Badge variant="danger">ARCHIVED</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const getPriorityBadge = (p: ProjectPriority) => {
    switch (p) {
      case ProjectPriorities.CRITICAL:
        return <Badge variant="danger">CRITICAL</Badge>;
      case ProjectPriorities.HIGH:
        return <Badge variant="warning">HIGH</Badge>;
      case ProjectPriorities.MEDIUM:
        return <Badge variant="default">MEDIUM</Badge>;
      case ProjectPriorities.LOW:
        return <Badge variant="outline">LOW</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-normal tracking-[-0.03em] text-[#111111] dark:text-stone-100 leading-tight">
            Projects
          </h1>
          <p className="text-sm text-[#6b6b66] dark:text-zinc-400 mt-1">
            Initiatives, assigned squads, milestones, documents, and reports.
          </p>
        </div>
        {isAdmin && (
          <div>
            <Button variant="primary" onClick={() => setIsCreateOpen(true)} icon={<Plus className="h-4 w-4" />} className="w-full sm:w-auto">
              Create Project
            </Button>
          </div>
        )}
      </div>

      {/* Toolbar */}
      <div className="flex flex-col gap-3 rounded-3xl border border-black/[0.05] dark:border-white/10 bg-white dark:bg-[#161619] p-3.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
          <div className="w-full sm:max-w-xs">
            <Input
              placeholder="Search by name, code..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              leftIcon={<Search className="h-4 w-4" />}
            />
          </div>
          <div className="w-full sm:w-44">
            <Select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as ProjectStatus | '')}
              options={[
                { label: 'All Statuses', value: '' },
                { label: 'Active', value: ProjectStatuses.ACTIVE },
                { label: 'Planning', value: ProjectStatuses.PLANNING },
                { label: 'Completed', value: ProjectStatuses.COMPLETED },
                { label: 'Archived', value: ProjectStatuses.ARCHIVED },
              ]}
            />
          </div>
          <div className="w-full sm:w-44">
            <Select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value as ProjectPriority | '')}
              options={[
                { label: 'All Priorities', value: '' },
                { label: 'Critical', value: ProjectPriorities.CRITICAL },
                { label: 'High', value: ProjectPriorities.HIGH },
                { label: 'Medium', value: ProjectPriorities.MEDIUM },
                { label: 'Low', value: ProjectPriorities.LOW },
              ]}
            />
          </div>
        </div>
      </div>

      {/* Projects Table Container */}
      <Card className="border-slate-200/90 shadow-xs overflow-hidden">
        {isError ? (
          <div className="p-8">
            <ErrorState
              title="Failed to load projects"
              message={error?.message || 'Error occurred while retrieving projects.'}
              onRetry={() => refetch()}
            />
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Project Name</TableHead>
                <TableHead>Code</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Priority</TableHead>
                <TableHead>Type</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array.from({ length: 4 }).map((_, idx) => (
                  <TableRow key={`skeleton-${idx}`}>
                    <TableCell><Skeleton className="h-5 w-40" /></TableCell>
                    <TableCell><Skeleton className="h-5 w-16" /></TableCell>
                    <TableCell><Skeleton className="h-5 w-20" /></TableCell>
                    <TableCell><Skeleton className="h-5 w-16" /></TableCell>
                    <TableCell><Skeleton className="h-5 w-20" /></TableCell>
                    <TableCell className="text-right"><Skeleton className="h-7 w-20 ml-auto" /></TableCell>
                  </TableRow>
                ))
              ) : projects.length === 0 ? (
                <EmptyTableState
                  colSpan={6}
                  icon={<FolderKanban className="w-5 h-5 text-[#111111]" />}
                  title="No projects found"
                  description="No projects match your active search or have been provisioned yet."
                  actionLabel={isAdmin ? 'Create New Project' : undefined}
                  onAction={isAdmin ? () => setIsCreateOpen(true) : undefined}
                />
              ) : (
                projects.map((p) => (
                  <TableRow key={p.id} className="hover:bg-slate-50/75 transition-colors">
                    <TableCell>
                      <div className="flex items-center gap-2.5">
                        <div className="flex h-7 w-7 items-center justify-center rounded bg-emerald-50 text-emerald-700 font-bold text-xs">
                          {p.name.charAt(0)}
                        </div>
                        <div>
                          <Link to={`/projects/${p.id}`} className="font-semibold text-slate-900 hover:text-brand-600 text-sm">
                            {p.name}
                          </Link>
                          {p.description && (
                            <p className="text-xs text-slate-500 line-clamp-1 max-w-sm">{p.description}</p>
                          )}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <span className="font-mono text-xs font-semibold text-slate-700 bg-slate-100 px-2 py-0.5 rounded">
                        {p.code}
                      </span>
                    </TableCell>
                    <TableCell>{getStatusBadge(p.status)}</TableCell>
                    <TableCell>{getPriorityBadge(p.priority)}</TableCell>
                    <TableCell>
                      <span className="text-xs text-slate-600">{p.projectType}</span>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Link to={`/projects/${p.id}`}>
                          <Button variant="ghost" size="sm">
                            <Eye className="w-3.5 h-3.5 mr-1" />
                            Details
                          </Button>
                        </Link>
                        {isAdmin && p.status !== ProjectStatuses.ARCHIVED && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleArchive(p.id)}
                            disabled={isArchiving}
                            className="text-rose-600 hover:text-rose-700 hover:bg-rose-50"
                          >
                            <Archive className="w-3.5 h-3.5 mr-1" />
                            Archive
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        )}
      </Card>

      {/* Create Project Modal */}
      <Dialog
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        title="Create New Project"
        description="Provision a project under an active parent team."
      >
        <form onSubmit={handleCreateSubmit} className="space-y-4">
          {formError && (
            <div className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {formError}
            </div>
          )}

          <Select
            label="Parent Team"
            required
            value={teamId}
            onChange={(e) => setTeamId(e.target.value)}
            options={[
              { label: 'Select parent team...', value: '' },
              ...teams.map((t) => ({ label: `${t.name} (${t.code || 'TEAM'})`, value: t.id })),
            ]}
          />

          <Input
            label="Project Name"
            placeholder="e.g. Identity Management Service"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
          />

          <Input
            label="Unique Project Code"
            placeholder="e.g. PROJ-AUTH"
            required
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
          />

          <div className="grid grid-cols-2 gap-4">
            <Select
              label="Priority"
              value={priority}
              onChange={(e) => setPriority(e.target.value as ProjectPriority)}
              options={[
                { label: 'Low', value: ProjectPriorities.LOW },
                { label: 'Medium', value: ProjectPriorities.MEDIUM },
                { label: 'High', value: ProjectPriorities.HIGH },
                { label: 'Critical', value: ProjectPriorities.CRITICAL },
              ]}
            />
            <Select
              label="Project Type"
              value={projectType}
              onChange={(e) => setProjectType(e.target.value as ProjectType)}
              options={[
                { label: 'Internal', value: ProjectTypes.INTERNAL },
                { label: 'Client', value: ProjectTypes.CLIENT },
                { label: 'Assessment', value: ProjectTypes.ASSESSMENT },
                { label: 'Experiment', value: ProjectTypes.EXPERIMENT },
              ]}
            />
          </div>

          <Textarea
            label="Description"
            placeholder="Project charter and goals..."
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
            <Button type="button" variant="ghost" onClick={() => setIsCreateOpen(false)} disabled={isCreating}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" isLoading={isCreating}>
              Create Project
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
export default ProjectsPage;
