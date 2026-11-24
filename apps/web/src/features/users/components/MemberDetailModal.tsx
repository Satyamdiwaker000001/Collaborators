import React from 'react';
import { Dialog } from '@/components/ui/Dialog';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import type { UserItem } from '@/types/user.types';
import { Mail, Calendar, Clock, Edit, Shield } from 'lucide-react';

interface MemberDetailModalProps {
  user: UserItem | null;
  isOpen: boolean;
  onClose: () => void;
  onEdit?: (user: UserItem) => void;
  onManageStatus?: (user: UserItem) => void;
  canManage?: boolean;
}

export const MemberDetailModal: React.FC<MemberDetailModalProps> = ({
  user,
  isOpen,
  onClose,
  onEdit,
  onManageStatus,
  canManage = false,
}) => {
  if (!user) return null;

  const fullName = [user.firstName, user.lastName].filter(Boolean).join(' ') || user.displayName || user.email;
  const joinedDate = user.createdAt ? new Date(user.createdAt).toLocaleDateString() : '—';
  const lastActive = user.lastActiveAt ? new Date(user.lastActiveAt).toLocaleString() : '—';

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      title="Team Member Profile"
      description={`Personnel dossier and organization assignments for ${user.email}.`}
    >
      <div className="space-y-5">
        {/* Header Profile Info */}
        <div className="flex items-center gap-4 p-4 rounded-2xl bg-slate-50 border border-slate-200/80">
          <Avatar name={fullName} size="lg" />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="font-black text-base text-slate-900 truncate">{fullName}</h3>
              <Badge variant={user.role === 'ADMIN' ? 'primary' : user.role === 'MENTOR' ? 'warning' : 'success'}>
                {user.role}
              </Badge>
              <Badge variant={user.accountStatus === 'ACTIVE' ? 'success' : 'outline'}>
                {user.accountStatus}
              </Badge>
            </div>
            <p className="text-xs text-slate-500 flex items-center gap-1 mt-1 truncate">
              <Mail className="w-3.5 h-3.5 shrink-0" />
              <span>{user.email}</span>
            </p>
          </div>
        </div>

        {/* Bio if exists */}
        {user.bio && (
          <div className="p-3.5 rounded-xl border border-slate-100 bg-white text-xs text-slate-600">
            <span className="font-bold text-slate-800 block mb-1">Biography</span>
            <p className="leading-relaxed whitespace-pre-wrap">{user.bio}</p>
          </div>
        )}

        {/* Metadata Breakdown */}
        <div className="grid grid-cols-2 gap-3 text-xs">
          <div className="p-3 rounded-xl border border-slate-100 bg-white">
            <span className="text-[11px] text-slate-400 font-medium flex items-center gap-1">
              <Calendar className="w-3 h-3" /> Joined
            </span>
            <span className="font-bold text-slate-800 block mt-1">{joinedDate}</span>
          </div>

          <div className="p-3 rounded-xl border border-slate-100 bg-white">
            <span className="text-[11px] text-slate-400 font-medium flex items-center gap-1">
              <Clock className="w-3 h-3" /> Last Active
            </span>
            <span className="font-bold text-slate-800 block mt-1">{lastActive}</span>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center justify-between pt-3 border-t border-slate-100">
          <Button variant="ghost" size="sm" onClick={onClose}>
            Close
          </Button>

          {canManage && (
            <div className="flex items-center gap-2">
              {onEdit && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    onClose();
                    onEdit(user);
                  }}
                  className="text-xs font-bold"
                >
                  <Edit className="w-3.5 h-3.5 mr-1" />
                  Edit Profile
                </Button>
              )}
              {onManageStatus && (
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => {
                    onClose();
                    onManageStatus(user);
                  }}
                  className="text-xs font-bold"
                >
                  <Shield className="w-3.5 h-3.5 mr-1" />
                  Lifecycle
                </Button>
              )}
            </div>
          )}
        </div>
      </div>
    </Dialog>
  );
};
