import { useState, useMemo } from 'react';
import { useUsers } from './hooks/useUsers';
import { InviteUserModal } from './components/InviteUserModal';
import { BulkUploadMembersModal } from './components/BulkUploadMembersModal';
import { EditUserModal } from './components/EditUserModal';
import { UserStatusModal } from './components/UserStatusModal';
import { ResetPasswordModal } from './components/ResetPasswordModal';
import { MemberDetailModal } from './components/MemberDetailModal';
import { MemberOverviewCards } from './components/MemberOverviewCards';
import { MemberHeader } from './components/MemberHeader';
import { useAuthStore } from '@/features/auth/authStore';
import { Roles, type Role } from '@/types';
import { AccountStatuses, type AccountStatus, type UserItem } from '@/types/user.types';
import { Edit, Shield, Eye, KeyRound, Trash2, CheckCircle2, Ban } from 'lucide-react';
import { apiClient } from '@/services/api/client';

// Adaptive Person Collection Components
import {
  AdaptivePersonCollection,
  type AdaptivePersonData,
  type FilterOption,
  type SortOption,
} from '@/components/person';

export function UsersPage() {
  const { user: currentUser } = useAuthStore();
  const isAdmin = currentUser?.role === Roles.ADMIN;

  // Query parameters state
  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<Role | ''>('');
  const [statusFilter, setStatusFilter] = useState<AccountStatus | ''>('');
  const [sortBy, setSortBy] = useState<'createdAt' | 'updatedAt' | 'firstName' | 'lastName' | 'email'>('createdAt');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  // Modal states
  const [isInviteOpen, setIsInviteOpen] = useState(false);
  const [isBulkUploadOpen, setIsBulkUploadOpen] = useState(false);
  const [inspectUser, setInspectUser] = useState<UserItem | null>(null);
  const [editingUser, setEditingUser] = useState<UserItem | null>(null);
  const [statusUser, setStatusUser] = useState<UserItem | null>(null);
  const [resetPasswordUser, setResetPasswordUser] = useState<UserItem | null>(null);

  // TanStack Query hook
  const { data, isLoading, isError, error, refetch } = useUsers({
    page,
    limit,
    search: search.trim() || undefined,
    role: roleFilter || undefined,
    status: statusFilter || undefined,
    sortBy,
    sortOrder,
  });

  const users: UserItem[] = (data?.data as UserItem[]) || [];
  const pagination = data?.meta;
  const totalPages = pagination?.totalPages || 1;

  const handleSortChange = (column: string) => {
    if (sortBy === column) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(column as any);
      setSortOrder('desc');
    }
    setPage(1);
  };

  const handleResetFilters = () => {
    setSearch('');
    setRoleFilter('');
    setStatusFilter('');
    setPage(1);
  };

  const isFiltered = Boolean(search || roleFilter || statusFilter);

  // Quick summary counts
  const stats = useMemo(() => {
    const total = pagination?.total ?? users.length;
    return {
      total,
      active: users.filter((u: UserItem) => u.accountStatus === AccountStatuses.ACTIVE).length,
      invited: users.filter((u: UserItem) => u.accountStatus === AccountStatuses.INVITED).length,
      suspended: users.filter((u: UserItem) => u.accountStatus === AccountStatuses.SUSPENDED).length,
    };
  }, [pagination?.total, users]);

  // Convert UserItem to AdaptivePersonData
  const adaptiveUserData: AdaptivePersonData[] = useMemo(() => {
    return users.map((user) => {
      const fullName = [user.firstName, user.lastName].filter(Boolean).join(' ');
      const displayName = user.displayName || fullName || user.email;

      const getRoleBadgeVariant = (role: Role) => {
        switch (role) {
          case 'ADMIN':
            return 'primary' as const;
          case 'MENTOR':
            return 'warning' as const;
          case 'DEVELOPER':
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

      return {
        id: user.id,
        variant: 'user',
        name: displayName,
        email: user.email,
        avatarUrl: user.profileImageRef,
        primaryBadge: {
          label: user.role,
          variant: getRoleBadgeVariant(user.role),
        },
        statusBadge: {
          label: user.accountStatus,
          variant: getStatusBadgeVariant(user.accountStatus),
        },
        metadata: [
          {
            label: 'Joined',
            value: (user.joiningDate || user.createdAt)
              ? new Date(user.joiningDate || user.createdAt).toLocaleDateString('en-US', {
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric',
                })
              : '—',
          },
          {
            label: 'Last Active',
            value: user.lastActiveAt
              ? new Date(user.lastActiveAt).toLocaleDateString('en-US', {
                  month: 'short',
                  day: 'numeric',
                })
              : '—',
          },
        ],
        actions: [
          {
            id: 'view',
            label: 'View Profile',
            icon: <Eye className="w-3.5 h-3.5" />,
            onClick: () => setInspectUser(user),
          },
          ...(isAdmin
            ? [
                {
                  id: 'edit',
                  label: 'Edit Profile & Role',
                  icon: <Edit className="w-3.5 h-3.5" />,
                  onClick: () => setEditingUser(user),
                },
                {
                  id: 'toggle-status',
                  label:
                    user.accountStatus === AccountStatuses.ACTIVE
                      ? 'Suspend (Make Inactive)'
                      : 'Activate (Make Active)',
                  icon:
                    user.accountStatus === AccountStatuses.ACTIVE ? (
                      <Ban className="w-3.5 h-3.5" />
                    ) : (
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    ),
                  onClick: async () => {
                    const nextStatus =
                      user.accountStatus === AccountStatuses.ACTIVE
                        ? AccountStatuses.SUSPENDED
                        : AccountStatuses.ACTIVE;
                    try {
                      await apiClient.patch(`/users/${user.id}/status`, { status: nextStatus });
                      await refetch();
                    } catch (err: any) {
                      alert(err?.error?.message || err?.message || 'Failed to update status');
                    }
                  },
                },
                {
                  id: 'reset-password',
                  label: 'Reset Password',
                  icon: <KeyRound className="w-3.5 h-3.5" />,
                  onClick: () => setResetPasswordUser(user),
                },
                ...(user.id !== currentUser?.id
                  ? [
                      {
                        id: 'delete-permanently',
                        label: 'Delete Permanently',
                        icon: <Trash2 className="w-3.5 h-3.5 text-rose-500" />,
                        danger: true,
                        onClick: async () => {
                          const ok = window.confirm(
                            `Permanently delete "${displayName}" (${user.email})?\n\nThis removes all profile, session, notification, and login data from the database. This cannot be undone.`,
                          );
                          if (!ok) return;
                          try {
                            await apiClient.delete(`/users/${user.id}`);
                            await refetch();
                          } catch (err: any) {
                            alert(err?.error?.message || err?.message || 'Failed to delete user');
                          }
                        },
                      },
                    ]
                  : []),
              ]
            : []),
        ],
      };
    });
  }, [users, isAdmin]);

  // Filter configuration
  const filters: FilterOption[] = [
    {
      id: 'role',
      label: 'Role',
      value: roleFilter,
      onChange: (val) => {
        setRoleFilter(val as any);
        setPage(1);
      },
      options: [
        { label: 'Admin', value: 'ADMIN' },
        { label: 'Mentor', value: 'MENTOR' },
        { label: 'Developer', value: 'DEVELOPER' },
      ],
    },
    {
      id: 'status',
      label: 'Status',
      value: statusFilter,
      onChange: (val) => {
        setStatusFilter(val as any);
        setPage(1);
      },
      options: [
        { label: 'Active', value: AccountStatuses.ACTIVE },
        { label: 'Invited', value: AccountStatuses.INVITED },
        { label: 'Suspended', value: AccountStatuses.SUSPENDED },
        { label: 'Deactivated', value: AccountStatuses.DEACTIVATED },
      ],
    },
  ];

  const sortOptions: SortOption[] = [
    { label: 'Joined Date', column: 'createdAt' },
    { label: 'Email', column: 'email' },
    { label: 'First Name', column: 'firstName' },
    { label: 'Last Name', column: 'lastName' },
    { label: 'Last Updated', column: 'updatedAt' },
  ];

  return (
    <div className="space-y-5 max-w-7xl mx-auto pb-12">
      {/* 1. Header with stats and Role-Guarded Invite CTA */}
      <MemberHeader
        totalCount={stats.total}
        canInvite={isAdmin}
        onInviteOpen={() => setIsInviteOpen(true)}
        onBulkUploadOpen={() => setIsBulkUploadOpen(true)}
      />

      {/* 2. Overview KPI Summary Cards */}
      <MemberOverviewCards
        total={stats.total}
        active={stats.active}
        invited={stats.invited}
        suspended={stats.suspended}
      />

      {/* 3. Adaptive Person Collection */}
      <AdaptivePersonCollection
        items={adaptiveUserData}
        isLoading={isLoading}
        isError={isError}
        errorMessage={error?.message}
        onRetry={() => refetch()}
        search={search}
        onSearchChange={(val) => {
          setSearch(val);
          setPage(1);
        }}
        searchPlaceholder="Search members by name, email..."
        filters={filters}
        onResetFilters={handleResetFilters}
        isFiltered={isFiltered}
        sortOptions={sortOptions}
        activeSortColumn={sortBy}
        activeSortOrder={sortOrder}
        onSortChange={handleSortChange}
        page={page}
        totalPages={totalPages}
        totalItems={pagination?.total || users.length}
        limit={limit}
        onPageChange={(p) => setPage(p)}
        emptyTitle="No members found"
        emptyDescription={
          isFiltered
            ? 'No members match your current search and filter criteria. Try adjusting your parameters.'
            : 'No members exist in the system yet. Get started by inviting your first team member.'
        }
        emptyActionLabel={isAdmin ? (isFiltered ? 'Clear filters' : 'Invite Member') : undefined}
        onEmptyAction={isAdmin ? (isFiltered ? handleResetFilters : () => setIsInviteOpen(true)) : undefined}
      />

      {/* Modals */}
      <MemberDetailModal
        user={inspectUser}
        isOpen={Boolean(inspectUser)}
        onClose={() => setInspectUser(null)}
        onEdit={(u) => setEditingUser(u)}
        onManageStatus={(u) => setStatusUser(u)}
        canManage={isAdmin}
      />

      <InviteUserModal
        isOpen={isInviteOpen}
        onClose={() => setIsInviteOpen(false)}
      />

      <BulkUploadMembersModal
        isOpen={isBulkUploadOpen}
        onClose={() => setIsBulkUploadOpen(false)}
      />

      <EditUserModal
        user={editingUser}
        isOpen={Boolean(editingUser)}
        onClose={() => setEditingUser(null)}
      />

      <UserStatusModal
        user={statusUser}
        isOpen={Boolean(statusUser)}
        onClose={() => setStatusUser(null)}
      />

      <ResetPasswordModal
        user={resetPasswordUser}
        isOpen={Boolean(resetPasswordUser)}
        onClose={() => setResetPasswordUser(null)}
      />
    </div>
  );
}

export default UsersPage;
