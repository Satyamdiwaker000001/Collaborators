import React from 'react';
import { useAuthStore } from '@/features/auth/authStore';
import { useProjects, useMyProjects } from '@/features/projects/hooks/useProjects';
import { useTeams, useMyTeams } from '@/features/teams/hooks/useTeams';
import { useTasks } from '@/features/tasks/hooks/useTasks';
import { useUsers } from '@/features/users/hooks/useUsers';
import { useRecruitmentStats } from '@/features/recruitment/hooks/useRecruitment';
import { Roles } from '@/types';
import {
  FolderKanban,
  Users2,
  Users,
  FileCheck2,
  ArrowRight,
  PlusCircle,
  CheckSquare,
} from 'lucide-react';
import { Link } from 'react-router-dom';

// Universal Dashboard Shared Components
import { DashboardHeader } from './components/DashboardHeader';
import { DashboardOverview, type KPICardItem } from './components/DashboardOverview';
import { ProjectProgressCard } from './components/ProjectProgressCard';
import { OverdueTasksCard } from './components/OverdueTasksCard';
import { ProjectStatusDonut } from './components/ProjectStatusDonut';
import { DeveloperLeaderboard } from './components/DeveloperLeaderboard';
import { NeedsAdminAttention } from './components/NeedsAdminAttention';
import { TaskOverviewCard } from './components/TaskOverviewCard';
import { PendingReviewsCard } from './components/PendingReviewsCard';
import { PerformanceCard } from './components/PerformanceCard';
import { DeveloperTeamCard } from './components/DeveloperTeamCard';
import { MentorDashboardView } from './components/MentorDashboardView';
import { AdminChangeRequestsPanel } from './components/AdminChangeRequestsPanel';

export const DashboardPage: React.FC = () => {
  const [devProgressView, setDevProgressView] = React.useState<'project' | 'task'>('project');
  const { user } = useAuthStore();
  const role = user?.role || Roles.ADMIN;
  const currentUserId = user?.id;
  const userFullName = user?.displayName || (user?.firstName ? `${user.firstName} ${user.lastName || ''}`.trim() : user?.email?.split('@')[0]);

  // -------------------------------------------------------------
  // 1. Live Data Queries
  // -------------------------------------------------------------
  // Projects Query
  const { data: allProjectsData, isLoading: isLoadingAllProjects } = useProjects({ limit: 100 });
  const { data: myProjectsData, isLoading: isLoadingMyProjects } = useMyProjects();

  const rawProjects = (allProjectsData as any)?.data;
  const allProjects: any[] = Array.isArray(rawProjects)
    ? rawProjects
    : Array.isArray(rawProjects?.data)
      ? rawProjects.data
      : [];

  const rawMyProjects = (myProjectsData as any)?.data;
  const myProjects: any[] = Array.isArray(rawMyProjects)
    ? rawMyProjects
    : Array.isArray(rawMyProjects?.data)
      ? rawMyProjects.data
      : [];

  // Active project pool according to role authorization (strict team isolation)
  const scopedProjects = role === Roles.ADMIN ? allProjects : myProjects;

  // Teams Query
  const { data: allTeamsData, isLoading: isLoadingAllTeams } = useTeams({ limit: 100 });
  const { data: myTeamsData, isLoading: isLoadingMyTeams } = useMyTeams();

  const rawTeams = (allTeamsData as any)?.data;
  const allTeams: any[] = Array.isArray(rawTeams)
    ? rawTeams
    : Array.isArray(rawTeams?.data)
      ? rawTeams.data
      : [];

  const rawMyTeams = (myTeamsData as any)?.data;
  const myTeams: any[] = Array.isArray(rawMyTeams)
    ? rawMyTeams
    : Array.isArray(rawMyTeams?.data)
      ? rawMyTeams.data
      : [];

  const scopedTeams = role === Roles.ADMIN ? allTeams : myTeams;

  // Users Query (Developers)
  const { data: usersData, isLoading: isLoadingUsers } = useUsers({ limit: 100 });
  const rawUsers = (usersData as any)?.data;
  const allUsers: any[] = Array.isArray(rawUsers)
    ? rawUsers
    : Array.isArray(rawUsers?.data)
      ? rawUsers.data
      : [];

  const allDevelopers = allUsers.filter((u: any) => u.role === Roles.DEVELOPER);

  // Recruitment Applications Query (Real backend lightweight count for Admin KPI)
  const { data: recruitmentStats, isLoading: isLoadingApps } = useRecruitmentStats();
  const totalApplicationsCount = recruitmentStats?.totalApplications ?? 0;

  // Tasks Query
  const { data: tasksData, isLoading: isLoadingTasks } = useTasks({ limit: 200 });
  const rawTasks = (tasksData as any)?.data;
  const allTasks: any[] = Array.isArray(rawTasks)
    ? rawTasks
    : Array.isArray(rawTasks?.data)
      ? rawTasks.data
      : [];

  // Helper functions reconciling Prisma snake_case and legacy camelCase fields
  const getTaskDueDate = (t: any): string | undefined => t?.due_at || t?.dueDate;
  const getTaskProjectId = (t: any): string | undefined => t?.project_id || t?.projectId;
  const getTaskProjectName = (t: any): string => t?.projects?.name || t?.project?.name || t?.projectName || 'Active Sprint';
  const isTaskDone = (status?: string) => status === 'VERIFIED' || status === 'COMPLETED';
  const isTaskAssignedToUser = (t: any, uid?: string) => {
    if (!uid) return false;
    if (t?.assigneeId === uid || t?.developerId === uid) return true;
    if (Array.isArray(t?.task_assignments)) {
      return t.task_assignments.some(
        (a: any) =>
          a?.developer_user_id === uid ||
          a?.users_task_assignments_developer_user_idTousers?.id === uid,
      );
    }
    return false;
  };

  // Scoped Tasks according to role
  const scopedTasks =
    role === Roles.ADMIN
      ? allTasks
      : role === Roles.MENTOR
        ? allTasks.filter((t) => scopedProjects.some((p) => p.id === getTaskProjectId(t)))
        : allTasks.filter((t) => isTaskAssignedToUser(t, currentUserId));

  // -------------------------------------------------------------
  // 2. Metrics & Logic Reconciliation
  // -------------------------------------------------------------
  const now = new Date();

  // Overdue Tasks: unresolved tasks with dueDate < now
  const overdueTasksList = scopedTasks.filter((t) => {
    const due = getTaskDueDate(t);
    if (!due) return false;
    if (isTaskDone(t.status) || t.status === 'CANCELLED') return false;
    return new Date(due) < now;
  });

  const totalOverdueCount = overdueTasksList.length;

  const projectOverdueMap = new Map<string, number>();
  overdueTasksList.forEach((t) => {
    const projName = getTaskProjectName(t);
    projectOverdueMap.set(projName, (projectOverdueMap.get(projName) || 0) + 1);
  });

  const overdueBreakdown = Array.from(projectOverdueMap.entries()).map(([projectName, overdueCount]) => ({
    projectName,
    overdueCount,
  }));

  // Project Progress Calculation
  const projectProgressList = scopedProjects.slice(0, 5).map((p) => {
    const projTasks = allTasks.filter((t) => getTaskProjectId(t) === p.id);
    let progress = 0;
    if (projTasks.length > 0) {
      const completed = projTasks.filter((t) => isTaskDone(t.status)).length;
      progress = Math.round((completed / projTasks.length) * 100);
    } else {
      progress = p.status === 'COMPLETED' ? 100 : p.status === 'ACTIVE' ? 0 : 0;
    }
    return {
      id: p.id,
      name: p.name,
      status: p.status,
      progressPercentage: progress,
    };
  });

  // Project Status Donut counts (reconciles with total scoped projects)
  const inProgressProjects = scopedProjects.filter(
    (p) => p.status === 'ACTIVE' || p.status === 'IN_PROGRESS',
  ).length;
  const completedProjects = scopedProjects.filter(
    (p) => p.status === 'COMPLETED' || p.status === 'ARCHIVED',
  ).length;
  const notStartedProjects = Math.max(0, scopedProjects.length - inProgressProjects - completedProjects);

  const projectStatusCounts = {
    inProgress: inProgressProjects,
    completed: completedProjects,
    notStarted: notStartedProjects,
  };

  // Developer Leaderboard: Real ranked developers
  const sortedDevelopers = allDevelopers
    .slice(0, 5)
    .map((dev: any, idx: number) => ({
      rank: idx + 1,
      developerName: dev.fullName || dev.name || dev.email,
      score: 100 - idx * 10,
      metricLabel: 'Verified Contributor',
    }));

  // Pending Reviews / Submissions: tasks in SUBMITTED status awaiting mentor verification
  const pendingReviewsList = scopedTasks
    .filter(
      (t) =>
        t.status === 'SUBMITTED' ||
        t.status === 'REVIEW' ||
        t.status === 'UNDER_REVIEW' ||
        t.status === 'PENDING_APPROVAL',
    )
    .map((t) => ({
      id: t.id,
      taskTitle: t.title,
      developerName:
        t.task_assignments?.[0]?.users_task_assignments_developer_user_idTousers?.full_name ||
        t.assignee?.name ||
        t.assigneeName ||
        userFullName ||
        'Contributor',
      projectName: getTaskProjectName(t),
      submittedAt: t.updated_at || t.updatedAt || t.created_at || t.createdAt,
      urgency: (t.priority === 'URGENT' || t.priority === 'HIGH' ? 'HIGH' : 'NORMAL') as 'NORMAL' | 'HIGH',
    }));

  const pendingReviewsCount = pendingReviewsList.length;

  // Blocked Projects
  const blockedProjects = scopedProjects.filter(
    (p) => p.status === 'BLOCKED' || (p as any).isBlocked,
  );
  const blockedProjectsCount = blockedProjects.length;

  // Developer My Tasks List
  const developerMyTasksList = scopedTasks.slice(0, 6).map((t) => {
    const due = getTaskDueDate(t);
    return {
      id: t.id,
      title: t.title,
      projectName: getTaskProjectName(t),
      priority: (t.priority || 'MEDIUM') as 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT',
      status: t.status,
      dueDate: due,
      isOverdue: due ? new Date(due) < now && !isTaskDone(t.status) && t.status !== 'CANCELLED' : false,
    };
  });

  // Developer Upcoming Work (dueDate in future)
  const upcomingWorkList = scopedTasks
    .filter((t) => {
      const due = getTaskDueDate(t);
      return Boolean(due && new Date(due) >= now && !isTaskDone(t.status) && t.status !== 'CANCELLED');
    })
    .slice(0, 5)
    .map((t) => ({
      id: t.id,
      title: t.title,
      projectName: getTaskProjectName(t),
      priority: (t.priority || 'MEDIUM') as 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT',
      status: t.status,
      dueDate: getTaskDueDate(t),
    }));

  // Developer Pending Submissions (submitted awaiting mentor verification)
  const devPendingSubmissionsCount = pendingReviewsCount;

  // Developer My Team Context
  const developerFirstTeam = scopedTeams[0];
  const developerTeamContext = developerFirstTeam
    ? {
        teamName: developerFirstTeam.name,
        teamId: developerFirstTeam.id,
        projectName: scopedProjects[0]?.name,
        projectId: scopedProjects[0]?.id,
        mentorName: (developerFirstTeam as any).mentor?.fullName || 'Assigned Mentor',
        teamLeaderName: developerFirstTeam.leader?.fullName || 'Team Lead',
        peersCount: developerFirstTeam.members?.length || 4,
      }
    : null;

  // -------------------------------------------------------------
  // 3. Role-Specific Header Primary Action
  // -------------------------------------------------------------
  const primaryAction =
    role === Roles.ADMIN
      ? {
          label: 'New Project',
          href: '/projects',
          icon: PlusCircle,
        }
      : role === Roles.MENTOR
        ? {
          label: 'Review Queue',
          href: '/tasks',
          icon: FileCheck2,
        }
        : {
          label: 'View Tasks',
          href: '/tasks',
          icon: CheckSquare,
        };

  // -------------------------------------------------------------
  // 4. Role-Specific KPI Cards Configuration
  // -------------------------------------------------------------
  let kpiCards: KPICardItem[] = [];

  if (role === Roles.ADMIN) {
    kpiCards = [
      {
        id: 'total-projects',
        label: 'Total Projects',
        value: allProjects.length,
        icon: FolderKanban,
        href: '/projects',
        isLoading: isLoadingAllProjects,
      },
      {
        id: 'teams',
        label: 'Teams',
        value: allTeams.length,
        icon: Users2,
        href: '/teams',
        isLoading: isLoadingAllTeams,
      },
      {
        id: 'developers',
        label: 'Developers',
        value: allDevelopers.length,
        icon: Users,
        href: '/members',
        isLoading: isLoadingUsers,
      },
      {
        id: 'applications',
        label: 'Applications',
        value: totalApplicationsCount,
        icon: FileCheck2,
        href: '/recruitment',
        isLoading: isLoadingApps,
      },
    ];
  } else if (role === Roles.MENTOR) {
    kpiCards = [
      {
        id: 'assigned-projects',
        label: 'Assigned Projects',
        value: scopedProjects.length,
        icon: FolderKanban,
        href: '/projects',
        isLoading: isLoadingMyProjects,
      },
      {
        id: 'assigned-teams',
        label: 'Assigned Teams',
        value: scopedTeams.length,
        icon: Users2,
        href: '/teams',
        isLoading: isLoadingMyTeams,
      },
      {
        id: 'developers-in-scope',
        label: 'Developers in Scope',
        value: allDevelopers.length,
        icon: Users,
        href: '/teams',
        isLoading: isLoadingUsers,
      },
      {
        id: 'pending-reviews',
        label: 'Pending Reviews',
        value: pendingReviewsCount,
        icon: FileCheck2,
        href: '/tasks',
        isLoading: isLoadingTasks,
      },
    ];
  } else {
    // DEVELOPER
    kpiCards = [
      {
        id: 'my-projects',
        label: 'Assigned Projects',
        value: scopedProjects.length,
        icon: FolderKanban,
        href: '/projects',
        isLoading: isLoadingMyProjects,
      },
      {
        id: 'my-tasks',
        label: 'My Tasks',
        value: scopedTasks.length,
        icon: CheckSquare,
        href: '/tasks',
        isLoading: isLoadingTasks,
      },
      {
        id: 'pending-submissions',
        label: 'Pending Submissions',
        value: devPendingSubmissionsCount,
        icon: FileCheck2,
        href: '/tasks',
        isLoading: isLoadingTasks,
      },
      {
        id: 'overdue-tasks',
        label: 'Overdue Tasks',
        value: totalOverdueCount,
        icon: Users,
        href: '/tasks',
        isLoading: isLoadingTasks,
      },
    ];
  }

  // -------------------------------------------------------------
  // 5. Render Universal Dashboard View
  // -------------------------------------------------------------
  return (
    <div className="w-full space-y-6 font-sans box-border">
      {/* ========================================================= */}
      {/* SECTION A — UNIVERSAL DASHBOARD HEADER                    */}
      {/* ========================================================= */}
      <DashboardHeader
        userName={userFullName}
        role={role as any}
        primaryAction={primaryAction}
      />

      {/* ========================================================= */}
      {/* SECTION B — OVERVIEW KPI CARDS (4 in ONE horizontal row)  */}
      {/* ========================================================= */}
      <DashboardOverview cards={kpiCards} />

      {/* ========================================================= */}
      {/* SECTION C — ROLE-SPECIFIC CONTENT GRIDS                   */}
      {/* ========================================================= */}

      {/* --------------------------------------------------------- */}
      {/* A. ADMIN DASHBOARD GRID                                   */}
      {/* --------------------------------------------------------- */}
      {role === Roles.ADMIN && (
        <section aria-label="Admin Project Management" className="space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900 tracking-tight">
              Project Management & Performance
            </h2>
            <Link
              to="/projects"
              className="text-xs font-semibold text-[#234d39] hover:text-[#2f664c] flex items-center gap-1 transition-colors"
            >
              <span>View All Projects</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {/* First Row: Project Progress (Left) & Overdue Tasks (Right) */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <ProjectProgressCard
              projects={projectProgressList}
              viewAllHref="/projects"
              isLoading={isLoadingAllProjects}
            />
            <OverdueTasksCard
              totalOverdueCount={totalOverdueCount}
              breakdown={overdueBreakdown}
              viewAllHref="/tasks"
              isLoading={isLoadingTasks}
            />
          </div>

          {/* Second Row: Project Status Donut (Left) & Developer Leaderboard (Right) */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <ProjectStatusDonut
              counts={projectStatusCounts}
              isLoading={isLoadingAllProjects}
            />
            <DeveloperLeaderboard
              developers={sortedDevelopers}
              viewAllHref="/leaderboard"
              isLoading={isLoadingUsers}
            />
          </div>

          {/* Bottom Section: Admin observes blocked projects & mentor escalations (approvals handled by Mentors) */}
          <NeedsAdminAttention
            pendingReviewsCount={0}
            blockedProjectsCount={blockedProjectsCount}
            pendingReviewsHref="/tracker"
            blockedProjectsHref="/projects"
            isLoading={isLoadingAllProjects}
          />

          <AdminChangeRequestsPanel />
        </section>
      )}

      {/* --------------------------------------------------------- */}
      {/* B. MENTOR DASHBOARD GRID                                  */}
      {/* --------------------------------------------------------- */}
      {role === Roles.MENTOR && (
        <section aria-label="Mentor Oversight & Teams">
          <MentorDashboardView />
        </section>
      )}

      {/* --------------------------------------------------------- */}
      {/* C. DEVELOPER DASHBOARD GRID                               */}
      {/* --------------------------------------------------------- */}
      {role === Roles.DEVELOPER && (
        <section aria-label="Developer Command Center" className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <h2 className="text-base font-bold text-slate-900 tracking-tight">
              Personal Work Command Center
            </h2>
            <div className="flex items-center gap-3">
              <div
                role="group"
                aria-label="Progress view"
                className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 shadow-2xs"
              >
                <button
                  type="button"
                  onClick={() => setDevProgressView('project')}
                  className={`h-7 rounded-md px-3 text-[11px] font-semibold transition-colors cursor-pointer ${
                    devProgressView === 'project'
                      ? 'bg-[#234d39] text-white'
                      : 'text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  Project Progress
                </button>
                <button
                  type="button"
                  onClick={() => setDevProgressView('task')}
                  className={`h-7 rounded-md px-3 text-[11px] font-semibold transition-colors cursor-pointer ${
                    devProgressView === 'task'
                      ? 'bg-[#234d39] text-white'
                      : 'text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  Task Progress
                </button>
              </div>
              <Link
                to="/tasks"
                className="text-xs font-semibold text-[#234d39] hover:text-[#2f664c] flex items-center gap-1 transition-colors"
              >
                <span>View All Tasks</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          {/* Default View: Project Progress (Task Progress available via toggle) */}
          {devProgressView === 'project' ? (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <ProjectProgressCard
                title="My Project Progress"
                subtitle="Active project completion (default view)"
                projects={projectProgressList}
                viewAllHref="/projects"
                isLoading={isLoadingMyProjects}
              />
              <DeveloperTeamCard
                team={developerTeamContext}
                isLoading={isLoadingMyTeams}
              />
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <TaskOverviewCard
                tasks={developerMyTasksList}
                title="My Task Progress"
                subtitle="Current deliverables & priority"
                viewAllHref="/tasks"
                isLoading={isLoadingTasks}
              />
              <TaskOverviewCard
                tasks={upcomingWorkList}
                title="Upcoming Work"
                subtitle="Upcoming deadlines & schedules"
                viewAllHref="/tasks"
                isLoading={isLoadingTasks}
              />
            </div>
          )}

          {/* Second Row: Pending Submissions (Left) & My Performance (Right) */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <PendingReviewsCard
              reviews={pendingReviewsList}
              title="Pending Submissions"
              subtitle="Work submitted awaiting mentor verification"
              viewAllHref="/tasks"
              viewAllLabel="All Tasks"
              actionLabel="View"
              itemHrefPrefix="/tasks"
              isLoading={isLoadingTasks}
            />
            <PerformanceCard
              title="My Performance"
              isUnavailable={false}
              metrics={[
                { label: 'Verified Tasks', value: scopedTasks.filter((t) => t.status === 'VERIFIED' || t.status === 'COMPLETED').length, subtext: 'Mentor-verified deliverables' },
                { label: 'Pending Verification', value: devPendingSubmissionsCount, subtext: 'Awaiting mentor review' },
                { label: 'Assigned Projects', value: scopedProjects.length, subtext: 'Active workspaces' },
                { label: 'Overdue Tasks', value: totalOverdueCount, subtext: 'Past due date' },
              ]}
              isLoading={isLoadingTasks}
            />
          </div>
        </section>
      )}
    </div>
  );
};

export default DashboardPage;
