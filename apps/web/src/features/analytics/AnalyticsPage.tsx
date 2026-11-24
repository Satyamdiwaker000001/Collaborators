import { useState, useMemo } from 'react';
import { useTasks } from '@/features/tasks/hooks/useTasks';
import { useTeams } from '@/features/teams/hooks/useTeams';
import { useProjects } from '@/features/projects/hooks/useProjects';
import { TaskStatuses, TaskPriorities } from '@/types';
import { Skeleton } from '@/components/ui/Skeleton';
import {
  AnalyticsOverviewCards,
  AnalyticsHeader,
  AnalyticsStatusChart,
  AnalyticsTeamVelocity,
  AnalyticsPriorityBreakdown,
  AnalyticsFiltersToolbar,
  TeamVelocityDrilldownModal,
  type TeamVelocityMetric,
  type TimeWindow,
} from './components';

export function AnalyticsPage() {
  const [timeWindow, setTimeWindow] = useState<TimeWindow>('ALL');
  const [selectedTeam, setSelectedTeam] = useState('ALL');
  const [drilldownTeam, setDrilldownTeam] = useState<TeamVelocityMetric | null>(null);

  // 1. Load tasks
  const { data: tasksData, isLoading: isLoadingTasks } = useTasks({ limit: 1000 });
  const rawTasks = (tasksData as any)?.data;
  const tasks: any[] = Array.isArray(rawTasks)
    ? rawTasks
    : Array.isArray(rawTasks?.data)
      ? rawTasks.data
      : [];

  // 2. Load teams & projects
  const { data: teamsData, isLoading: isLoadingTeams } = useTeams({ limit: 100 });
  const rawTeams = (teamsData as any)?.data;
  const teams: any[] = Array.isArray(rawTeams)
    ? rawTeams
    : Array.isArray(rawTeams?.data)
      ? rawTeams.data
      : [];

  const { data: projectsData } = useProjects({ limit: 100 });
  const rawProjects = (projectsData as any)?.data;
  const projects: any[] = Array.isArray(rawProjects)
    ? rawProjects
    : Array.isArray(rawProjects?.data)
      ? rawProjects.data
      : [];

  // Project map
  const projectTeamMap = useMemo(() => {
    const map = new Map<string, string>();
    projects.forEach((p) => {
      if (p.teamId) map.set(p.id, p.teamId);
    });
    return map;
  }, [projects]);

  // Analytics aggregation with time window & team filtering
  const analytics = useMemo(() => {
    const now = new Date();
    let filteredTasks = tasks;

    // Apply Time Window filter
    if (timeWindow === '30D') {
      const past30 = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      filteredTasks = filteredTasks.filter((t) => new Date(t.createdAt) >= past30);
    } else if (timeWindow === '90D') {
      const past90 = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
      filteredTasks = filteredTasks.filter((t) => new Date(t.createdAt) >= past90);
    } else if (timeWindow === 'YEAR') {
      const startOfYear = new Date(now.getFullYear(), 0, 1);
      filteredTasks = filteredTasks.filter((t) => new Date(t.createdAt) >= startOfYear);
    }

    // Apply Team filter if selected
    if (selectedTeam !== 'ALL') {
      filteredTasks = filteredTasks.filter((t) => {
        const teamId = projectTeamMap.get(t.projectId) || (t as any).teamId;
        return teamId === selectedTeam;
      });
    }

    const total = filteredTasks.length;
    const completed = filteredTasks.filter((t) => t.status === TaskStatuses.COMPLETED).length;
    const inProgress = filteredTasks.filter((t) => t.status === TaskStatuses.IN_PROGRESS).length;
    const inReview = filteredTasks.filter((t) => t.status === TaskStatuses.IN_REVIEW).length;
    const blocked = filteredTasks.filter((t) => t.status === TaskStatuses.BLOCKED).length;
    const todo = filteredTasks.filter(
      (t) => t.status === TaskStatuses.TODO || t.status === TaskStatuses.BACKLOG
    ).length;

    const overdue = filteredTasks.filter((t) => {
      if (!t.dueDate || t.status === TaskStatuses.COMPLETED) return false;
      return new Date(t.dueDate) < now;
    }).length;

    const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0;
    const inFlight = inProgress + inReview;

    // Status distribution
    const statusDistribution = [
      {
        status: 'Completed',
        count: completed,
        percentage: total > 0 ? Math.round((completed / total) * 100) : 0,
        color: 'text-emerald-700',
        bg: 'bg-emerald-500',
      },
      {
        status: 'In Progress',
        count: inProgress,
        percentage: total > 0 ? Math.round((inProgress / total) * 100) : 0,
        color: 'text-sky-700',
        bg: 'bg-sky-500',
      },
      {
        status: 'In Review',
        count: inReview,
        percentage: total > 0 ? Math.round((inReview / total) * 100) : 0,
        color: 'text-indigo-700',
        bg: 'bg-indigo-500',
      },
      {
        status: 'To Do',
        count: todo,
        percentage: total > 0 ? Math.round((todo / total) * 100) : 0,
        color: 'text-slate-600',
        bg: 'bg-slate-400',
      },
      {
        status: 'Blocked',
        count: blocked,
        percentage: total > 0 ? Math.round((blocked / total) * 100) : 0,
        color: 'text-rose-700',
        bg: 'bg-rose-500',
      },
    ];

    // Priority breakdown
    const priorityKeys = [
      { key: TaskPriorities.CRITICAL, label: 'Critical', color: 'text-rose-700', bg: 'bg-rose-50 border-rose-100' },
      { key: TaskPriorities.HIGH, label: 'High', color: 'text-amber-700', bg: 'bg-amber-50 border-amber-100' },
      { key: TaskPriorities.MEDIUM, label: 'Medium', color: 'text-sky-700', bg: 'bg-sky-50 border-sky-100' },
      { key: TaskPriorities.LOW, label: 'Low', color: 'text-slate-600', bg: 'bg-slate-50 border-slate-200' },
    ];

    const priorityBreakdown = priorityKeys.map((pk) => {
      const pTasks = filteredTasks.filter((t) => t.priority === pk.key);
      const pCompleted = pTasks.filter((t) => t.status === TaskStatuses.COMPLETED).length;
      const rate = pTasks.length > 0 ? Math.round((pCompleted / pTasks.length) * 100) : 0;
      return {
        priority: pk.label,
        count: pTasks.length,
        completed: pCompleted,
        rate,
        color: pk.color,
        bg: pk.bg,
      };
    });

    // Team velocity (calculates across filtered task scope)
    const activeTeamsList = selectedTeam === 'ALL'
      ? teams
      : teams.filter((t) => t.id === selectedTeam);

    const teamVelocity: TeamVelocityMetric[] = activeTeamsList.map((team) => {
      const teamTasks = filteredTasks.filter((t) => {
        const teamId = projectTeamMap.get(t.projectId) || (t as any).teamId;
        return teamId === team.id;
      });

      const teamCompleted = teamTasks.filter((t) => t.status === TaskStatuses.COMPLETED).length;
      const rate = teamTasks.length > 0 ? Math.round((teamCompleted / teamTasks.length) * 100) : 0;

      return {
        teamId: team.id,
        teamName: team.name,
        totalTasks: teamTasks.length,
        completedTasks: teamCompleted,
        completionRate: rate,
        activeMembers: team.activeMemberCount || 0,
      };
    });

    return {
      total,
      completionRate,
      inFlight,
      overdue,
      statusDistribution,
      priorityBreakdown,
      teamVelocity,
    };
  }, [tasks, teams, projectTeamMap, timeWindow, selectedTeam]);

  const isLoading = isLoadingTasks || isLoadingTeams;
  const isFiltered = timeWindow !== 'ALL' || selectedTeam !== 'ALL';

  const timeWindowLabels: Record<TimeWindow, string> = {
    ALL: 'All-Time Cumulative',
    '30D': 'Last 30 Days',
    '90D': 'Last Quarter (90D)',
    YEAR: 'Current Calendar Year',
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12 font-sans">
      {/* 1. Header with dynamic window indicator */}
      <AnalyticsHeader timeframeLabel={timeWindowLabels[timeWindow]} />

      {/* 2. Overview KPI Cards */}
      <AnalyticsOverviewCards
        totalTasks={analytics.total}
        completionRate={analytics.completionRate}
        inFlightTasks={analytics.inFlight}
        overdueTasks={analytics.overdue}
      />

      {/* 3. Filters Toolbar */}
      <AnalyticsFiltersToolbar
        timeWindow={timeWindow}
        onTimeWindowChange={setTimeWindow}
        selectedTeam={selectedTeam}
        onTeamChange={setSelectedTeam}
        teams={teams}
        onReset={() => {
          setTimeWindow('ALL');
          setSelectedTeam('ALL');
        }}
        isFiltered={isFiltered}
      />

      {/* 4. Status Distribution & Team Velocity Grids */}
      {isLoading ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Skeleton className="h-64 rounded-2xl" />
          <Skeleton className="h-64 rounded-2xl" />
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <AnalyticsStatusChart
            distribution={analytics.statusDistribution}
            totalTasks={analytics.total}
          />
          <AnalyticsTeamVelocity
            teams={analytics.teamVelocity}
            onSelectTeam={(t) => setDrilldownTeam(t)}
          />
        </div>
      )}

      {/* 5. Priority Health & Resolution SLAs */}
      {isLoading ? (
        <Skeleton className="h-40 rounded-2xl" />
      ) : (
        <AnalyticsPriorityBreakdown priorities={analytics.priorityBreakdown} />
      )}

      {/* 6. Squad Velocity Drilldown Modal */}
      <TeamVelocityDrilldownModal
        team={drilldownTeam}
        isOpen={Boolean(drilldownTeam)}
        onClose={() => setDrilldownTeam(null)}
      />
    </div>
  );
}

export default AnalyticsPage;
