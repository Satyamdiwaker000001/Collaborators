import React, { useState, useMemo } from 'react';
import { useTasks, useCreateTask } from './hooks/useTasks';
import { useProjects } from '@/features/projects/hooks/useProjects';
import { useTeams } from '@/features/teams/hooks/useTeams';
import { useUsers } from '@/features/users/hooks/useUsers';
import { Dialog } from '@/components/ui/Dialog';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import { Skeleton } from '@/components/ui/Skeleton';
import { useAuthStore } from '@/features/auth/authStore';
import {
  Roles,
  TaskStatuses,
  TaskPriorities,
  type TaskStatus,
  type TaskPriority,
  type TaskItem as TaskItemType,
} from '@/types';
import {
  Users2,
  User,
  Inbox,
} from 'lucide-react';
import {
  TaskOverviewCards,
  TaskHeader,
  TaskFiltersToolbar,
  TaskItem,
  type TaskViewMode,
} from './components';

export function TasksPage() {
  const { user } = useAuthStore();
  const canCreate = user?.role === Roles.ADMIN || user?.role === Roles.MENTOR;

  // View Mode: 'all' (Flat List) | 'teams' (Grouped by Team) | 'members' (Grouped by Member)
  const [viewMode, setViewMode] = useState<TaskViewMode>('all');

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<TaskStatus | ''>('');
  const [priorityFilter, setPriorityFilter] = useState<TaskPriority | ''>('');
  const [selectedTeamFilter, setSelectedTeamFilter] = useState<string>('ALL');
  const [selectedProjectFilter, setSelectedProjectFilter] = useState<string>('ALL');
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  // Form states for Create Task
  const [projectId, setProjectId] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<TaskPriority>(TaskPriorities.MEDIUM);
  const [formError, setFormError] = useState('');

  // 1. Projects Data
  const { data: projectsData } = useProjects({ limit: 100 });
  const rawProjects = (projectsData as any)?.data;
  const projects: any[] = Array.isArray(rawProjects)
    ? rawProjects
    : Array.isArray(rawProjects?.data)
      ? rawProjects.data
      : [];

  const projectMap = useMemo(() => {
    const map = new Map<string, any>();
    projects.forEach((p) => map.set(p.id, p));
    return map;
  }, [projects]);

  // 2. Teams Data
  const { data: teamsData } = useTeams({ limit: 50 });
  const rawTeams = (teamsData as any)?.data;
  const teams: any[] = Array.isArray(rawTeams)
    ? rawTeams
    : Array.isArray(rawTeams?.data)
      ? rawTeams.data
      : [];

  // 3. Users Data
  const { data: usersData } = useUsers({ limit: 100 });
  const rawUsers = (usersData as any)?.data;
  const users: any[] = Array.isArray(rawUsers)
    ? rawUsers
    : Array.isArray(rawUsers?.data)
      ? rawUsers.data
      : [];

  const userMap = useMemo(() => {
    const map = new Map<string, any>();
    users.forEach((u) => map.set(u.id, u));
    return map;
  }, [users]);

  // 4. Tasks Data
  const { data: tasksData, isLoading: isLoadingTasks } = useTasks({
    search: search.trim() || undefined,
    status: statusFilter || undefined,
    priority: priorityFilter || undefined,
    projectId: selectedProjectFilter !== 'ALL' ? selectedProjectFilter : undefined,
  });

  const { mutate: createTask, isPending: isCreating } = useCreateTask();

  const rawTasks = (tasksData as any)?.data;
  const tasks: TaskItemType[] = Array.isArray(rawTasks)
    ? rawTasks
    : Array.isArray(rawTasks?.data)
      ? rawTasks.data
      : [];

  // Filter tasks by Team if specified
  const filteredTasks = useMemo(() => {
    if (selectedTeamFilter === 'ALL') return tasks;
    return tasks.filter((t) => {
      const proj = projectMap.get(t.projectId);
      return proj?.teamId === selectedTeamFilter || t.teamId === selectedTeamFilter;
    });
  }, [tasks, selectedTeamFilter, projectMap]);

  // Overdue and status metrics
  const now = new Date();
  const metrics = useMemo(() => {
    const total = tasks.length;
    const inProgress = tasks.filter((t) => t.status === TaskStatuses.IN_PROGRESS).length;
    const inReview = tasks.filter((t) => t.status === TaskStatuses.IN_REVIEW).length;
    const completed = tasks.filter((t) => t.status === TaskStatuses.COMPLETED).length;
    const overdue = tasks.filter((t) => {
      if (!t.dueDate) return false;
      if (t.status === TaskStatuses.COMPLETED) return false;
      return new Date(t.dueDate) < now;
    }).length;

    return { total, inProgress, inReview, completed, overdue };
  }, [tasks, now]);

  // Handlers
  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !projectId) {
      setFormError('Project and task title are required.');
      return;
    }
    setFormError('');

    createTask(
      {
        projectId,
        title: title.trim(),
        description: description.trim() || undefined,
        priority,
      },
      {
        onSuccess: () => {
          setIsCreateOpen(false);
          setTitle('');
          setDescription('');
          setProjectId('');
        },
        onError: (err: any) => {
          setFormError(err.message || 'Failed to create task.');
        },
      },
    );
  };

  const handleResetFilters = () => {
    setSearch('');
    setStatusFilter('');
    setPriorityFilter('');
    setSelectedTeamFilter('ALL');
    setSelectedProjectFilter('ALL');
  };

  const isFiltered = Boolean(
    search ||
      statusFilter ||
      priorityFilter ||
      selectedTeamFilter !== 'ALL' ||
      selectedProjectFilter !== 'ALL',
  );

  return (
    <div className="space-y-6 font-sans">
      {/* 1. Task Header */}
      <TaskHeader
        totalCount={metrics.total}
        canCreate={canCreate}
        onCreateOpen={() => setIsCreateOpen(true)}
      />

      {/* 2. KPI Summary Cards */}
      <TaskOverviewCards
        totalCount={metrics.total}
        inProgressCount={metrics.inProgress}
        inReviewCount={metrics.inReview}
        completedCount={metrics.completed}
        overdueCount={metrics.overdue}
        isLoading={isLoadingTasks}
      />

      {/* 3. Search & Filters Toolbar */}
      <TaskFiltersToolbar
        search={search}
        onSearchChange={setSearch}
        statusFilter={statusFilter}
        onStatusFilterChange={setStatusFilter}
        priorityFilter={priorityFilter}
        onPriorityFilterChange={setPriorityFilter}
        selectedTeamFilter={selectedTeamFilter}
        onTeamFilterChange={setSelectedTeamFilter}
        teams={teams.map((t) => ({ id: t.id, name: t.name }))}
        selectedProjectFilter={selectedProjectFilter}
        onProjectFilterChange={setSelectedProjectFilter}
        projects={projects.map((p) => ({ id: p.id, name: p.name }))}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        onReset={handleResetFilters}
        isFiltered={isFiltered}
      />

      {/* 4. Tasks Main Collection */}
      <div className="space-y-3">
        {isLoadingTasks ? (
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div
                key={idx}
                className="w-full rounded-2xl border border-slate-200 bg-white p-5 animate-pulse flex items-center justify-between gap-4"
              >
                <div className="space-y-1.5 min-w-[200px]">
                  <Skeleton className="h-4 w-44" />
                  <Skeleton className="h-3 w-64" />
                </div>
                <Skeleton className="h-4 w-28" />
                <Skeleton className="h-6 w-20" />
                <Skeleton className="h-6 w-16" />
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-8 w-16 rounded-lg" />
              </div>
            ))}
          </div>
        ) : filteredTasks.length === 0 ? (
          <div className="glass-surface rounded-2xl border border-[#caf0f8] p-10 text-center flex flex-col items-center justify-center">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#caf0f8]/50 text-[#0077b6] mb-2.5">
              <Inbox className="w-5 h-5 text-[#0077b6]" />
            </div>
            <h4 className="text-sm font-bold text-slate-800">No tasks found</h4>
            <p className="text-xs text-slate-500 max-w-sm mt-1">
              {isFiltered
                ? 'No tasks match your current filter parameters. Try clearing your filters.'
                : 'No tasks have been allocated in this workspace yet.'}
            </p>
            {isFiltered && (
              <button
                onClick={handleResetFilters}
                className="mt-4 px-3 py-1.5 rounded-lg bg-[#0077b6] hover:bg-[#0096c7] text-white text-xs font-semibold transition-colors"
              >
                Reset Filters
              </button>
            )}
          </div>
        ) : viewMode === 'all' ? (
          /* Flat List / Adaptive Cards Collection */
          <div className="space-y-2.5">
            {filteredTasks.map((t) => {
              const proj = projectMap.get(t.projectId);
              const assignee = userMap.get(t.assigneeId || (t as any).developerId);

              return (
                <TaskItem
                  key={t.id}
                  task={t}
                  projectName={proj?.name || (t as any).projectName}
                  projectCode={proj?.code || (t as any).projectCode}
                  assigneeName={assignee?.fullName || assignee?.displayName || (t as any).assigneeName}
                  assigneeEmail={assignee?.email || (t as any).assigneeEmail}
                />
              );
            })}
          </div>
        ) : viewMode === 'teams' ? (
          /* Grouped by Team */
          <div className="space-y-5">
            {teams.map((team) => {
              const teamTasks = filteredTasks.filter((t) => {
                const proj = projectMap.get(t.projectId);
                return proj?.teamId === team.id || t.teamId === team.id;
              });

              if (teamTasks.length === 0 && selectedTeamFilter !== 'ALL') return null;

              return (
                <div
                  key={team.id}
                  className="glass-surface rounded-2xl border border-[#caf0f8] shadow-xs overflow-hidden"
                >
                  <div className="p-4 bg-white/60 border-b border-[#caf0f8]/60 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Users2 className="w-4 h-4 text-[#0077b6]" />
                      <h3 className="text-sm font-bold text-slate-900">{team.name}</h3>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#caf0f8] text-[#0077b6]">
                        {teamTasks.length} {teamTasks.length === 1 ? 'task' : 'tasks'}
                      </span>
                    </div>
                  </div>

                  <div className="p-3 space-y-2.5">
                    {teamTasks.length === 0 ? (
                      <p className="text-xs text-slate-400 py-3 text-center">
                        No active tasks allocated to this team squad.
                      </p>
                    ) : (
                      teamTasks.map((t) => {
                        const proj = projectMap.get(t.projectId);
                        const assignee = userMap.get(t.assigneeId || (t as any).developerId);
                        return (
                          <TaskItem
                            key={t.id}
                            task={t}
                            projectName={proj?.name || (t as any).projectName}
                            projectCode={proj?.code || (t as any).projectCode}
                            assigneeName={
                              assignee?.fullName || assignee?.displayName || (t as any).assigneeName
                            }
                            assigneeEmail={assignee?.email || (t as any).assigneeEmail}
                          />
                        );
                      })
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          /* Grouped by Contributor / Member */
          <div className="space-y-5">
            {users
              .filter((u) => u.role === Roles.DEVELOPER)
              .map((dev) => {
                const devTasks = filteredTasks.filter(
                  (t) => t.assigneeId === dev.id || (t as any).developerId === dev.id,
                );

                if (devTasks.length === 0) return null;

                return (
                  <div
                    key={dev.id}
                    className="glass-surface rounded-2xl border border-[#caf0f8] shadow-xs overflow-hidden"
                  >
                    <div className="p-4 bg-white/60 border-b border-[#caf0f8]/60 flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <User className="w-4 h-4 text-[#0077b6]" />
                        <h3 className="text-sm font-bold text-slate-900">
                          {dev.fullName || dev.displayName || dev.email}
                        </h3>
                        <span className="text-xs text-slate-400 font-medium">({dev.email})</span>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                          {devTasks.length} Assigned
                        </span>
                      </div>
                    </div>

                    <div className="p-3 space-y-2.5">
                      {devTasks.map((t) => {
                        const proj = projectMap.get(t.projectId);
                        return (
                          <TaskItem
                            key={t.id}
                            task={t}
                            projectName={proj?.name || (t as any).projectName}
                            projectCode={proj?.code || (t as any).projectCode}
                            assigneeName={dev.fullName || dev.displayName}
                            assigneeEmail={dev.email}
                          />
                        );
                      })}
                    </div>
                  </div>
                );
              })}
          </div>
        )}
      </div>

      {/* Create Task Modal */}
      <Dialog
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        title="Create New Task"
        description="Allocate work under an existing project SDLC initiative."
      >
        <form onSubmit={handleCreateSubmit} className="space-y-4 font-sans">
          {formError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {formError}
            </div>
          )}

          <Select
            label="Project Initiative"
            required
            value={projectId}
            onChange={(e) => setProjectId(e.target.value)}
            options={[
              { label: 'Select project initiative...', value: '' },
              ...projects.map((p) => ({ label: `${p.name} (${p.code})`, value: p.id })),
            ]}
          />

          <Input
            label="Task Title"
            placeholder="e.g. Implement refresh token rotation & CSRF protection"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />

          <Select
            label="Priority"
            value={priority}
            onChange={(e) => setPriority(e.target.value as TaskPriority)}
            options={[
              { label: 'Low', value: TaskPriorities.LOW },
              { label: 'Medium', value: TaskPriorities.MEDIUM },
              { label: 'High', value: TaskPriorities.HIGH },
              { label: 'Critical', value: TaskPriorities.CRITICAL },
            ]}
          />

          <Textarea
            label="Acceptance Criteria & Description"
            placeholder="Detailed deliverables, PR requirements, test cases..."
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#caf0f8]/60">
            <button
              type="button"
              onClick={() => setIsCreateOpen(false)}
              disabled={isCreating}
              className="px-3.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isCreating}
              className="clay-btn-primary px-4 py-1.5 text-xs font-semibold disabled:opacity-50"
            >
              {isCreating ? 'Creating Task...' : 'Create Task'}
            </button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}

export default TasksPage;
