import { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useLeaderboard } from '@/features/projects/hooks/useProjects';
import { useAuthStore } from '@/features/auth/authStore';
import { Skeleton } from '@/components/ui/Skeleton';
import { ArrowRight, Target, Trophy } from 'lucide-react';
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

  const { data: leaderboardData, isLoading } = useLeaderboard();
  const teamStandings = leaderboardData?.data?.teamStandings ?? [];
  const summary = leaderboardData?.data?.summary ?? {
    rankedCount: 0,
    topScore: 0,
    averageScore: 0,
    totalCompleted: 0,
  };

  const teams = useMemo(
    () => teamStandings.map((t) => ({ id: t.teamId, name: t.teamName })),
    [teamStandings],
  );

  const allRankedDevelopers: LeaderboardRankItem[] = useMemo(() => {
    const entries = leaderboardData?.data?.developers ?? [];
    return entries.map((entry) => ({
      userId: entry.userId,
      rank: entry.rank,
      name: entry.name,
      email: entry.email,
      avatarUrl: entry.avatarUrl ?? undefined,
      score: entry.score,
      completedTasks: entry.completedTasks,
      inProgressTasks: entry.inProgressTasks,
      teamName: entry.teamName ?? undefined,
      isCurrentUser: entry.userId === currentUser?.id,
    }));
  }, [leaderboardData, currentUser?.id]);

  const filteredDevelopers = useMemo(() => {
    let list = allRankedDevelopers;

    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (d) => d.name.toLowerCase().includes(q) || d.email.toLowerCase().includes(q),
      );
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

  const isFiltered = Boolean(search.trim() || selectedTeam !== 'ALL' || sortBy !== 'score');

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* 1. Header with stats */}
      <LeaderboardHeader totalRanked={allRankedDevelopers.length} />

      {/* 2. Overview KPI Summary Cards */}
      <LeaderboardOverviewCards
        rankedCount={summary.rankedCount}
        topScore={summary.topScore}
        averageScore={summary.averageScore}
        totalCompletedTasks={summary.totalCompleted}
      />

      {/* 3. Live Team Goal Progress Standings (Connected to Tracker) */}
      {!isLoading && teamStandings.length > 0 && (
        <div className="rounded-3xl border border-black/[0.05] dark:border-white/10 bg-white dark:bg-[#161619] p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div className="flex items-center gap-2">
              <Target className="w-4 h-4 text-[#111111] dark:text-stone-100" />
              <h2 className="text-sm font-medium tracking-[-0.01em] text-[#111111] dark:text-stone-100">
                Team Progress Standings (Live Tracker)
              </h2>
            </div>
            <Link
              to="/tracker"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#111111] hover:underline"
            >
              Open Full Tracker
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {teamStandings.map((team) => (
              <div
                key={team.teamId}
                className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-900 truncate">
                    {team.teamName}
                  </span>
                  <span className="font-mono text-xs font-bold text-[#111111]">
                    {team.progressPercent}%
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-slate-200 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#111111] transition-all"
                    style={{ width: `${team.progressPercent}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-[11px] text-slate-500">
                  <span>{team.projectCount} project{team.projectCount === 1 ? '' : 's'}</span>
                  <span>
                    {team.completedTasks}/{team.totalTasks} verified
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 4. Top-3 Podium */}
      {!isLoading && allRankedDevelopers.length >= 3 && !isFiltered && (
        <LeaderboardPodium topThree={allRankedDevelopers.slice(0, 3)} />
      )}

      {/* 5. Filters Toolbar */}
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

      {/* 6. Ranked Contributor Table */}
      {isLoading ? (
        <div className="p-6 rounded-2xl bg-white border border-[#e8e8e4] space-y-3">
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
        <div className="flex flex-col items-center justify-center p-12 text-center rounded-2xl border border-dashed border-[#e8e8e4] bg-white shadow-xs">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#e8e8e4]/50 text-[#111111] mb-3">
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

      {/* 7. Developer Performance Dossier Modal */}
      <DeveloperPerformanceModal
        developer={inspectDev}
        isOpen={Boolean(inspectDev)}
        onClose={() => setInspectDev(null)}
      />
    </div>
  );
}

export default LeaderboardPage;
