import { useState, useEffect } from 'react';
import { useUpdateAccountStatus } from '../hooks/useUsers';
import { Dialog } from '@/components/ui/Dialog';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import { Button } from '@/components/ui/Button';
import { AccountStatuses, type AccountStatus, type UserItem } from '@/types/user.types';
import { AlertTriangle, ShieldAlert, CheckCircle } from 'lucide-react';

interface UserStatusModalProps {
  user: UserItem | null;
  isOpen: boolean;
  onClose: () => void;
}

export function UserStatusModal({ user, isOpen, onClose }: UserStatusModalProps) {
  const [selectedStatus, setSelectedStatus] = useState<AccountStatus>(AccountStatuses.ACTIVE);
  const [reason, setReason] = useState('');
  const { mutate: updateStatus, isPending, error } = useUpdateAccountStatus();

  useEffect(() => {
    if (user && isOpen) {
      setSelectedStatus(user.accountStatus);
      setReason('');
    }
  }, [user, isOpen]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    updateStatus(
      {
        userId: user.id,
        data: {
          status: selectedStatus,
          reason: reason.trim() || undefined,
        },
      },
      {
        onSuccess: () => {
          onClose();
        },
      }
    );
  };

  if (!user) return null;

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      title="Manage Account Lifecycle"
      description={`Update status permissions for ${user.email} (${user.role})`}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
            {error.message || 'Failed to update account status.'}
          </div>
        )}

        <Select
          label="Account Status"
          value={selectedStatus}
          onChange={(e) => setSelectedStatus(e.target.value as AccountStatus)}
          options={[
            { label: 'ACTIVE — Full operational access', value: AccountStatuses.ACTIVE },
            { label: 'SUSPENDED — Temporary access lock', value: AccountStatuses.SUSPENDED },
            { label: 'DEACTIVATED — Permanent decommission', value: AccountStatuses.DEACTIVATED },
          ]}
        />

        {selectedStatus === AccountStatuses.SUSPENDED && (
          <div className="flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50/60 p-3 text-xs text-amber-800">
            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600 mt-0.5" />
            <p>
              Suspending this account immediately denies session access, task claim capabilities,
              and project participation.
            </p>
          </div>
        )}

        {selectedStatus === AccountStatuses.DEACTIVATED && (
          <div className="flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50/60 p-3 text-xs text-rose-800">
            <ShieldAlert className="h-4 w-4 shrink-0 text-rose-600 mt-0.5" />
            <p>
              Deactivating completely revokes system access. Existing task submissions and audit
              history are immutably preserved.
            </p>
          </div>
        )}

        {selectedStatus === AccountStatuses.ACTIVE && (
          <div className="flex items-start gap-2.5 rounded-lg border border-emerald-200 bg-emerald-50/60 p-3 text-xs text-emerald-800">
            <CheckCircle className="h-4 w-4 shrink-0 text-emerald-600 mt-0.5" />
            <p>
              Setting account to Active permits full role-based login and feature operations.
            </p>
          </div>
        )}

        <Textarea
          label="Audit Reason"
          placeholder="Reason for status change (required for auditing suspensions)..."
          rows={3}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
        />

        <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
          <Button type="button" variant="ghost" onClick={onClose} disabled={isPending}>
            Cancel
          </Button>
          <Button
            type="submit"
            variant={selectedStatus === AccountStatuses.DEACTIVATED ? 'danger' : 'primary'}
            isLoading={isPending}
          >
            Confirm Status Update
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
