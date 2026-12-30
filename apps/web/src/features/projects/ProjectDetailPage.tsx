import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useProject } from './hooks/useProjects';
import { useProjectMilestones } from '@/features/milestones/hooks/useMilestones';
import { useTasks } from '@/features/tasks/hooks/useTasks';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Table, TableHead, TableRow, TableHeader, TableBody, TableCell } from '@/components/ui/Table';
import { Skeleton } from '@/components/ui/Skeleton';
import { ErrorState } from '@/components/ui/ErrorState';
import { ProjectStatuses, ProjectPriorities, type ProjectItem, type MilestoneItem, type TaskItem } from '@/types';
import { ProjectDocumentsTab } from './ProjectDocumentsTab';
import { ProjectReportsTab } from './ProjectReportsTab';
import { ArrowLeft, Flag, Users } from 'lucide-react';

export function ProjectDetailPage() {
  const { projectId } = useParams<{ projectId: string }>();
  const [activeTab, setActiveTab] = useState<'overview' | 'milestones' | 'tasks' | 'documents' | 'reports' | 'team'>('overview');

  const { data, isLoading, isError, error, refetch } = useProject(projectId || '');
  const { data: milestonesData } = useProjectMilestones(projectId || '');
  const { data: tasksData } = useTasks({ projectId: projectId || '' });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-48 rounded" />
        <Skeleton className="h-32 w-full rounded-xl" />
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    );
  }

  if (isError || !data?.data) {
    return (
      <div className="p-8">
        <ErrorState
          title="Project Not Found"
          message={error?.message || 'Unable to retrieve project details or access is restricted.'}
          onRetry={() => refetch()}
        />
      </div>
    );
  }

  const project: ProjectItem = data.data;
  const milestones: MilestoneItem[] = milestonesData?.data || [];
  const tasks: TaskItem[] = tasksData?.data || [];

  return (
    <div className="space-y-6">
      {/* Back button */}
      <div>
        <Link to="/projects" className="inline-flex items-center text-xs text-slate-500 hover:text-slate-800 transition-colors">
          <ArrowLeft className="w-3.5 h-3.5 mr-1" />
          Back to Projects Directory
        </Link>
      </div>

      {/* Hero Banner */}
      <Card className="border-slate-200/90 shadow-xs">
        <CardContent className="p-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 font-bold text-lg shrink-0">
                {project.name.charAt(0)}
              </div>
              <div>
                <div className="flex items-center gap-2.5">
                  <h1 className="text-xl font-bold text-slate-900">{project.name}</h1>
                  <span className="font-mono text-xs font-semibold text-slate-600 bg-slate-100 px-2 py-0.5 rounded">
                    {project.code}
                  </span>
                  <Badge variant={project.status === ProjectStatuses.ACTIVE ? 'success' : 'outline'}>
                    {project.status}
                  </Badge>
                  <Badge variant={project.priority === ProjectPriorities.CRITICAL ? 'danger' : 'default'}>
                    {project.priority}
                  </Badge>
                </div>
                <p className="text-xs text-slate-500 mt-1 max-w-2xl leading-relaxed">
                  {project.description || 'No description provided for this project.'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-4 text-xs text-slate-500 border-t sm:border-t-0 sm:border-l border-slate-100 pt-3 sm:pt-0 sm:pl-6 shrink-0">
              <div>
                <span className="block font-semibold text-slate-900 text-sm">{milestones.length}</span>
                <span>Milestones</span>
              </div>
              <div>
                <span className="block font-semibold text-slate-900 text-sm">{tasks.length}</span>
                <span>Tasks</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Tab Navigation */}
      <div className="flex items-center gap-1 border-b border-slate-200">
        <button
          onClick={() => setActiveTab('overview')}
          className={`px-4 py-2.5 text-xs font-semibold border-b-2 transition-colors ${
            activeTab === 'overview'
              ? 'border-brand-600 text-brand-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          Overview
        </button>
        <button
          onClick={() => setActiveTab('milestones')}
          className={`px-4 py-2.5 text-xs font-semibold border-b-2 transition-colors ${
            activeTab === 'milestones'
              ? 'border-brand-600 text-brand-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          Milestones ({milestones.length})
        </button>
        <button
          onClick={() => setActiveTab('tasks')}
          className={`px-4 py-2.5 text-xs font-semibold border-b-2 transition-colors ${
            activeTab === 'tasks'
              ? 'border-brand-600 text-brand-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          Tasks ({tasks.length})
        </button>
        <button
          onClick={() => setActiveTab('documents')}
          className={`px-4 py-2.5 text-xs font-semibold border-b-2 transition-colors ${
            activeTab === 'documents'
              ? 'border-brand-600 text-brand-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          Documents
        </button>
        <button
          onClick={() => setActiveTab('reports')}
          className={`px-4 py-2.5 text-xs font-semibold border-b-2 transition-colors ${
            activeTab === 'reports'
              ? 'border-brand-600 text-brand-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          Reports
        </button>
        <button
          onClick={() => setActiveTab('team')}
          className={`px-4 py-2.5 text-xs font-semibold border-b-2 transition-colors ${
            activeTab === 'team'
              ? 'border-brand-600 text-brand-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          Parent Team & Boundary
        </button>
      </div>

      {/* Tab Content */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card className="border-slate-200/90 shadow-xs">
            <CardHeader>
              <CardTitle>Project Metadata</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500">Project Type</span>
                <span className="font-semibold text-slate-900">{project.projectType}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500">Created Date</span>
                <span className="font-medium text-slate-900">{new Date(project.createdAt).toLocaleDateString()}</span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-slate-500">Target End Date</span>
                <span className="font-medium text-slate-900">{project.targetEndDate ? new Date(project.targetEndDate).toLocaleDateString() : '—'}</span>
              </div>
            </CardContent>
          </Card>

          <Card className="border-slate-200/90 shadow-xs">
            <CardHeader>
              <CardTitle>Parent Team Governance</CardTitle>
              <CardDescription>Membership enforcement</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-xs text-slate-600 leading-relaxed">
                Developer assignments to this project are strictly verified against parent team membership. Developers who do not belong to the parent team cannot be allocated.
              </p>
              <Link to={`/teams/${project.teamId}`}>
                <Button variant="secondary" size="sm">
                  View Parent Team
                </Button>
              </Link>
            </CardContent>
          </Card>
        </div>
      )}

      {activeTab === 'milestones' && (
        <Card className="border-slate-200/90 shadow-xs overflow-hidden">
          {milestones.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">
              No milestones planned for this project yet.
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Milestone Title</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Progress</TableHead>
                  <TableHead>Target Due Date</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {milestones.map((m) => (
                  <TableRow key={m.id}>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Flag className="w-4 h-4 text-brand-600" />
                        <span className="font-semibold text-xs text-slate-900">{m.title}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant={m.status === 'COMPLETED' ? 'success' : 'default'}>
                        {m.status}
                      </Badge>
                    </TableCell>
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
                        {m.dueDate ? new Date(m.dueDate).toLocaleDateString() : '—'}
                      </span>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </Card>
      )}

      {activeTab === 'tasks' && (
        <Card className="border-slate-200/90 shadow-xs overflow-hidden">
          {tasks.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">
              No tasks created under this project yet.
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Task Title</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Priority</TableHead>
                  <TableHead>Due Date</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {tasks.map((t) => (
                  <TableRow key={t.id}>
                    <TableCell>
                      <Link to={`/tasks/${t.id}`} className="font-semibold text-xs text-slate-900 hover:text-brand-600">
                        {t.title}
                      </Link>
                    </TableCell>
                    <TableCell>
                      <Badge variant={t.status === 'COMPLETED' ? 'success' : 'default'}>
                        {t.status}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <span className="text-xs text-slate-600">{t.priority}</span>
                    </TableCell>
                    <TableCell>
                      <span className="text-xs text-slate-600">
                        {t.dueDate ? new Date(t.dueDate).toLocaleDateString() : '—'}
                      </span>
                    </TableCell>
                    <TableCell className="text-right">
                      <Link to={`/tasks/${t.id}`}>
                        <Button variant="ghost" size="sm">
                          Inspect
                        </Button>
                      </Link>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </Card>
      )}

      {activeTab === 'documents' && (
        <ProjectDocumentsTab projectId={projectId || ''} />
      )}

      {activeTab === 'reports' && (
        <ProjectReportsTab projectId={projectId || ''} />
      )}

      {activeTab === 'team' && (
        <Card className="border-slate-200/90 shadow-xs p-6 space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-800">
            <Users className="w-4 h-4 text-slate-500" />
            Team Scoping Rules
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">
            This project belongs to parent Team ID: <code className="bg-slate-100 px-1 py-0.5 rounded text-slate-800">{project.teamId}</code>.
            Only mentors assigned to this team can approve task submissions, and only team developers can claim task deliverables.
          </p>
        </Card>
      )}
    </div>
  );
}
export default ProjectDetailPage;
