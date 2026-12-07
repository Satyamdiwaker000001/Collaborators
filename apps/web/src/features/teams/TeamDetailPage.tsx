import React, { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useTeam, useUpdateTeam } from './hooks/useTeams';
import { useUsers } from '@/features/users/hooks/useUsers';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { Skeleton } from '@/components/ui/Skeleton';
import { ErrorState } from '@/components/ui/ErrorState';
import { useAuthStore } from '@/features/auth/authStore';
import { teamService } from '@/services/api/teamService';
import { Roles, type TeamStatus } from '@/types';
import {
  ArrowLeft,
  FolderKanban,
  History,
  Edit,
  CheckCircle,
} from 'lucide-react';
import {
  TeamStatusBadge,
  TeamMemberList,
  TeamMentorList,
  EditTeamModal,
} from './components';

export function TeamDetailPage() {
  const { teamId } = useParams<{ teamId: string }>();
  const { user } = useAuthStore();
  const isAdmin = user?.role === Roles.ADMIN;
  const isMentor = user?.role === Roles.MENTOR;
  const canManage = isAdmin || isMentor;

  const [activeTab, setActiveTab] = useState<'overview' | 'members' | 'mentors' | 'history'>('overview');

  // Query team details
  const { data, isLoading, isError, error, refetch } = useTeam(teamId || '');
  const { mutateAsync: updateTeamMutation, isPending: isUpdatingTeam } = useUpdateTeam();

  // Query users for assign modals
  const { data: usersData } = useUsers({ limit: 100 });
  const rawUsers = (usersData as any)?.data;
  const allUsers: any[] = Array.isArray(rawUsers)
    ? rawUsers
    : Array.isArray(rawUsers?.data)
      ? rawUsers.data
      : [];

  // Modals state
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isAddMemberOpen, setIsAddMemberOpen] = useState(false);
  const [isAssignMentorOpen, setIsAssignMentorOpen] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState('');
  const [isSubmittingAction, setIsSubmittingAction] = useState(false);
  const [actionError, setActionError] = useState('');
  const [actionSuccess, setActionSuccess] = useState('');

  if (isLoading) {
    return (
      <div className="space-y-6 max-w-7xl mx-auto pb-12">
        <Skeleton className="h-6 w-36 rounded" />
        <Skeleton className="h-32 w-full rounded-2xl" />
        <Skeleton className="h-64 w-full rounded-2xl" />
      </div>
    );
  }

  if (isError || !data?.data) {
    return (
      <div className="p-8 max-w-7xl mx-auto">
        <ErrorState
          title="Team Not Found"
          message={error?.message || 'Unable to retrieve team details or access is restricted.'}
          onRetry={() => refetch()}
        />
      </div>
    );
  }

  const { team, members = [], mentors = [] } = data.data;

  // Handlers for managing roster
  const handleEditTeam = async (
    tId: string,
    updates: {
      name: string;
      description?: string;
      status: TeamStatus;
    }
  ) => {
    await updateTeamMutation({
      teamId: tId,
      data: updates,
    });
    setActionSuccess('Team squad metadata updated successfully.');
    refetch();
  };

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUserId) return;
    try {
      setIsSubmittingAction(true);
      setActionError('');
      await teamService.addMember(team.id, selectedUserId);
      setIsAddMemberOpen(false);
      setSelectedUserId('');
      setActionSuccess('Developer added to squad.');
      refetch();
    } catch (err: any) {
      setActionError(err?.response?.data?.message || err?.message || 'Failed to add developer.');
    } finally {
      setIsSubmittingAction(false);
    }
  };

  const handleRemoveMember = async (userId: string) => {
    if (!confirm('Are you sure you want to remove this developer from the squad?')) return;
    try {
      setIsSubmittingAction(true);
      await teamService.removeMember(team.id, userId);
      setActionSuccess('Developer removed from squad.');
      refetch();
    } catch (err: any) {
      alert(err?.response?.data?.message || err?.message || 'Failed to remove developer.');
    } finally {
      setIsSubmittingAction(false);
    }
  };

  const handleAssignMentor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUserId) return;
    try {
      setIsSubmittingAction(true);
      setActionError('');
      await teamService.assignMentor(team.id, selectedUserId);
      setIsAssignMentorOpen(false);
      setSelectedUserId('');
      setActionSuccess('Mentor lead assigned to squad.');
      refetch();
    } catch (err: any) {
      setActionError(err?.response?.data?.message || err?.message || 'Failed to assign mentor.');
    } finally {
      setIsSubmittingAction(false);
    }
  };

  const handleRemoveMentor = async (mentorId: string) => {
    if (!confirm('Are you sure you want to unassign this mentor from the squad?')) return;
    try {
      setIsSubmittingAction(true);
      await teamService.removeMentor(team.id, mentorId);
      setActionSuccess('Mentor unassigned from squad.');
      refetch();
    } catch (err: any) {
      alert(err?.response?.data?.message || err?.message || 'Failed to remove mentor.');
    } finally {
      setIsSubmittingAction(false);
    }
  };

  // Team Leader assignment & revocation handlers
  const handleAssignLeader = async (userId: string) => {
    try {
      setIsSubmittingAction(true);
      await teamService.assignTeamLeader(team.id, userId);
      setActionSuccess('Designated developer as Team Leader.');
      refetch();
    } catch (err: any) {
      alert(err?.response?.data?.message || err?.message || 'Failed to designate team leader.');
    } finally {
      setIsSubmittingAction(false);
    }
  };

  const handleRevokeLeader = async (userId: string) => {
    try {
      setIsSubmittingAction(true);
      await teamService.revokeTeamLeader(team.id, userId, 'Revoked by admin/mentor');
      setActionSuccess('Revoked Team Leader designation.');
      refetch();
    } catch (err: any) {
      alert(err?.response?.data?.message || err?.message || 'Failed to revoke team leader.');
    } finally {
      setIsSubmittingAction(false);
    }
  };

  // Available users to add (filtering out existing members)
  const existingMemberIds = new Set(members.map((m) => m.userId));
  const availableDevelopers = allUsers.filter(
    (u) => u.role === Roles.DEVELOPER && !existingMemberIds.has(u.id)
  );

  const existingMentorIds = new Set(mentors.map((m) => m.mentorId));
  const availableMentors = allUsers.filter(
    (u) => (u.role === Roles.MENTOR || u.role === Roles.ADMIN) && !existingMentorIds.has(u.id)
  );

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12 font-sans">
      {/* 1. Breadcrumbs */}
      <div>
        <Link
          to="/teams"
          className="inline-flex items-center text-xs font-semibold text-slate-500 hover:text-[#234d39] transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5 mr-1" />
          Back to Teams Directory
        </Link>
      </div>

      {/* Notifications */}
      {actionSuccess && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{actionSuccess}</span>
          </div>
          <button onClick={() => setActionSuccess('')} className="text-emerald-600 hover:text-emerald-900 font-bold">
            ×
          </button>
        </div>
      )}

      {/* 2. Hero Banner Card */}
      <div className="rounded-2xl border border-[#dbe3dc] bg-white p-6 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-5">
          <div className="flex items-start gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[#234d39] to-[#163326] text-white font-black text-xl shadow-xs shrink-0">
              {team.name.charAt(0).toUpperCase()}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-xl sm:text-2xl font-black text-slate-900">{team.name}</h1>
                <span className="font-mono text-xs font-bold text-slate-700 bg-slate-100 border border-slate-200/80 px-2 py-0.5 rounded">
                  {team.code || 'NO-CODE'}
                </span>
                <TeamStatusBadge status={team.status} />
              </div>
              <p className="text-xs text-slate-500 mt-1.5 max-w-2xl leading-relaxed">
                {team.description || 'No charter or scope description registered for this team.'}
              </p>
            </div>
          </div>

          {/* Quick Actions & Stats Block */}
          <div className="flex items-center gap-5 text-xs text-slate-500 border-t sm:border-t-0 sm:border-l border-slate-100 pt-3 sm:pt-0 sm:pl-6 shrink-0">
            {isAdmin && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsEditOpen(true)}
                className="text-xs font-bold border-slate-200"
              >
                <Edit className="w-3.5 h-3.5 mr-1" />
                Edit Squad
              </Button>
            )}

            <div>
              <span className="block font-black text-slate-900 text-lg">{members.length}</span>
              <span className="text-[11px] font-medium text-slate-500">Active Developers</span>
            </div>
            <div>
              <span className="block font-black text-slate-900 text-lg">{mentors.length}</span>
              <span className="text-[11px] font-medium text-slate-500">Assigned Mentors</span>
            </div>
          </div>
        </div>
      </div>

      {/* 3. Tab Navigation */}
      <div className="flex items-center gap-1 border-b border-[#dbe3dc]/80">
        <button
          onClick={() => setActiveTab('overview')}
          className={`px-4 py-2.5 text-xs font-bold border-b-2 transition-colors ${
            activeTab === 'overview'
              ? 'border-[#234d39] text-[#234d39]'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          Overview & Boundary
        </button>
        <button
          onClick={() => setActiveTab('members')}
          className={`px-4 py-2.5 text-xs font-bold border-b-2 transition-colors ${
            activeTab === 'members'
              ? 'border-[#234d39] text-[#234d39]'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          Developers ({members.length})
        </button>
        <button
          onClick={() => setActiveTab('mentors')}
          className={`px-4 py-2.5 text-xs font-bold border-b-2 transition-colors ${
            activeTab === 'mentors'
              ? 'border-[#234d39] text-[#234d39]'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          Mentors ({mentors.length})
        </button>
        <button
          onClick={() => setActiveTab('history')}
          className={`px-4 py-2.5 text-xs font-bold border-b-2 transition-colors ${
            activeTab === 'history'
              ? 'border-[#234d39] text-[#234d39]'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          Membership History
        </button>
      </div>

      {/* 4. Tab Content */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card className="border-[#dbe3dc] shadow-xs">
            <CardHeader>
              <CardTitle className="text-sm font-bold text-slate-900">Squad Specifications</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-500">Established Date</span>
                <span className="font-semibold text-slate-900">
                  {new Date(team.createdAt).toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-500">Last Modified</span>
                <span className="font-semibold text-slate-900">
                  {new Date(team.updatedAt).toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between py-1.5">
                <span className="text-slate-500">Governance Status</span>
                <TeamStatusBadge status={team.status} />
              </div>
            </CardContent>
          </Card>

          <Card className="border-[#dbe3dc] shadow-xs">
            <CardHeader>
              <CardTitle className="text-sm font-bold text-slate-900">Project Governance Boundary</CardTitle>
              <CardDescription className="text-xs">Associated team initiatives</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-xs text-slate-600 leading-relaxed">
                Developers allocated to this squad inherit permissions to access and complete deliverables for projects mapped to this squad boundary.
              </p>
              <div className="pt-2">
                <Link to={`/tasks`}>
                  <Button variant="secondary" size="sm" className="text-xs">
                    <FolderKanban className="w-3.5 h-3.5 mr-1.5 text-[#234d39]" />
                    View Team Tasks & Projects
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {activeTab === 'members' && (
        <Card className="border-[#dbe3dc] shadow-xs p-5">
          <TeamMemberList
            members={members}
            canManage={canManage}
            onAddMember={() => setIsAddMemberOpen(true)}
            onRemoveMember={handleRemoveMember}
            onAssignLeader={handleAssignLeader}
            onRevokeLeader={handleRevokeLeader}
            isRemoving={isSubmittingAction}
          />
        </Card>
      )}

      {activeTab === 'mentors' && (
        <Card className="border-[#dbe3dc] shadow-xs p-5">
          <TeamMentorList
            mentors={mentors}
            canManage={isAdmin}
            onAssignMentor={() => setIsAssignMentorOpen(true)}
            onRemoveMentor={handleRemoveMentor}
            isRemoving={isSubmittingAction}
          />
        </Card>
      )}

      {activeTab === 'history' && (
        <Card className="border-[#dbe3dc] shadow-xs p-6">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-900 mb-3">
            <History className="w-4 h-4 text-[#234d39]" />
            Immutable Audit Trail & Roster Timeline
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">
            All additions, allocations, and transitions of developers and mentors are recorded immutably in the PostgreSQL audit log. Historical records remain fully preserved when developers transition between teams or when squads are archived.
          </p>
        </Card>
      )}

      {/* Edit Team Modal */}
      <EditTeamModal
        team={team}
        isOpen={isEditOpen}
        onClose={() => setIsEditOpen(false)}
        onSave={handleEditTeam}
        isSaving={isUpdatingTeam}
      />

      {/* Add Developer Modal */}
      <Dialog
        isOpen={isAddMemberOpen}
        onClose={() => setIsAddMemberOpen(false)}
        title="Add Developer to Squad"
        description="Select an active developer to induct into this team's roster."
      >
        <form onSubmit={handleAddMember} className="space-y-4">
          {actionError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 font-medium">
              {actionError}
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Select Developer
            </label>
            <select
              value={selectedUserId}
              onChange={(e) => setSelectedUserId(e.target.value)}
              required
              className="w-full h-10 px-3 rounded-lg border border-slate-200 text-xs text-slate-700 font-medium focus:outline-none focus:ring-1 focus:ring-[#234d39]"
            >
              <option value="">-- Choose a developer --</option>
              {availableDevelopers.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.displayName || u.fullName || u.email} ({u.email})
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setIsAddMemberOpen(false)}
              disabled={isSubmittingAction}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              isLoading={isSubmittingAction}
              disabled={!selectedUserId}
            >
              Confirm Allocation
            </Button>
          </div>
        </form>
      </Dialog>

      {/* Assign Mentor Modal */}
      <Dialog
        isOpen={isAssignMentorOpen}
        onClose={() => setIsAssignMentorOpen(false)}
        title="Assign Mentor Lead"
        description="Select a qualified mentor or administrator to lead this squad."
      >
        <form onSubmit={handleAssignMentor} className="space-y-4">
          {actionError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 font-medium">
              {actionError}
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Select Mentor
            </label>
            <select
              value={selectedUserId}
              onChange={(e) => setSelectedUserId(e.target.value)}
              required
              className="w-full h-10 px-3 rounded-lg border border-slate-200 text-xs text-slate-700 font-medium focus:outline-none focus:ring-1 focus:ring-[#234d39]"
            >
              <option value="">-- Choose a mentor --</option>
              {availableMentors.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.displayName || u.fullName || u.email} ({u.role})
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setIsAssignMentorOpen(false)}
              disabled={isSubmittingAction}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              isLoading={isSubmittingAction}
              disabled={!selectedUserId}
            >
              Assign Mentor
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}

export default TeamDetailPage;
