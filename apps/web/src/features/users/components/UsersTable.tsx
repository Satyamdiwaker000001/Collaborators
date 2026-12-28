import { useState } from 'react';
import { Table, TableHead, TableRow, TableHeader, TableBody, TableCell } from '@/components/ui/Table';
import { Badge } from '@/components/ui/Badge';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { Roles, type Role } from '@/types';
import { AccountStatuses, type AccountStatus, type UserItem } from '@/types/user.types';
import { MoreHorizontal, Edit, Shield, ArrowUpDown, KeyRound } from 'lucide-react';

interface UsersTableProps {
  users: UserItem[];
  onSortChange: (column: 'createdAt' | 'updatedAt' | 'firstName' | 'lastName' | 'email') => void;
  onEditUser: (user: UserItem) => void;
  onManageStatus: (user: UserItem) => void;
  onResetPassword?: (user: UserItem) => void;
}

export function UsersTable({
  users,
  onSortChange,
  onEditUser,
  onManageStatus,
  onResetPassword,
}: UsersTableProps) {
  const [activeMenuId, setActiveMenuId] = useState<string | null>(null);

  const getRoleBadgeVariant = (role: Role) => {
    switch (role) {
      case Roles.ADMIN:
        return 'primary' as const;
      case Roles.MENTOR:
        return 'warning' as const;
      case Roles.DEVELOPER:
        return 'success' as const;

      default:
        return 'default' as const;
    }
  };

  const getStatusBadgeVariant = (status: AccountStatus) => {
    switch (status) {
      case AccountStatuses.ACTIVE:
        return 'success' as const;
      case AccountStatuses.INVITED:
        return 'warning' as const;
      case AccountStatuses.SUSPENDED:
        return 'outline' as const;
      case AccountStatuses.DEACTIVATED:
        return 'danger' as const;
      default:
        return 'default' as const;
    }
  };

  const formatDate = (dateString?: string | null) => {
    if (!dateString) return '—';
    try {
      return new Intl.DateTimeFormat('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }).format(new Date(dateString));
    } catch {
      return '—';
    }
  };

  return (
    <div className="relative">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>
              <button
                type="button"
                className="inline-flex items-center gap-1.5 hover:text-slate-900 transition-colors"
                onClick={() => onSortChange('email')}
              >
                User / Contact
                <ArrowUpDown className="h-3.5 w-3.5 text-slate-400" />
              </button>
            </TableHead>
            <TableHead>Role</TableHead>
            <TableHead>Account Status</TableHead>
            <TableHead>
              <button
                type="button"
                className="inline-flex items-center gap-1.5 hover:text-slate-900 transition-colors"
                onClick={() => onSortChange('createdAt')}
              >
                Joined Date
                <ArrowUpDown className="h-3.5 w-3.5 text-slate-400" />
              </button>
            </TableHead>
            <TableHead>Last Active</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>

        <TableBody>
          {users.map((user) => {
            const fullName = [user.firstName, user.lastName]
              .filter(Boolean)
              .join(' ');
            const displayName = user.displayName || fullName || user.email;

            return (
              <TableRow key={user.id} className="hover:bg-slate-50/75 transition-colors">
                {/* User info cell */}
                <TableCell>
                  <div className="flex items-center gap-3">
                    <Avatar
                      name={displayName}
                      src={user.profileImageRef}
                      size="sm"
                      className="border border-slate-200"
                    />
                    <div className="flex flex-col">
                      <span className="text-sm font-semibold text-slate-900 leading-tight">
                        {displayName}
                      </span>
                      <span className="text-xs text-slate-500 font-normal">
                        {user.email}
                      </span>
                    </div>
                  </div>
                </TableCell>

                {/* Role cell */}
                <TableCell>
                  <Badge variant={getRoleBadgeVariant(user.role)}>
                    {user.role}
                  </Badge>
                </TableCell>

                {/* Status cell */}
                <TableCell>
                  <Badge variant={getStatusBadgeVariant(user.accountStatus)}>
                    {user.accountStatus}
                  </Badge>
                </TableCell>

                {/* Created / Joined */}
                <TableCell>
                  <span className="text-xs text-slate-600">
                    {formatDate(user.createdAt)}
                  </span>
                </TableCell>

                {/* Last active */}
                <TableCell>
                  <span className="text-xs text-slate-500">
                    {formatDate(user.lastActiveAt)}
                  </span>
                </TableCell>

                {/* Action dropdown */}
                <TableCell className="text-right">
                  <div className="relative inline-block text-left">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-8 w-8 p-0"
                      onClick={() =>
                        setActiveMenuId(activeMenuId === user.id ? null : user.id)
                      }
                    >
                      <MoreHorizontal className="h-4 w-4 text-slate-600" />
                    </Button>

                    {activeMenuId === user.id && (
                      <>
                        <div
                          className="fixed inset-0 z-10"
                          onClick={() => setActiveMenuId(null)}
                        />
                        <div className="absolute right-0 z-20 mt-1 w-48 rounded-lg border border-slate-200/90 bg-white py-1 shadow-lg ring-1 ring-black/5 animate-in fade-in-50 zoom-in-95 text-left">
                          <button
                            type="button"
                            className="flex w-full items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors"
                            onClick={() => {
                              setActiveMenuId(null);
                              onEditUser(user);
                            }}
                          >
                            <Edit className="h-3.5 w-3.5 text-slate-400" />
                            Edit Profile & Role
                          </button>
                          <button
                            type="button"
                            className="flex w-full items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors"
                            onClick={() => {
                              setActiveMenuId(null);
                              onManageStatus(user);
                            }}
                          >
                            <Shield className="h-3.5 w-3.5 text-slate-400" />
                            Manage Status Lifecycle
                          </button>
                          {onResetPassword && (
                            <button
                              type="button"
                              className="flex w-full items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors"
                              onClick={() => {
                                setActiveMenuId(null);
                                onResetPassword(user);
                              }}
                            >
                              <KeyRound className="h-3.5 w-3.5 text-slate-400" />
                              Reset Password
                            </button>
                          )}
                        </div>
                      </>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
