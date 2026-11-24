import React, { useState } from 'react';
import { Dialog } from '@/components/ui/Dialog';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { Select } from '@/components/ui/Select';
import { Button } from '@/components/ui/Button';
import { TeamStatuses, type TeamItem, type TeamStatus } from '@/types';

interface EditTeamModalProps {
  team: TeamItem | null;
  isOpen: boolean;
  onClose: () => void;
  onSave: (teamId: string, updates: {
    name: string;
    description?: string;
    status: TeamStatus;
  }) => Promise<void>;
  isSaving?: boolean;
}

export const EditTeamModal: React.FC<EditTeamModalProps> = ({
  team,
  isOpen,
  onClose,
  onSave,
  isSaving = false,
}) => {
  if (!team) return null;

  const [name, setName] = useState(team.name);
  const [description, setDescription] = useState(team.description || '');
  const [status, setStatus] = useState<TeamStatus>(team.status || TeamStatuses.ACTIVE);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Team squad name is required.');
      return;
    }
    setError('');

    try {
      await onSave(team.id, {
        name: name.trim(),
        description: description.trim() || undefined,
        status,
      });
      onClose();
    } catch (err: any) {
      setError(err?.response?.data?.message || err?.message || 'Failed to update team squad.');
    }
  };

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      title="Edit Team Squad"
      description={`Update specifications, charter, or lifecycle governance for squad ${team.code || team.name}.`}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 font-medium">
            {error}
          </div>
        )}

        <Input
          label="Team Squad Name"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. Core Engine Squad"
        />

        <Textarea
          label="Charter & Scope"
          rows={3}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Objectives, deliverables scope, and domain charter..."
        />

        <Select
          label="Lifecycle Governance Status"
          value={status}
          onChange={(e) => setStatus(e.target.value as TeamStatus)}
          options={[
            { label: 'Active (Operational)', value: TeamStatuses.ACTIVE },
            { label: 'Inactive (Dormant)', value: TeamStatuses.INACTIVE },
            { label: 'Archived (Locked)', value: TeamStatuses.ARCHIVED },
          ]}
        />

        <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
          <Button type="button" variant="ghost" onClick={onClose} disabled={isSaving}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" isLoading={isSaving}>
            Save Changes
          </Button>
        </div>
      </form>
    </Dialog>
  );
};
