import React, { useState } from 'react';
import { UserCheck, ShieldPlus, Trash2, Mail, Search, Crown, XCircle } from 'lucide-react';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import type { TeamMemberItem, TeamMentorItem } from '@/types';

// =====================================================================
// 1. TeamMemberList
// =====================================================================
interface TeamMemberListProps {
  members: TeamMemberItem[];
  canManage: boolean;
  onAddMember?: () => void;
  onRemoveMember?: (userId: string) => void;
  onAssignLeader?: (userId: string) => void;
  onRevokeLeader?: (userId: string) => void;
  isRemoving?: boolean;
}

export const TeamMemberList: React.FC<TeamMemberListProps> = ({
  members,
  canManage,
  onAddMember,
  onRemoveMember,
  onAssignLeader,
  onRevokeLeader,
  isRemoving = false,
}) => {
  const [search, setSearch] = useState('');

  const filteredMembers = members.filter((m) => {
    const q = search.toLowerCase();
    return (
      m.email.toLowerCase().includes(q) ||
      (m.displayName && m.displayName.toLowerCase().includes(q)) ||
      (m.firstName && m.firstName.toLowerCase().includes(q))
    );
  });

  return (
    <div className="space-y-4">
      {/* List Toolbar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="w-full sm:w-72">
          <Input
            placeholder="Filter developers..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            leftIcon={<Search className="w-3.5 h-3.5 text-slate-400" />}
            className="h-8 text-xs"
          />
        </div>

        {canManage && onAddMember && (
          <Button variant="primary" size="sm" onClick={onAddMember} className="h-8 text-xs shrink-0">
            <UserCheck className="w-3.5 h-3.5 mr-1.5" />
            Add Developer
          </Button>
        )}
      </div>

      {/* Member Cards */}
      {filteredMembers.length === 0 ? (
        <div className="p-8 text-center rounded-xl border border-dashed border-slate-200 bg-slate-50/50">
          <UserCheck className="w-8 h-8 text-slate-300 mx-auto mb-2" />
          <p className="text-xs font-semibold text-slate-700">No developers found</p>
          <p className="text-[11px] text-slate-400 mt-0.5">
            {search ? 'Try adjusting your search query.' : 'No developers are currently assigned to this team squad.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {filteredMembers.map((m) => {
            const joinedDate = new Date(m.joinedAt).toLocaleDateString();
            const isTeamLeader = Boolean((m as any).isTeamLeader);

            return (
              <div
                key={m.membershipId}
                className={`flex items-center justify-between p-3.5 rounded-xl border transition-all shadow-xs ${
                  isTeamLeader
                    ? 'border-amber-200 bg-amber-50/30'
                    : 'border-slate-200/80 bg-white hover:border-[#b7c9bd]'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="relative">
                    <Avatar name={m.displayName || m.email} size="sm" />
                    {isTeamLeader && (
                      <div className="absolute -top-1.5 -right-1.5 p-0.5 rounded-full bg-amber-400 text-amber-950 shadow-xs" title="Designated Team Leader">
                        <Crown className="w-3 h-3" />
                      </div>
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <p className="font-bold text-xs text-slate-900 truncate">
                        {m.displayName || `${m.firstName} ${m.lastName || ''}`}
                      </p>
                      {isTeamLeader && (
                        <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.2 rounded bg-amber-100 text-amber-900 border border-amber-200">
                          Team Leader
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 mt-0.5 text-[11px] text-slate-400">
                      <span className="flex items-center gap-1 truncate">
                        <Mail className="w-3 h-3 shrink-0" />
                        <span className="truncate">{m.email}</span>
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <div className="text-right hidden sm:block mr-1">
                    <span className="text-[10px] text-slate-400 block">Joined</span>
                    <span className="text-[11px] font-medium text-slate-700">{joinedDate}</span>
                  </div>

                  {/* Team Leader Actions */}
                  {canManage && (
                    <>
                      {isTeamLeader ? (
                        onRevokeLeader && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => onRevokeLeader(m.userId)}
                            className="h-8 px-2 text-[11px] font-semibold text-amber-800 hover:bg-amber-100/60"
                            title="Revoke Team Leader Role"
                          >
                            <XCircle className="w-3.5 h-3.5 mr-1" />
                            Revoke Leader
                          </Button>
                        )
                      ) : (
                        onAssignLeader && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => onAssignLeader(m.userId)}
                            className="h-8 px-2 text-[11px] font-semibold text-slate-600 hover:text-amber-800 hover:bg-amber-50"
                            title="Promote to Team Leader"
                          >
                            <Crown className="w-3.5 h-3.5 mr-1 text-amber-600" />
                            Make Leader
                          </Button>
                        )
                      )}
                    </>
                  )}

                  {canManage && onRemoveMember && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => onRemoveMember(m.userId)}
                      disabled={isRemoving}
                      className="h-8 w-8 p-0 text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                      title="Remove Developer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

// =====================================================================
// 2. TeamMentorList
// =====================================================================
interface TeamMentorListProps {
  mentors: TeamMentorItem[];
  canManage: boolean;
  onAssignMentor?: () => void;
  onRemoveMentor?: (mentorId: string) => void;
  isRemoving?: boolean;
}

export const TeamMentorList: React.FC<TeamMentorListProps> = ({
  mentors,
  canManage,
  onAssignMentor,
  onRemoveMentor,
  isRemoving = false,
}) => {
  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex items-center justify-between">
        <p className="text-xs text-slate-500 font-medium">
          Mentors supervise tasks, conduct code reviews, and monitor squad velocity.
        </p>

        {canManage && onAssignMentor && (
          <Button variant="primary" size="sm" onClick={onAssignMentor} className="h-8 text-xs shrink-0">
            <ShieldPlus className="w-3.5 h-3.5 mr-1.5" />
            Assign Mentor
          </Button>
        )}
      </div>

      {/* Mentor Cards */}
      {mentors.length === 0 ? (
        <div className="p-8 text-center rounded-xl border border-dashed border-slate-200 bg-slate-50/50">
          <ShieldPlus className="w-8 h-8 text-slate-300 mx-auto mb-2" />
          <p className="text-xs font-semibold text-slate-700">No mentors assigned</p>
          <p className="text-[11px] text-slate-400 mt-0.5">
            This squad currently has no assigned mentor leads.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {mentors.map((m) => {
            const assignedDate = new Date(m.assignedAt).toLocaleDateString();
            return (
              <div
                key={m.assignmentId}
                className="flex items-center justify-between p-3.5 rounded-xl border border-indigo-100 bg-indigo-50/20 hover:border-indigo-200 transition-all shadow-xs"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Avatar name={m.displayName || m.email} size="sm" />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <p className="font-bold text-xs text-slate-900 truncate">
                        {m.displayName || `${m.firstName} ${m.lastName || ''}`}
                      </p>
                      <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-indigo-100 text-indigo-700">
                        Lead
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400 truncate mt-0.5">{m.email}</p>
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <div className="text-right hidden sm:block">
                    <span className="text-[10px] text-slate-400 block">Assigned</span>
                    <span className="text-[11px] font-medium text-slate-700">{assignedDate}</span>
                  </div>

                  {canManage && onRemoveMentor && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => onRemoveMentor(m.mentorId)}
                      disabled={isRemoving}
                      className="h-8 w-8 p-0 text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                      title="Unassign Mentor"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
