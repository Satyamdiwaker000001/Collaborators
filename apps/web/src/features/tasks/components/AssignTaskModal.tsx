import React, { useState } from 'react';
import { Dialog } from '@/components/ui/Dialog';
import { Button } from '@/components/ui/Button';
import { Avatar } from '@/components/ui/Avatar';
import type { TaskItem } from '@/types';

interface AssignTaskModalProps {
  task: TaskItem | null;
  isOpen: boolean;
  onClose: () => void;
  availableDevelopers: Array<{
    id: string;
    fullName?: string;
    displayName?: string;
    email: string;
  }>;
  onAssign: (taskId: string, developerUserId: string) => Promise<void>;
  isAssigning?: boolean;
}

export const AssignTaskModal: React.FC<AssignTaskModalProps> = ({
  task,
  isOpen,
  onClose,
  availableDevelopers,
  onAssign,
  isAssigning = false,
}) => {
  if (!task) return null;

  const [selectedDevId, setSelectedDevId] = useState(
    task.assigneeId || (task as any).developerId || ''
  );
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDevId) {
      setError('Please select a developer to assign to this task.');
      return;
    }
    setError('');

    try {
      await onAssign(task.id, selectedDevId);
      onClose();
    } catch (err: any) {
      setError(err?.response?.data?.message || err?.message || 'Failed to reassign task.');
    }
  };

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      title="Assign Contributor"
      description={`Delegate responsibility for deliverable "${task.title}".`}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 font-medium">
            {error}
          </div>
        )}

        <div className="space-y-2">
          <label className="text-xs font-bold text-slate-700 block">Select Developer</label>
          <div className="max-h-60 overflow-y-auto space-y-1.5 p-1 border border-slate-200 rounded-xl">
            {availableDevelopers.length === 0 ? (
              <p className="text-xs text-slate-400 p-3 text-center">No active developers available.</p>
            ) : (
              availableDevelopers.map((dev) => {
                const isSelected = selectedDevId === dev.id;
                return (
                  <button
                    key={dev.id}
                    type="button"
                    onClick={() => setSelectedDevId(dev.id)}
                    className={`w-full flex items-center justify-between p-2.5 rounded-lg border text-left transition-all ${
                      isSelected
                        ? 'border-[#234d39] bg-[#dbe3dc]/30 shadow-2xs'
                        : 'border-transparent hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Avatar name={dev.displayName || dev.fullName || dev.email} size="sm" />
                      <div className="min-w-0">
                        <span className="font-bold text-xs text-slate-900 block truncate">
                          {dev.displayName || dev.fullName || dev.email}
                        </span>
                        <span className="text-[10px] text-slate-400 block truncate">{dev.email}</span>
                      </div>
                    </div>
                    {isSelected && (
                      <span className="text-[10px] font-bold text-[#234d39] bg-[#dbe3dc] px-2 py-0.5 rounded-full">
                        Assigned
                      </span>
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
          <Button type="button" variant="ghost" onClick={onClose} disabled={isAssigning}>
            Cancel
          </Button>
          <Button
            type="submit"
            variant="primary"
            isLoading={isAssigning}
            disabled={!selectedDevId}
          >
            Confirm Assignment
          </Button>
        </div>
      </form>
    </Dialog>
  );
};
