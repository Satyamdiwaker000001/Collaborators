import React, { useState, useMemo } from 'react';
import { useTeams, useCreateTeam, useArchiveTeam } from './hooks/useTeams';
import { useUsers } from '@/features/users/hooks/useUsers';
import { useProjects } from '@/features/projects/hooks/useProjects';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Dialog } from '@/components/ui/Dialog';
import { Textarea } from '@/components/ui/Textarea';
import { ErrorState } from '@/components/ui/ErrorState';
import { Skeleton } from '@/components/ui/Skeleton';
import { useAuthStore } from '@/features/auth/authStore';
import { Roles, TeamStatuses, type TeamStatus, type TeamItem } from '@/types';
import { Sparkles, Building2 } from 'lucide-react';
import {
  TeamOverviewCards,
  TeamHeader,
  TeamFiltersToolbar,
  TeamItemCard,
} from './components';

export function TeamsPage() {
  const { user } = useAuthStore();
  const isAdmin = user?.role === Roles.ADMIN;

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<TeamStatus | ''>('');
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  // Form state
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [description, setDescription] = useState('');
  const [selectedMentorId, setSelectedMentorId] = useState('');
  const [selectedMemberIds, setSelectedMemberIds] = useState<string[]>([]);
  const [selectedLeaderId, setSelectedLeaderId] = useState('');
  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [formError, setFormError] = useState('');

  const { data: mentorsData } = useUsers({ role: Roles.MENTOR, limit: 100 });
  const { data: developersData } = useUsers({ role: Roles.DEVELOPER, limit: 100 });
  const { data: projectsData } = useProjects({ limit: 100 });

  const mentors: any[] = Array.isArray((mentorsData as any)?.data) ? (mentorsData as any).data : [];
  const developers: any[] = Array.isArray((developersData as any)?.data) ? (developersData as any).data : [];
  const projects: any[] = Array.isArray((projectsData as any)?.data) ? (projectsData as any).data : [];

  const { data, isLoading, isError, error, refetch } = useTeams({
    search: search.trim() || undefined,
    status: statusFilter || undefined,
    limit: 100,
  });

  const { mutate: createTeam, isPending: isCreating } = useCreateTeam();
  const { mutate: archiveTeam, isPending: isArchiving } = useArchiveTeam();

  const rawTeams = (data as any)?.data;
  const teams: TeamItem[] = Array.isArray(rawTeams)
    ? rawTeams
    : Array.isArray(rawTeams?.data)
      ? rawTeams.data
      : [];

  // Metrics computation from real data
  const metrics = useMemo(() => {
    const totalTeams = teams.length;
    const activeTeams = teams.filter((t) => t.status === TeamStatuses.ACTIVE).length;
    const archivedTeams = teams.filter((t) => t.status === TeamStatuses.ARCHIVED).length;
    const totalMembers = teams.reduce((acc, t) => acc + (t.activeMemberCount || 0), 0);
    const totalMentors = teams.reduce((acc, t) => acc + (t.activeMentorCount || 0), 0);

    return { totalTeams, activeTeams, archivedTeams, totalMembers, totalMentors };
  }, [teams]);

  const handleAutoGenerateName = () => {
    const suffix = Math.random().toString(36).substring(2, 6).toUpperCase();
    setName(`Squad ${suffix}`);
    setCode(`SQD-${suffix}`);
  };

  const toggleMember = (devId: string) => {
    setSelectedMemberIds((prev) => {
      const next = prev.includes(devId) ? prev.filter((id) => id !== devId) : [...prev, devId];
      if (!next.includes(selectedLeaderId)) {
        setSelectedLeaderId(next[0] || '');
      }
      return next;
    });
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !code.trim()) {
      setFormError('Team name and unique code are required.');
      return;
    }
    if (!selectedMentorId) {
      setFormError('A mentor must be assigned to the team.');
      return;
    }
    if (selectedMemberIds.length === 0) {
      setFormError('At least one developer must be added to the team.');
      return;
    }
    if (!selectedLeaderId || !selectedMemberIds.includes(selectedLeaderId)) {
      setFormError('A team leader must be selected from the team members.');
      return;
    }
    setFormError('');

    createTeam(
      {
        name: name.trim(),
        code: code.trim().toUpperCase(),
        description: description.trim() || undefined,
        mentorIds: [selectedMentorId],
        memberIds: selectedMemberIds,
        leaderId: selectedLeaderId,
        projectId: selectedProjectId || null,
      } as any,
      {
        onSuccess: () => {
          setIsCreateOpen(false);
          setName('');
          setCode('');
          setDescription('');
          setSelectedMentorId('');
          setSelectedMemberIds([]);
          setSelectedLeaderId('');
          setSelectedProjectId('');
        },
        onError: (err: any) => {
          setFormError(err.message || 'Failed to create team. Ensure name and code are unique.');
        },
      }
    );
  };

  const handleArchive = (teamId: string) => {
    if (confirm('Are you sure you want to archive this squad? Active projects will be locked.')) {
      archiveTeam(teamId);
    }
  };

  const isFiltered = Boolean(search.trim() || statusFilter);

  return (
    <div className="space-y-5 max-w-7xl mx-auto pb-12">
      {/* 1. Header with Stats and Create CTA */}
      <TeamHeader
        totalCount={metrics.totalTeams}
        canCreate={isAdmin}
        onCreateOpen={() => setIsCreateOpen(true)}
      />

      {/* 2. Overview KPI Summary Cards */}
      <TeamOverviewCards
        totalTeams={metrics.totalTeams}
        activeTeams={metrics.activeTeams}
        totalMembers={metrics.totalMembers}
        totalMentors={metrics.totalMentors}
        archivedTeams={metrics.archivedTeams}
      />

      {/* 3. Filters Toolbar */}
      <TeamFiltersToolbar
        search={search}
        onSearchChange={setSearch}
        statusFilter={statusFilter}
        onStatusFilterChange={setStatusFilter}
        onReset={() => {
          setSearch('');
          setStatusFilter('');
        }}
        isFiltered={isFiltered}
      />

      {/* 4. Adaptive Squads Collection */}
      {isError ? (
        <div className="p-8 rounded-2xl bg-white border border-[#dbe3dc] shadow-xs">
          <ErrorState
            title="Failed to load team squads"
            message={error?.message || 'Error occurred while retrieving team workspaces.'}
            onRetry={() => refetch()}
          />
        </div>
      ) : isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div
              key={`team-skeleton-${idx}`}
              className="p-4 rounded-xl border border-slate-200/70 bg-white space-y-3"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Skeleton className="h-10 w-10 rounded-xl" />
                  <div className="space-y-1.5">
                    <Skeleton className="h-4 w-40" />
                    <Skeleton className="h-3 w-24" />
                  </div>
                </div>
                <Skeleton className="h-6 w-20 rounded-full" />
              </div>
            </div>
          ))}
        </div>
      ) : teams.length === 0 ? (
        <div className="flex flex-col items-center justify-center p-12 text-center rounded-2xl border border-dashed border-[#dbe3dc] bg-white shadow-xs">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#dbe3dc]/50 text-[#234d39] mb-3">
            <Building2 className="w-6 h-6" />
          </div>
          <h3 className="text-sm font-bold text-slate-900">No teams found</h3>
          <p className="text-xs text-slate-500 max-w-sm mt-1">
            {isFiltered
              ? 'No teams match your active search filters. Try clearing or relaxing your criteria.'
              : 'No teams have been established yet. Get started by provisioning the first team squad.'}
          </p>
          {isAdmin && (
            <Button
              variant="primary"
              size="sm"
              onClick={() => setIsCreateOpen(true)}
              className="mt-4"
            >
              <Sparkles className="w-3.5 h-3.5 mr-1.5" />
              Create Team Squad
            </Button>
          )}
        </div>
      ) : (
        <div className="space-y-2.5">
          {teams.map((t) => (
            <TeamItemCard
              key={t.id}
              team={t}
              isAdmin={isAdmin}
              onArchive={handleArchive}
              isArchiving={isArchiving}
            />
          ))}
        </div>
      )}

      {/* 5. Create Team Modal */}
      <Dialog
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        title="Provision Team Squad"
        description="Establish an organizational squad boundary with an immutable uppercase code."
      >
        <form onSubmit={handleCreateSubmit} className="space-y-4">
          {formError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 font-medium">
              {formError}
            </div>
          )}

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-medium text-slate-700">
                Team Squad Name <span className="text-rose-500">*</span>
              </label>
              <button
                type="button"
                onClick={handleAutoGenerateName}
                className="text-xs font-medium text-brand-600 hover:text-brand-700"
              >
                Auto-generate
              </button>
            </div>
            <Input
              placeholder="e.g. Core Engine Team"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          <Input
            label="Unique Squad Code"
            placeholder="e.g. CORE-ENG"
            helperText="3 to 20 uppercase alphanumeric chars & hyphens"
            required
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
          />

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Mentor <span className="text-rose-500">*</span>
            </label>
            <select
              required
              value={selectedMentorId}
              onChange={(e) => setSelectedMentorId(e.target.value)}
              className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-brand-500 focus:outline-none"
            >
              <option value="">Select a mentor...</option>
              {mentors.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.displayName || `${m.firstName} ${m.lastName || ''}`.trim() || m.email}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Team Members (Developers) <span className="text-rose-500">*</span>
            </label>
            <div className="max-h-32 overflow-y-auto rounded-md border border-slate-200 p-2 space-y-1.5">
              {developers.length === 0 ? (
                <p className="text-xs text-slate-500">No developers available.</p>
              ) : (
                developers.map((dev) => (
                  <label key={dev.id} className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={selectedMemberIds.includes(dev.id)}
                      onChange={() => toggleMember(dev.id)}
                      className="rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                    />
                    <span>{dev.displayName || `${dev.firstName} ${dev.lastName || ''}`.trim() || dev.email}</span>
                  </label>
                ))
              )}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Team Leader <span className="text-rose-500">*</span>
            </label>
            <select
              required
              value={selectedLeaderId}
              onChange={(e) => setSelectedLeaderId(e.target.value)}
              disabled={selectedMemberIds.length === 0}
              className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-brand-500 focus:outline-none disabled:bg-slate-50"
            >
              <option value="">
                {selectedMemberIds.length === 0 ? 'Select team members first...' : 'Select team leader...'}
              </option>
              {developers
                .filter((d) => selectedMemberIds.includes(d.id))
                .map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.displayName || `${d.firstName} ${d.lastName || ''}`.trim() || d.email}
                  </option>
                ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Assign Project (Optional)
            </label>
            <select
              value={selectedProjectId}
              onChange={(e) => setSelectedProjectId(e.target.value)}
              className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-brand-500 focus:outline-none"
            >
              <option value="">No project assigned</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          <Textarea
            label="Charter & Purpose"
            placeholder="Squad objectives, charter, and scope..."
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setIsCreateOpen(false)}
              disabled={isCreating}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary" isLoading={isCreating}>
              Provision Team
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}

export default TeamsPage;
