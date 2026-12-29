import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Clock,
  FolderKanban,
  Target,
  Trophy,
  Users2,
} from 'lucide-react';
import {
  useMyProjects,
  useProgressTracker,
} from '@/features/projects/hooks/useProjects';
import { useMyTeams } from '@/features/teams/hooks/useTeams';
import { useTasks } from '@/features/tasks/hooks/useTasks';
import { Skeleton } from '@/components/ui/Skeleton';
import { TeamChangeRequestsPanel } from './TeamChangeRequestsPanel';

function getTaskProjectId(task: any): string | undefined {
  return task?.project_id || task?.projectId;
}

function getTaskDueDate(task: any): Date | null {
  const raw = task?.due_at || task?.dueDate;
  if (!raw) return null;
  const d = new Date(raw);
  return Number.isNaN(d.getTime()) ? null : d;
}

function getAssigneeName(task: any): string {
  const active = Array.isArray(task?.task_assignments) ? task.task_assignments[0] : null;
  const user = active?.users_task_assignments_developer_user_idTousers;
  return user?.full_name || user?.email || 'Unassigned';
}

export const MentorDashboardView: React.FC = () => {
  const { data: myTeamsData } = useMyTeams();
  const { data: myProjectsData, isLoading: isLoadingProjects } = useMyProjects();
  const { data: tasksData, isLoading: isLoadingTasks } = useTasks({ limit: 200 });
  const { data: trackerData } = useProgressTracker();

  const teams: any[] = useMemo(() => {
    const raw = (myTeamsData as any)?.data;
    if (Array.isArray(raw)) return raw;
    if (Array.isArray(raw?.data)) return raw.data;
    return [];
  }, [myTeamsData]);

  const projects: any[] = useMemo(() => {
    const raw = (myProjectsData as any)?.data;
    if (Array.isArray(raw)) return raw;
    if (Array.isArray(raw?.data)) return raw.data;
    return [];
  }, [myProjectsData]);

  const tasks: any[] = useMemo(() => {
    const raw = (tasksData as any)?.data;
    if (Array.isArray(raw)) return raw;
    if (Array.isArray(raw?.data)) return raw.data;
    return [];
  }, [tasksData]);

  const projectIds = useMemo(() => new Set(projects.map((p) => p.id)), [projects]);

  const mentorTasks = useMemo(() => {
    if (projectIds.size === 0) return tasks;
    return tasks.filter((t) => {
      const pid = getTaskProjectId(t);
      return pid ? projectIds.has(pid) : false;
    });
  }, [tasks, projectIds]);

  const trackerByProjectId = useMemo(() => {
    const map = new Map<string, { progressPercent: number; completedTasks: number; totalTasks: number }>();
    for (const item of trackerData?.data ?? []) {
      map.set(item.projectId, {
        progressPercent: item.progressPercent,
        completedTasks: item.completedTasks,
        totalTasks: item.totalTasks,
      });
    }
    return map;
  }, [trackerData]);

  const now = new Date();

  const pendingReviews = useMemo(
    () => mentorTasks.filter((t) => t.status === 'SUBMITTED'),
    [mentorTasks],
  );

  const overdueTasks = useMemo(
    () =>
      mentorTasks.filter((t) => {
        if (t.status === 'VERIFIED' || t.status === 'CANCELLED') return false;
        const due = getTaskDueDate(t);
        return Boolean(due && due < now);
      }),
    [mentorTasks],
  );

  return (
    <div className="space-y-5">
      {/* Main Split Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Pending Submission Review Queue */}
        <section className="lg:col-span-7 rounded-xl border border-slate-200/90 bg-white shadow-xs overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Pending Submission Reviews</h2>
              <p className="text-[11px] text-slate-500 mt-0.5">Submitted deliverables awaiting verification</p>
            </div>
            <Link
              to="/tasks"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#234d39] hover:text-[#2f664c] transition-colors"
            >
              All Tasks
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {isLoadingTasks ? (
            <div className="p-5 space-y-3">
              {[1, 2, 3].map((n) => (
                <Skeleton key={n} className="h-14 w-full rounded-lg" />
              ))}
            </div>
          ) : pendingReviews.length === 0 ? (
            <div className="p-8 text-center space-y-2">
              <CheckCircle2 className="w-7 h-7 text-emerald-600 mx-auto" />
              <p className="text-sm font-semibold text-slate-900">All caught up</p>
              <p className="text-xs text-slate-500">
                No submitted tasks are currently awaiting your review.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {pendingReviews.slice(0, 6).map((task) => {
                const projectName = task?.projects?.name || 'Project';
                const due = getTaskDueDate(task);
                return (
                  <div
                    key={task.id}
                    className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70 transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-900 truncate">{task.title}</p>
                      <p className="text-[11px] text-slate-500 mt-0.5 truncate">
                        {projectName} · {getAssigneeName(task)}
                        {due ? ` · Due ${due.toLocaleDateString()}` : ''}
                      </p>
                    </div>
                    <Link
                      to={`/tasks/${task.id}`}
                      className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg bg-[#234d39] px-3 text-[11px] font-semibold text-white hover:bg-[#1c3e2e] transition-colors self-start sm:self-auto"
                    >
                      Review
                      <ArrowRight className="w-3 h-3" />
                    </Link>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Quick Navigation & Oversight Tools */}
        <section className="lg:col-span-5 rounded-xl border border-slate-200/90 bg-white shadow-xs overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100">
            <h2 className="text-sm font-bold text-slate-900">Quick Actions</h2>
            <p className="text-[11px] text-slate-500 mt-0.5">Mentor oversight &amp; navigation</p>
          </div>

          <div className="divide-y divide-slate-100">
            {[
              {
                label: 'Performance Analytics',
                desc: 'Review bottlenecks, rework rates & 30D velocity',
                href: '/analytics',
                icon: BarChart3,
              },
              {
                label: 'Shared Progress Tracker',
                desc: 'Track high-level goal completion across squads',
                href: '/tracker',
                icon: Target,
              },
              {
                label: 'Developer Leaderboard',
                desc: 'Live rankings derived from verified deliverables',
                href: '/leaderboard',
                icon: Trophy,
              },
              {
                label: 'Assigned Teams',
                desc: 'Inspect rosters, mentors, and squad governance',
                href: '/teams',
                icon: Users2,
              },
              {
                label: 'Projects & Documents',
                desc: 'Upload specs, manage milestones, and download docs',
                href: '/projects',
                icon: FolderKanban,
              },
            ].map((action) => {
              const Icon = action.icon;
              return (
                <Link
                  key={action.href}
                  to={action.href}
                  className="px-5 py-3 flex items-center justify-between gap-3 hover:bg-slate-50/70 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-[#234d39]">
                      <Icon className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-900 truncate">{action.label}</p>
                      <p className="text-[11px] text-slate-500 truncate">{action.desc}</p>
                    </div>
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                </Link>
              );
            })}
          </div>
        </section>
      </div>

      {/* Bottom Split: Assigned Project Progress & Overdue Watchlist */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <section className="lg:col-span-7 rounded-xl border border-slate-200/90 bg-white shadow-xs overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Assigned Project Progress</h2>
              <p className="text-[11px] text-slate-500 mt-0.5">Delivery progress across your teams</p>
            </div>
            <Link
              to="/projects"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#234d39] hover:text-[#2f664c] transition-colors"
            >
              Manage Projects
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {isLoadingProjects ? (
            <div className="p-5 space-y-3">
              {[1, 2].map((n) => (
                <Skeleton key={n} className="h-12 w-full rounded-lg" />
              ))}
            </div>
          ) : projects.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">
              No projects are currently assigned to your teams.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {projects.map((project) => {
                const stat = trackerByProjectId.get(project.id);
                const pct = stat?.progressPercent ?? 0;
                return (
                  <Link
                    key={project.id}
                    to={`/projects/${project.id}`}
                    className="block px-5 py-4 space-y-2 hover:bg-slate-50/70 transition-colors"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-900 truncate">
                        {project.name}
                      </span>
                      <span className="text-xs font-bold text-[#234d39] tabular-nums">
                        {pct}%
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                      <div className="h-full rounded-full bg-[#234d39]" style={{ width: `${pct}%` }} />
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-slate-500">
                      <span>{project.status}</span>
                      <span className="tabular-nums">
                        {stat ? `${stat.completedTasks}/${stat.totalTasks} verified` : '0/0 tasks'}
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </section>

        <section className="lg:col-span-5 rounded-xl border border-slate-200/90 bg-white shadow-xs overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100">
            <h2 className="text-sm font-bold text-slate-900">Overdue Tasks</h2>
            <p className="text-[11px] text-rose-600 mt-0.5">Tasks past due date requiring attention</p>
          </div>

          {isLoadingTasks ? (
            <div className="p-5 space-y-3">
              {[1, 2].map((n) => (
                <Skeleton key={n} className="h-12 w-full rounded-lg" />
              ))}
            </div>
          ) : overdueTasks.length === 0 ? (
            <div className="p-8 text-center space-y-2">
              <Clock className="w-6 h-6 text-emerald-600 mx-auto" />
              <p className="text-xs text-slate-500">No overdue tasks across your squads.</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {overdueTasks.slice(0, 6).map((task) => {
                const due = getTaskDueDate(task);
                return (
                  <Link
                    key={task.id}
                    to={`/tasks/${task.id}`}
                    className="px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-slate-50/70 transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-900 truncate">{task.title}</p>
                      <p className="text-[11px] text-slate-500 truncate">
                        {getAssigneeName(task)} · {task.status}
                      </p>
                    </div>
                    <span className="shrink-0 text-[10px] font-semibold text-rose-700 tabular-nums">
                      {due ? due.toLocaleDateString() : 'Overdue'}
                    </span>
                  </Link>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Team Change Requests to Admin */}
      <TeamChangeRequestsPanel teams={teams.map((t) => ({ id: t.id, name: t.name }))} />
    </div>
  );
};
