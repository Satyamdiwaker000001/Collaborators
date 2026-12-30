import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  FileBarChart2,
  FileText,
  FolderKanban,
  PlusCircle,
  Send,
  Sparkles,
  Users2,
} from 'lucide-react';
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

  // 3-Column Kanban Flow (distinct visual layout for Team Lead & Developer!)
  const todoCol = useMemo(
    () => tasks.filter((t) => t.status === 'PENDING' || t.status === 'REJECTED' || t.status === 'TODO'),
    [tasks],
  );
  const activeCol = useMemo(
    () => tasks.filter((t) => t.status === 'IN_PROGRESS'),
    [tasks],
  );
  const doneCol = useMemo(
    () => tasks.filter((t) => t.status === 'SUBMITTED' || t.status === 'VERIFIED'),
    [tasks],
  );

  const primaryProject = projects[0];
  const primaryTeam = teams[0];
  const primaryProgress = primaryProject
    ? trackerItems.find((i) => i.projectId === primaryProject.id)?.progressPercent ?? 0
    : 0;

  return (
    <div className="space-y-5 pb-10">
      {/* Personal Morning Brief & Role Action Strip */}
      <section className="rounded-2xl border border-slate-200/90 dark:border-white/10 bg-white/85 dark:bg-white/[0.04] backdrop-blur-md p-5 sm:p-6 shadow-xs flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1.5">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#dbeafe]/70 dark:bg-blue-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#2563eb] dark:text-blue-400">
            <Sparkles className="w-3 h-3" />
            {isTeamLead ? 'Sprint Board · Team Lead' : 'My Focus Today · Developer'}
          </span>
          <h1 className="text-2xl font-black tracking-tight text-slate-900 dark:text-slate-100">
            {user?.displayName || user?.firstName || 'Developer'}’s Workspace
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {todoCol.length} queued · {activeCol.length} in progress · {doneCol.length} submitted/verified
          </p>
        </div>

        <div className="flex flex-wrap gap-2 shrink-0">
          {isTeamLead ? (
            <>
              <Link
                to="/tasks"
                className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#2563eb] dark:bg-blue-500 px-4 text-xs font-semibold text-white dark:text-white hover:bg-[#1d4ed8] dark:hover:bg-blue-400 transition-colors"
              >
                <PlusCircle className="w-3.5 h-3.5" />
                Create / Assign Task
              </Link>
              <Link
                to={ledProjectIds[0] ? `/projects/${ledProjectIds[0]}` : '/projects'}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 px-3.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10 transition-colors"
              >
                <FileText className="w-3.5 h-3.5" />
                Upload Doc (.md)
              </Link>
              <Link
                to="/reports"
                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 px-3.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10 transition-colors"
              >
                <FileBarChart2 className="w-3.5 h-3.5" />
                Submit Report
              </Link>
            </>
          ) : (
            <>
              <Link
                to="/tasks"
                className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#2563eb] dark:bg-blue-500 px-4 text-xs font-semibold text-white dark:text-white hover:bg-[#1d4ed8] dark:hover:bg-blue-400 transition-colors"
              >
                <ClipboardCheck className="w-3.5 h-3.5" />
                Open My Tasks
              </Link>
              <Link
                to="/submissions"
                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 px-3.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10 transition-colors"
              >
                <Send className="w-3.5 h-3.5" />
                My Submissions
              </Link>
            </>
          )}
        </div>
      </section>

      {/* 3-Column Visual Sprint / Focus Board */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[
          {
            title: 'Queued & Rework',
            count: todoCol.length,
            dot: 'bg-amber-500',
            items: todoCol,
            empty: 'No pending or rejected tasks.',
          },
          {
            title: 'In Progress',
            count: activeCol.length,
            dot: 'bg-sky-500',
            items: activeCol,
            empty: 'Start a task to move it here.',
          },
          {
            title: 'Submitted & Verified',
            count: doneCol.length,
            dot: 'bg-emerald-500',
            items: doneCol,
            empty: 'Submit a PR link to track progress.',
          },
        ].map((col) => (
          <div
            key={col.title}
            className="rounded-2xl border border-slate-200/90 dark:border-white/10 bg-white/85 dark:bg-white/[0.04] backdrop-blur-md shadow-xs flex flex-col overflow-hidden"
          >
            <div className="px-4 py-3 border-b border-slate-100 dark:border-white/5 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className={`w-2 h-2 rounded-full ${col.dot}`} />
                <h2 className="text-xs font-bold uppercase tracking-wide text-slate-800 dark:text-slate-200">
                  {col.title}
                </h2>
              </div>
              <span className="rounded-full bg-slate-100 dark:bg-white/10 px-2 py-0.5 text-[11px] font-bold text-slate-700 dark:text-slate-300 tabular-nums">
                {col.count}
              </span>
            </div>

            <div className="p-3 space-y-2.5 flex-1 min-h-[200px]">
              {col.items.length === 0 ? (
                <p className="text-xs text-slate-400 dark:text-slate-500 text-center py-10">{col.empty}</p>
              ) : (
                col.items.slice(0, 5).map((task) => {
                  const isRejected = task.status === 'REJECTED';
                  const isVerified = task.status === 'VERIFIED';
                  return (
                    <Link
                      key={task.id}
                      to={`/tasks/${task.id}`}
                      className="block rounded-xl border border-slate-200/80 dark:border-white/10 bg-slate-50/70 dark:bg-white/[0.03] p-3.5 space-y-1.5 hover:border-[#2563eb]/40 dark:hover:border-emerald-400/40 transition-colors"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-xs font-bold text-slate-900 dark:text-slate-100 line-clamp-2">
                          {task.title}
                        </span>
                        {isVerified && <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />}
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                        <span className="truncate">{task?.projects?.name || 'Project'}</span>
                        {isRejected && (
                          <span className="text-rose-600 dark:text-rose-400 font-semibold shrink-0">
                            Resubmit PR
                          </span>
                        )}
                      </div>
                    </Link>
                  );
                })
              )}
            </div>
          </div>
        ))}
      </section>

      {/* Bottom 2-Column: Project Progress & Team Card */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-slate-200/90 dark:border-white/10 bg-white/85 dark:bg-white/[0.04] backdrop-blur-md p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <FolderKanban className="w-4 h-4 text-[#2563eb] dark:text-blue-400" />
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">My Project</h3>
            </div>
            <Link to={primaryProject ? `/projects/${primaryProject.id}` : '/projects'} className="text-xs font-semibold text-[#2563eb] dark:text-blue-400 hover:underline">
              Open →
            </Link>
          </div>
          {primaryProject ? (
            <div className="space-y-2">
              <p className="text-base font-bold text-slate-900 dark:text-slate-100">{primaryProject.name}</p>
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-500 dark:text-slate-400">Verified Goal Progress</span>
                <span className="font-mono font-bold text-[#2563eb] dark:text-blue-400">{primaryProgress}%</span>
              </div>
              <div className="h-2 rounded-full bg-slate-100 dark:bg-white/10 overflow-hidden">
                <div className="h-full rounded-full bg-[#2563eb] dark:bg-emerald-400" style={{ width: `${primaryProgress}%` }} />
              </div>
            </div>
          ) : (
            <p className="text-xs text-slate-500 dark:text-slate-400">No project assigned yet.</p>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200/90 dark:border-white/10 bg-white/85 dark:bg-white/[0.04] backdrop-blur-md p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Users2 className="w-4 h-4 text-[#2563eb] dark:text-blue-400" />
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">My Team</h3>
            </div>
            <Link to={primaryTeam ? `/teams/${primaryTeam.id}` : '/teams'} className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563eb] dark:text-blue-400 hover:underline">
              View <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
          {primaryTeam ? (
            <div className="space-y-1">
              <p className="text-base font-bold text-slate-900 dark:text-slate-100">{primaryTeam.name}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {primaryTeam.description || 'Assigned squad workspace, documents, and team collaboration.'}
              </p>
            </div>
          ) : (
            <p className="text-xs text-slate-500 dark:text-slate-400">No team assigned yet.</p>
          )}
        </div>
      </section>
    </div>
  );
};
