import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Check, FileBarChart2, FileText, PlusCircle, Send } from 'lucide-react';
import { useAuthStore } from '@/features/auth/authStore';
import { useMyProjects, useProgressTracker } from '@/features/projects/hooks/useProjects';
import { useMyTeams } from '@/features/teams/hooks/useTeams';
import { useTasks, useMyLeadScope } from '@/features/tasks/hooks/useTasks';

function extractList(res: any): any[] {
  const raw = res?.data;
  if (Array.isArray(raw)) return raw;
  if (Array.isArray(raw?.data)) return raw.data;
  return [];
}

function isTaskAssignedTo(t: any, userId?: string): boolean {
  if (!userId) return false;
  if (t?.assigneeId === userId || t?.developerId === userId) return true;
  if (Array.isArray(t?.task_assignments)) {
    return t.task_assignments.some(
      (a: any) =>
        a?.developer_user_id === userId ||
        a?.users_task_assignments_developer_user_idTousers?.id === userId,
    );
  }
  return false;
}

function statusPillClass(status: string): string {
  if (status === 'VERIFIED') return 'bg-[#ecfccb] text-[#3f6212] dark:bg-lime-500/15 dark:text-lime-300';
  if (status === 'IN_PROGRESS') return 'bg-[#dbeafe] text-[#1d4ed8] dark:bg-blue-500/15 dark:text-blue-300';
  if (status === 'SUBMITTED') return 'bg-[#fef3c7] text-[#b45309] dark:bg-amber-500/15 dark:text-amber-300';
  if (status === 'REJECTED') return 'bg-[#ffe4e6] text-[#be123c] dark:bg-rose-500/15 dark:text-rose-300';
  return 'bg-[#ede9fe] text-[#6d28d9] dark:bg-violet-500/15 dark:text-violet-300';
}

export const MemberWorkspaceDashboard: React.FC = () => {
  const { user } = useAuthStore();
  const { data: leadScopeData } = useMyLeadScope();
  const isTeamLead = Boolean(leadScopeData?.data?.isTeamLead);
  const ledProjectIds = leadScopeData?.data?.ledProjectIds ?? [];

  const { data: myProjectsData } = useMyProjects();
  const { data: myTeamsData } = useMyTeams();
  const { data: tasksData } = useTasks({ limit: 200 });
  const { data: trackerData } = useProgressTracker();

  const projects = extractList(myProjectsData);
  const teams = extractList(myTeamsData);
  const allTasks = extractList(tasksData);
  const trackerItems = trackerData?.data ?? [];

  const projectIds = useMemo(() => new Set(projects.map((p) => p.id)), [projects]);

  const tasks = useMemo(() => {
    if (isTeamLead) {
      if (projectIds.size === 0) return allTasks;
      return allTasks.filter((t) => {
        const pid = t?.project_id || t?.projectId;
        return pid ? projectIds.has(pid) : false;
      });
    }
    return allTasks.filter((t) => isTaskAssignedTo(t, user?.id));
  }, [isTeamLead, allTasks, projectIds, user?.id]);

  const verifiedCount = tasks.filter((t) => t.status === 'VERIFIED').length;
  const primaryProject = projects[0];
  const primaryTeam = teams[0];
  const primaryProgress = primaryProject
    ? trackerItems.find((i) => i.projectId === primaryProject.id)?.progressPercent ?? 0
    : 0;

  return (
    <div className="space-y-4 pb-10">
      <header className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3 px-1">
        <div>
          <p className="text-xs text-[#6b6b66] dark:text-zinc-400">
            {new Date().toLocaleDateString('en-US', { weekday: 'long', day: 'numeric', month: 'long' })} ·{' '}
            {isTeamLead ? 'Team Lead' : 'Developer'}
          </p>
          <h1 className="text-3xl sm:text-[34px] font-normal tracking-[-0.03em] text-[#111111] dark:text-white leading-tight mt-0.5">
            {user?.displayName || user?.firstName || 'Developer'}’s desk
          </h1>
        </div>

        <div className="flex flex-wrap gap-2">
          {isTeamLead ? (
            <>
              <Link
                to="/tasks"
                className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#111111] dark:bg-white px-4 text-xs font-semibold text-white dark:text-[#111111] hover:opacity-90"
              >
                <PlusCircle className="w-3.5 h-3.5" />
                Assign Task
              </Link>
              <Link
                to={ledProjectIds[0] ? `/projects/${ledProjectIds[0]}` : '/projects'}
                className="inline-flex h-10 items-center gap-1.5 rounded-full bg-white dark:bg-[#161619] border border-black/[0.08] dark:border-white/10 px-4 text-xs font-semibold text-[#111111] dark:text-white"
              >
                <FileText className="w-3.5 h-3.5" />
                Upload Doc (.md)
              </Link>
              <Link
                to="/reports"
                className="inline-flex h-10 items-center gap-1.5 rounded-full bg-white dark:bg-[#161619] border border-black/[0.08] dark:border-white/10 px-4 text-xs font-semibold text-[#111111] dark:text-white"
              >
                <FileBarChart2 className="w-3.5 h-3.5" />
                Report
              </Link>
            </>
          ) : (
            <Link
              to="/submissions"
              className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#111111] dark:bg-white px-4 text-xs font-semibold text-white dark:text-[#111111] hover:opacity-90"
            >
              <Send className="w-3.5 h-3.5" />
              My Submissions
            </Link>
          )}
        </div>
      </header>

      {/* Main Atrium Priorities List (7) + Team & Project Orb Cards (5) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <section className="lg:col-span-7 rounded-3xl bg-white dark:bg-[#161619] border border-black/[0.05] dark:border-white/10 p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-[#111111] dark:text-white">
                {isTeamLead ? 'Squad Priorities' : 'Today’s Priorities'}
              </h2>
              <p className="text-[11px] text-[#6b6b66] dark:text-zinc-400">
                {verifiedCount} of {tasks.length} verified
              </p>
            </div>
            <Link
              to="/tasks"
              className="rounded-full border border-black/[0.08] dark:border-white/10 px-3 py-1 text-[11px] font-medium text-[#111111] dark:text-white hover:bg-[#f2f2f0] dark:hover:bg-white/5"
            >
              View all
            </Link>
          </div>

          {tasks.length === 0 ? (
            <p className="text-xs text-[#6b6b66] dark:text-zinc-400 py-10 text-center">
              No tasks assigned yet.
            </p>
          ) : (
            <div className="divide-y divide-black/[0.05] dark:divide-white/5">
              {tasks.slice(0, 6).map((task) => {
                const isDone = task.status === 'VERIFIED';
                return (
                  <div
                    key={task.id}
                    className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`h-5 w-5 rounded-full shrink-0 inline-flex items-center justify-center border ${
                          isDone
                            ? 'bg-[#111111] dark:bg-white border-transparent text-white dark:text-[#111111]'
                            : 'border-black/20 dark:border-white/25'
                        }`}
                      >
                        {isDone && <Check className="w-3 h-3" />}
                      </span>
                      <div className="min-w-0">
                        <p className={`text-xs font-semibold truncate ${isDone ? 'line-through text-[#6b6b66]' : 'text-[#111111] dark:text-white'}`}>
                          {task.title}
                        </p>
                        <p className="text-[11px] text-[#6b6b66] dark:text-zinc-400 truncate">
                          {task?.projects?.name || 'Project'}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0 pl-8 sm:pl-0">
                      <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${statusPillClass(task.status)}`}>
                        {task.status.replace('_', ' ')}
                      </span>
                      <Link
                        to={`/tasks/${task.id}`}
                        className="rounded-full border border-black/[0.08] dark:border-white/10 bg-[#f7f7f5] dark:bg-white/5 px-3 py-1 text-[11px] font-semibold text-[#111111] dark:text-white hover:bg-[#111111] hover:text-white dark:hover:bg-white dark:hover:text-[#111111] transition-colors"
                      >
                        {task.status === 'REJECTED' ? 'Fix PR' : 'Open'}
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-4 min-w-0">
          <div className="atrium-grad-green rounded-3xl p-4 sm:p-5 text-[#111111] flex flex-col justify-between min-h-[148px] sm:min-h-[160px] shadow-xs min-w-0 overflow-hidden">
            <div className="flex items-center justify-between gap-2 min-w-0">
              <span className="text-xs font-semibold text-[#111111]/90 truncate min-w-0">
                {primaryProject?.name || 'Project Progress'}
              </span>
              <span className="rounded-full bg-[#111111] px-2.5 py-0.5 text-[10px] font-bold text-white shrink-0">
                Live
              </span>
            </div>
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 mt-3">
              <p className="atrium-dot-num text-4xl sm:text-5xl font-bold leading-none text-[#111111]">
                {primaryProgress}
              </p>
              <span className="text-xs sm:text-sm font-semibold text-[#111111]/80">% goal reached</span>
            </div>
          </div>

          <section className="rounded-3xl bg-white dark:bg-[#161619] border border-black/[0.05] dark:border-white/10 p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[#111111] dark:text-white">My Team</h2>
              <Link
                to={primaryTeam ? `/teams/${primaryTeam.id}` : '/teams'}
                className="rounded-full border border-black/[0.08] dark:border-white/10 px-3 py-1 text-[11px] font-medium text-[#111111] dark:text-white"
              >
                Open
              </Link>
            </div>
            {primaryTeam ? (
              <div className="flex items-center gap-3 rounded-2xl bg-[#f7f7f5] dark:bg-white/[0.04] p-4">
                <span className="h-9 w-9 rounded-full atrium-grad-violet shrink-0" />
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#111111] dark:text-white truncate">{primaryTeam.name}</p>
                  <p className="text-[11px] text-[#6b6b66] dark:text-zinc-400 truncate">
                    {primaryTeam.description || 'Active squad workspace & documents'}
                  </p>
                </div>
              </div>
            ) : (
              <p className="text-xs text-[#6b6b66] dark:text-zinc-400">No team assigned yet.</p>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
