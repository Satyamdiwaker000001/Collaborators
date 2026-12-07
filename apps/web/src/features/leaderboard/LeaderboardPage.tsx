import { useState, useMemo } from 'react';
import { useUsers } from '@/features/users/hooks/useUsers';
import { useTasks } from '@/features/tasks/hooks/useTasks';
import { useTeams } from '@/features/teams/hooks/useTeams';
import { useProjects } from '@/features/projects/hooks/useProjects';
import { useAuthStore } from '@/features/auth/authStore';
import { Roles, TaskStatuses, TaskPriorities } from '@/types';
import { Skeleton } from '@/components/ui/Skeleton';
import { Trophy } from 'lucide-react';
import {
  LeaderboardOverviewCards,
  LeaderboardHeader,
  LeaderboardPodium,
  LeaderboardTable,
  LeaderboardFiltersToolbar,
  DeveloperPerformanceModal,
  type LeaderboardRankItem,
} from './components';

export function LeaderboardPage() {
  const { user: currentUser } = useAuthStore();

  const [search, setSearch] = useState('');
  const [selectedTeam, setSelectedTeam] = useState('ALL');
  const [sortBy, setSortBy] = useState<'score' | 'completed' | 'inProgress'>('score');
  const [inspectDev, setInspectDev] = useState<LeaderboardRankItem | null>(null);

  // 1. Load users
  const { data: usersData, isLoading: isLoadingUsers } = useUsers({ limit: 100 });
  const rawUsers = (usersData as any)?.data;
  const users: any[] = Array.isArray(rawUsers)
    ? rawUsers
    : Array.isArray(rawUsers?.data)
      ? rawUsers.data
      : [];

  // 2. Load tasks
  const { data: tasksData, isLoading: isLoadingTasks } = useTasks({ limit: 500 });
  const rawTasks = (tasksData as any)?.data;
  const tasks: any[] = Array.isArray(rawTasks)
    ? rawTasks
    : Array.isArray(rawTasks?.data)
      ? rawTasks.data
      : [];

  // 3. Load teams & projects for squad mapping
  const { data: teamsData } = useTeams({ limit: 100 });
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

  // Project ID to Team Name map
  const projectToTeamMap = useMemo(() => {
    const teamMap = new Map<string, string>();
    teams.forEach((t) => teamMap.set(t.id, t.name));

    const projMap = new Map<string, string>();
    projects.forEach((p) => {
      if (p.teamId && teamMap.has(p.teamId)) {
        projMap.set(p.id, teamMap.get(p.teamId)!);
      }
    });
    return projMap;
  }, [teams, projects]);

  // Compute developer rankings from real completed tasks & priority weights
  const { allRankedDevelopers, topScore, averageScore, totalCompleted } = useMemo(() => {
    const devMap = new Map<
      string,
      {
        user: any;
        score: number;
        completed: number;
        inProgress: number;
        primaryTeam?: string;
      }
    >();

    // Initialize all developers
    users
      .filter((u) => u.role === Roles.DEVELOPER)
      .forEach((dev) => {
        devMap.set(dev.id, {
          user: dev,
          score: 0,
          completed: 0,
          inProgress: 0,
        });
      });

    let overallCompleted = 0;

    // Attribute points for verified completions and ongoing commitments
    tasks.forEach((t) => {
      const devId = t.assigneeId || t.developerId;
      if (!devId || !devMap.has(devId)) return;

      const record = devMap.get(devId)!;

      // Assign primary team if available
      if (!record.primaryTeam && t.projectId && projectToTeamMap.has(t.projectId)) {
        record.primaryTeam = projectToTeamMap.get(t.projectId);
      }

      if (t.status === TaskStatuses.COMPLETED) {
        overallCompleted += 1;
        record.completed += 1;

        // Base points: 20 per completed task
        let taskPoints = 20;

        // Priority bonuses
        if (t.priority === TaskPriorities.CRITICAL) taskPoints += 30;
        else if (t.priority === TaskPriorities.HIGH) taskPoints += 20;
        else if (t.priority === TaskPriorities.MEDIUM) taskPoints += 10;
        else if (t.priority === TaskPriorities.LOW) taskPoints += 5;

        record.score += taskPoints;
      } else if (t.status === TaskStatuses.IN_PROGRESS || t.status === TaskStatuses.IN_REVIEW) {
        record.inProgress += 1;
        // Minor velocity points for active deliverables
        record.score += 5;
      }
    });

    // Base sort descending by score, then by completed count
    const sorted = Array.from(devMap.values()).sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return b.completed - a.completed;
    });

    const ranked: LeaderboardRankItem[] = sorted.map((entry, idx) => ({
      userId: entry.user.id,
      rank: idx + 1,
      name:
        entry.user.displayName ||
        [entry.user.firstName, entry.user.lastName].filter(Boolean).join(' ') ||
        entry.user.email,
      email: entry.user.email,
      avatarUrl: entry.user.profileImageRef,
      score: entry.score,
      completedTasks: entry.completed,
      inProgressTasks: entry.inProgress,
      teamName: entry.primaryTeam,
      isCurrentUser: entry.user.id === currentUser?.id,
    }));

    const maxScore = ranked.length > 0 ? ranked[0].score : 0;
    const avgScore =
      ranked.length > 0
        ? Math.round(ranked.reduce((acc, r) => acc + r.score, 0) / ranked.length)
        : 0;

    return {
      allRankedDevelopers: ranked,
      topScore: maxScore,
      averageScore: avgScore,
      totalCompleted: overallCompleted,
    };
  }, [users, tasks, projectToTeamMap, currentUser?.id]);

  // Client-side filtering & custom sorting
  const filteredDevelopers = useMemo(() => {
    let list = allRankedDevelopers;

    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter((d) => d.name.toLowerCase().includes(q) || d.email.toLowerCase().includes(q));
    }

    if (selectedTeam !== 'ALL') {
      list = list.filter((d) => d.teamName === selectedTeam);
    }

    if (sortBy === 'completed') {
      list = [...list].sort((a, b) => b.completedTasks - a.completedTasks);
    } else if (sortBy === 'inProgress') {
      list = [...list].sort((a, b) => b.inProgressTasks - a.inProgressTasks);
    }

    return list;
  }, [allRankedDevelopers, search, selectedTeam, sortBy]);

  const isLoading = isLoadingUsers || isLoadingTasks;
  const isFiltered = Boolean(search.trim() || selectedTeam !== 'ALL' || sortBy !== 'score');

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* 1. Header with stats */}
      <LeaderboardHeader totalRanked={allRankedDevelopers.length} />

      {/* 2. Overview KPI Summary Cards */}
      <LeaderboardOverviewCards
        rankedCount={allRankedDevelopers.length}
        topScore={topScore}
        averageScore={averageScore}
        totalCompletedTasks={totalCompleted}
      />

      {/* 3. Top-3 Podium (Honors all-time cohort leaders) */}
      {!isLoading && allRankedDevelopers.length >= 3 && !isFiltered && (
        <LeaderboardPodium topThree={allRankedDevelopers.slice(0, 3)} />
      )}

      {/* 4. Filters Toolbar */}
      <LeaderboardFiltersToolbar
        search={search}
        onSearchChange={setSearch}
        selectedTeam={selectedTeam}
        onTeamChange={setSelectedTeam}
        teams={teams}
        sortBy={sortBy}
        onSortByChange={setSortBy}
        onReset={() => {
          setSearch('');
          setSelectedTeam('ALL');
          setSortBy('score');
        }}
        isFiltered={isFiltered}
      />

      {/* 5. Ranked Contributor Table */}
      {isLoading ? (
        <div className="p-6 rounded-2xl bg-white border border-[#dbe3dc] space-y-3">
          {Array.from({ length: 5 }).map((_, idx) => (
            <div key={`leaderboard-skeleton-${idx}`} className="flex items-center justify-between py-2">
              <div className="flex items-center gap-3">
                <Skeleton className="h-8 w-8 rounded-xl" />
                <Skeleton className="h-4 w-36" />
              </div>
              <Skeleton className="h-6 w-20 rounded-xl" />
            </div>
          ))}
        </div>
      ) : filteredDevelopers.length === 0 ? (
        <div className="flex flex-col items-center justify-center p-12 text-center rounded-2xl border border-dashed border-[#dbe3dc] bg-white shadow-xs">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#dbe3dc]/50 text-[#234d39] mb-3">
            <Trophy className="w-6 h-6" />
          </div>
          <h3 className="text-sm font-bold text-slate-900">No ranked contributors found</h3>
          <p className="text-xs text-slate-500 max-w-sm mt-1">
            {isFiltered
              ? 'No developers match your active search or squad filters. Try resetting filters.'
              : 'As developers deliver tasks and mentor evaluations verify completed milestones, points and standings will populate automatically.'}
          </p>
        </div>
      ) : (
        <LeaderboardTable
          items={filteredDevelopers}
          onSelectDeveloper={(dev) => setInspectDev(dev)}
        />
      )}

      {/* 6. Developer Performance Dossier Modal */}
      <DeveloperPerformanceModal
        developer={inspectDev}
        isOpen={Boolean(inspectDev)}
        onClose={() => setInspectDev(null)}
      />
    </div>
  );
}

export default LeaderboardPage;
