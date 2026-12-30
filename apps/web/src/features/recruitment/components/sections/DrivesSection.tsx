import React, { useState, useMemo } from 'react';
import {
  Briefcase,
  Plus,
  Search,
  Filter,
  Users,
  Calendar,
  CheckCircle2,
  Clock,
  Archive,
  ArrowRight,
  AlertCircle,
  X,
} from 'lucide-react';
import type { RecruitmentDrive } from '../../types';
import {
  useCreateRecruitmentDrive,
  useUpdateDriveStatus,
} from '../../hooks/useRecruitment';
import { Skeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';

interface DrivesSectionProps {
  drives: RecruitmentDrive[];
  isLoading: boolean;
  onSelectDrive: (driveId: string) => void;
  onNavigateToApplications: (driveId: string) => void;
  isAdmin: boolean;
}

export const DrivesSection: React.FC<DrivesSectionProps> = ({
  drives,
  isLoading,
  onSelectDrive,
  onNavigateToApplications,
  isAdmin,
}) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');

  // Create / Edit Drive Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingDrive, setEditingDrive] = useState<RecruitmentDrive | null>(null);
  const [driveName, setDriveName] = useState('');
  const [driveDescription, setDriveDescription] = useState('');
  const [driveOpensAt, setDriveOpensAt] = useState('');
  const [driveClosesAt, setDriveClosesAt] = useState('');
  const [driveStatusToSet, setDriveStatusToSet] = useState<'OPEN' | 'DRAFT'>('OPEN');
  const [formError, setFormError] = useState('');

  // Status Change Confirmation Dialog
  const [statusConfirmTarget, setStatusConfirmTarget] = useState<{
    drive: RecruitmentDrive;
    newStatus: 'OPEN' | 'CLOSED' | 'ARCHIVED' | 'DRAFT';
  } | null>(null);

  // Mutations
  const { mutate: createDrive, isPending: isCreating } = useCreateRecruitmentDrive();
  const { mutate: updateDriveStatus, isPending: isUpdatingStatus } = useUpdateDriveStatus();

  // Filter & Search Logic
  const filteredDrives = useMemo(() => {
    return drives.filter((d) => {
      const matchesSearch =
        search.trim() === '' ||
        d.name.toLowerCase().includes(search.toLowerCase()) ||
        (d.description && d.description.toLowerCase().includes(search.toLowerCase()));

      const matchesStatus = statusFilter === 'ALL' || d.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [drives, search, statusFilter]);

  const handleOpenCreateModal = () => {
    setEditingDrive(null);
    setDriveName('');
    setDriveDescription('');
    setDriveOpensAt(new Date().toISOString().slice(0, 16));
    setDriveClosesAt('');
    setDriveStatusToSet('OPEN');
    setFormError('');
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (drive: RecruitmentDrive) => {
    setEditingDrive(drive);
    setDriveName(drive.name);
    setDriveDescription(drive.description || '');
    setDriveOpensAt(drive.opens_at ? new Date(drive.opens_at).toISOString().slice(0, 16) : '');
    setDriveClosesAt(drive.closes_at ? new Date(drive.closes_at).toISOString().slice(0, 16) : '');
    setDriveStatusToSet(drive.status === 'DRAFT' ? 'DRAFT' : 'OPEN');
    setFormError('');
    setIsModalOpen(true);
  };

  const handleSaveDrive = (e: React.FormEvent) => {
    e.preventDefault();
    if (!driveName.trim()) {
      setFormError('Please provide a drive title / position name.');
      return;
    }

    if (editingDrive) {
      // Update status if changed
      if (editingDrive.status !== driveStatusToSet) {
        updateDriveStatus({ driveId: editingDrive.id, status: driveStatusToSet });
      }
      setIsModalOpen(false);
    } else {
      createDrive(
        {
          name: driveName.trim(),
          description: driveDescription.trim() || undefined,
          status: driveStatusToSet,
          opensAt: driveOpensAt ? new Date(driveOpensAt).toISOString() : undefined,
          closesAt: driveClosesAt ? new Date(driveClosesAt).toISOString() : undefined,
        },
        {
          onSuccess: (newDrive) => {
            setIsModalOpen(false);
            if (newDrive?.id) {
              onSelectDrive(newDrive.id);
            }
          },
          onError: (err: any) => {
            setFormError(err.message || 'Failed to create recruitment drive.');
          },
        }
      );
    }
  };

  const handleConfirmStatusChange = () => {
    if (!statusConfirmTarget) return;
    updateDriveStatus(
      {
        driveId: statusConfirmTarget.drive.id,
        status: statusConfirmTarget.newStatus,
      },
      {
        onSuccess: () => {
          setStatusConfirmTarget(null);
        },
      }
    );
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'OPEN':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#ecfccb] text-[#3f6212] border border-[#d9f99d] dark:bg-lime-400/15 dark:text-lime-300 dark:border-lime-400/20">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse" />
            OPEN
          </span>
        );
      case 'DRAFT':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#fef3c7] text-[#b45309] border border-[#fde68a] dark:bg-amber-400/15 dark:text-amber-300 dark:border-amber-400/20">
            <Clock className="w-3 h-3" />
            DRAFT
          </span>
        );
      case 'CLOSED':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-300">
            <CheckCircle2 className="w-3 h-3" />
            CLOSED
          </span>
        );
      case 'ARCHIVED':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-gray-100 text-gray-500 border border-gray-300">
            <Archive className="w-3 h-3" />
            ARCHIVED
          </span>
        );
      default:
        return null;
    }
  };

  return (
    <div className="space-y-6">
      {/* Section Toolbar: Header, Search, Filters, and New Drive CTA */}
      <div className="rounded-3xl border border-black/[0.05] dark:border-white/10 bg-white dark:bg-[#161619] p-5 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-medium tracking-[-0.015em] text-[#111111] dark:text-stone-100 tracking-tight flex items-center gap-2">
              <Briefcase className="w-4.5 h-4.5 text-[#111111]" />
              Recruitment Drives Directory
            </h2>
            <p className="text-xs text-[#6b6b66] dark:text-zinc-400 mt-0.5">
              Create, configure, publish, and manage hiring drives across your engineering teams.
            </p>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            {/* View Mode Toggle */}
            <div className="flex items-center rounded-xl bg-slate-100 p-1 border border-slate-200">
              <button
                type="button"
                onClick={() => setViewMode('cards')}
                className={`px-2.5 py-1 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
                  viewMode === 'cards' ? 'bg-white text-[#111111] shadow-xs' : 'text-[#6b6b66] dark:text-zinc-400 hover:text-slate-800'
                }`}
              >
                Cards
              </button>
              <button
                type="button"
                onClick={() => setViewMode('table')}
                className={`px-2.5 py-1 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
                  viewMode === 'table' ? 'bg-white text-[#111111] shadow-xs' : 'text-[#6b6b66] dark:text-zinc-400 hover:text-slate-800'
                }`}
              >
                Table
              </button>
            </div>

            {isAdmin && (
              <button
                onClick={handleOpenCreateModal}
                type="button"
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-[#111111] hover:bg-[#27272a] rounded-xl shadow-xs transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Create New Drive</span>
              </button>
            )}
          </div>
        </div>

        {/* Filter Bar */}
        <div className="mt-4 pt-4 border-t border-black/[0.06] dark:border-white/10 flex flex-col sm:flex-row items-center gap-3">
          <div className="relative flex-1 w-full">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search drives by name or role description..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2 text-xs rounded-xl border border-slate-200 bg-white focus:outline-hidden focus:border-[#111111] focus:ring-1 focus:ring-[#111111] transition-all"
            />
            {search && (
              <button
                onClick={() => setSearch('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#6b6b66] dark:text-zinc-300"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <Filter className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="text-xs font-bold text-slate-700 bg-white border border-slate-200 rounded-xl px-3 py-2 focus:outline-hidden focus:border-[#111111]"
            >
              <option value="ALL">All Statuses ({drives.length})</option>
              <option value="OPEN">Open (Live Intake)</option>
              <option value="DRAFT">Draft</option>
              <option value="CLOSED">Closed</option>
              <option value="ARCHIVED">Archived</option>
            </select>
          </div>
        </div>
      </div>

      {/* Main Content Area: Loading / Empty / Drives Cards or Table */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="bg-white dark:bg-[#161619] border border-black/[0.05] dark:border-white/10 p-5 rounded-2xl border border-slate-200 space-y-3">
              <Skeleton className="h-6 w-3/4 rounded-lg" />
              <Skeleton className="h-4 w-full rounded-md" />
              <div className="flex gap-2 pt-2">
                <Skeleton className="h-4 w-20 rounded-md" />
                <Skeleton className="h-4 w-24 rounded-md" />
              </div>
            </div>
          ))}
        </div>
      ) : filteredDrives.length === 0 ? (
        <EmptyState
          title={search ? 'No matching drives found' : 'No recruitment drives created yet'}
          description={
            search
              ? 'Try modifying your search query or status filter.'
              : 'Create your first hiring drive to start accepting candidate applications.'
          }
          icon={<Briefcase className="w-6 h-6 text-[#111111]" />}
          actionLabel={isAdmin ? 'Create First Drive' : undefined}
          onAction={isAdmin ? handleOpenCreateModal : undefined}
        />
      ) : viewMode === 'cards' ? (
        /* Cards View */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredDrives.map((drive) => {
            const appCount = (drive as any)._count?.applications ?? 0;
            return (
              <div
                key={drive.id}
                className="rounded-3xl border border-black/[0.05] dark:border-white/10 bg-white dark:bg-[#161619] p-5 shadow-xs flex flex-col justify-between hover:border-black/[0.1] dark:border-white/15 hover:shadow-md transition-all group"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-sm font-medium tracking-[-0.015em] text-[#111111] dark:text-stone-100 group-hover:text-[#111111] transition-colors line-clamp-1">
                      {drive.name}
                    </h3>
                    <div className="flex items-center gap-2 shrink-0">
                      {isAdmin && (drive.status === 'OPEN' || drive.status === 'CLOSED' || drive.status === 'DRAFT') && (
                        <button
                          type="button"
                          role="switch"
                          aria-checked={drive.status === 'OPEN'}
                          aria-label={`Toggle ${drive.name} live status`}
                          disabled={isUpdatingStatus}
                          onClick={() =>
                            updateDriveStatus({
                              driveId: drive.id,
                              status: drive.status === 'OPEN' ? 'CLOSED' : 'OPEN',
                            })
                          }
                          title={
                            drive.status === 'OPEN'
                              ? 'Live — click to set Inactive'
                              : 'Inactive — click to set Live'
                          }
                          className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors cursor-pointer disabled:opacity-50 ${
                            drive.status === 'OPEN' ? 'bg-emerald-600' : 'bg-slate-300'
                          }`}
                        >
                          <span
                            className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow transition-transform ${
                              drive.status === 'OPEN' ? 'translate-x-4.5' : 'translate-x-1'
                            }`}
                          />
                        </button>
                      )}
                      {getStatusBadge(drive.status)}
                    </div>
                  </div>
                  <p className="text-xs text-[#6b6b66] dark:text-zinc-400 mt-2 line-clamp-2 min-h-[32px]">
                    {drive.description || 'General engineering talent acquisition drive.'}
                  </p>

                  <div className="mt-4 pt-3 border-t border-slate-100 grid grid-cols-2 gap-2 text-[11px] text-[#6b6b66] dark:text-zinc-400">
                    <div className="flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5 text-[#111111]" />
                      <span className="font-bold text-slate-800">{appCount}</span> Applications
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-slate-400" />
                      <span>{new Date(drive.created_at).toLocaleDateString()}</span>
                    </div>
                  </div>
                </div>

                <div className="mt-5 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1">
                    {/* Status Action Buttons */}
                    {drive.status === 'DRAFT' && (
                      <button
                        type="button"
                        onClick={() => setStatusConfirmTarget({ drive, newStatus: 'OPEN' })}
                        className="px-2.5 py-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg transition-colors cursor-pointer"
                      >
                        Publish/Open
                      </button>
                    )}
                    {drive.status === 'OPEN' && (
                      <button
                        type="button"
                        onClick={() => setStatusConfirmTarget({ drive, newStatus: 'CLOSED' })}
                        className="px-2.5 py-1 text-[11px] font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-lg transition-colors cursor-pointer"
                      >
                        Close Drive
                      </button>
                    )}
                    {isAdmin && drive.status !== 'CLOSED' && drive.status !== 'ARCHIVED' && (
                      <button
                        type="button"
                        onClick={() => handleOpenEditModal(drive)}
                        className="px-2 py-1 text-[11px] font-semibold text-[#6b6b66] dark:text-zinc-300 hover:text-[#111111] dark:text-stone-100 rounded-lg hover:bg-slate-100 transition-colors"
                      >
                        Edit
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => onNavigateToApplications(drive.id)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold text-white bg-[#111111] hover:bg-[#27272a] rounded-lg shadow-xs transition-all cursor-pointer"
                  >
                    <span>Candidates</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* Table View */
        <div className="rounded-3xl border border-black/[0.05] dark:border-white/10 bg-white dark:bg-[#161619] overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#e8e8e4]/40 border-b border-black/[0.06] dark:border-white/10 text-[#6b6b66] dark:text-zinc-300 font-bold uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="py-3 px-4">Drive Title</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Total Applied</th>
                  <th className="py-3 px-4">Timeline</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredDrives.map((drive) => {
                  const appCount = (drive as any)._count?.applications ?? 0;
                  return (
                    <tr key={drive.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-4">
                        <div className="font-medium tracking-[-0.015em] text-[#111111] dark:text-stone-100">{drive.name}</div>
                        <div className="text-[11px] text-[#6b6b66] dark:text-zinc-400 line-clamp-1 max-w-sm">
                          {drive.description || 'No description provided'}
                        </div>
                      </td>
                      <td className="py-3 px-4">{getStatusBadge(drive.status)}</td>
                      <td className="py-3 px-4 font-bold text-slate-800">{appCount}</td>
                      <td className="py-3 px-4 text-[11px] text-[#6b6b66] dark:text-zinc-400">
                        {drive.closes_at
                          ? `Deadline: ${new Date(drive.closes_at).toLocaleDateString()}`
                          : `Created: ${new Date(drive.created_at).toLocaleDateString()}`}
                      </td>
                      <td className="py-3 px-4 text-right space-x-1.5">
                        {drive.status === 'DRAFT' && (
                          <button
                            type="button"
                            onClick={() => setStatusConfirmTarget({ drive, newStatus: 'OPEN' })}
                            className="px-2 py-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 rounded-lg hover:bg-emerald-100"
                          >
                            Publish
                          </button>
                        )}
                        {drive.status === 'OPEN' && (
                          <button
                            type="button"
                            onClick={() => setStatusConfirmTarget({ drive, newStatus: 'CLOSED' })}
                            className="px-2 py-1 text-[11px] font-bold text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200"
                          >
                            Close
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onNavigateToApplications(drive.id)}
                          className="px-3 py-1 text-xs font-bold text-white bg-[#111111] hover:bg-[#27272a] rounded-lg shadow-xs"
                        >
                          View Pipeline
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Create / Edit Drive Modal Dialog */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl bg-white border border-black/[0.06] dark:border-white/10 shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4 bg-gradient-to-r from-[#e8e8e4]/30 to-transparent">
              <div className="flex items-center gap-2">
                <Briefcase className="w-5 h-5 text-[#111111]" />
                <h3 className="font-medium tracking-[-0.015em] text-[#111111] dark:text-stone-100 text-sm">
                  {editingDrive ? 'Edit Recruitment Drive' : 'Create Recruitment Drive'}
                </h3>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-[#6b6b66] dark:text-zinc-300 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveDrive} className="p-6 space-y-4">
              {formError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 flex items-center gap-2 text-xs font-bold text-red-700">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Drive Title / Position Role <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  placeholder="e.g. FullStack Software Engineer - Batch 2026"
                  value={driveName}
                  onChange={(e) => setDriveName(e.target.value)}
                  className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-200 focus:outline-hidden focus:border-[#111111] focus:ring-1 focus:ring-[#111111]"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Role Description & Expectations
                </label>
                <textarea
                  placeholder="Outline the responsibilities, tech stack, and eligibility criteria..."
                  value={driveDescription}
                  onChange={(e) => setDriveDescription(e.target.value)}
                  rows={3}
                  className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-200 focus:outline-hidden focus:border-[#111111] focus:ring-1 focus:ring-[#111111]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Opens At</label>
                  <input
                    type="datetime-local"
                    value={driveOpensAt}
                    onChange={(e) => setDriveOpensAt(e.target.value)}
                    className="w-full px-3 py-1.5 text-xs rounded-xl border border-slate-200 focus:outline-hidden focus:border-[#111111]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Closes At (Deadline)</label>
                  <input
                    type="datetime-local"
                    value={driveClosesAt}
                    onChange={(e) => setDriveClosesAt(e.target.value)}
                    className="w-full px-3 py-1.5 text-xs rounded-xl border border-slate-200 focus:outline-hidden focus:border-[#111111]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Initial Status</label>
                <select
                  value={driveStatusToSet}
                  onChange={(e) => setDriveStatusToSet(e.target.value as any)}
                  className="w-full px-3 py-2 text-xs font-bold text-slate-800 rounded-xl border border-slate-200 focus:outline-hidden focus:border-[#111111]"
                >
                  <option value="OPEN">OPEN (Publish immediately for public candidate intake)</option>
                  <option value="DRAFT">DRAFT (Keep internal, do not accept public applications)</option>
                </select>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-xs font-bold text-[#6b6b66] dark:text-zinc-300 hover:bg-slate-100 rounded-xl transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isCreating}
                  className="px-5 py-2 text-xs font-bold text-white bg-[#111111] hover:bg-[#27272a] rounded-xl shadow-xs transition-colors disabled:opacity-50"
                >
                  {isCreating ? 'Saving...' : editingDrive ? 'Update Drive' : 'Create Drive'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Status Change Confirmation Modal */}
      {statusConfirmTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-white border border-black/[0.06] dark:border-white/10 shadow-2xl p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600 border border-amber-200">
                <AlertCircle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-medium tracking-[-0.015em] text-sm text-[#111111] dark:text-stone-100">Confirm Drive Status Change</h3>
                <p className="text-xs text-[#6b6b66] dark:text-zinc-400 mt-0.5">
                  Are you sure you want to change status to{' '}
                  <span className="font-bold text-slate-800">{statusConfirmTarget.newStatus}</span>?
                </p>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs text-[#6b6b66] dark:text-zinc-300">
              <span className="font-bold text-slate-800">{statusConfirmTarget.drive.name}</span>
              {statusConfirmTarget.newStatus === 'CLOSED' && (
                <p className="mt-1 text-[#6b6b66] dark:text-zinc-400">
                  Closing this drive will immediately stop accepting new candidate applications.
                </p>
              )}
              {statusConfirmTarget.newStatus === 'OPEN' && (
                <p className="mt-1 text-[#6b6b66] dark:text-zinc-400">
                  Opening this drive will make it available on the public careers landing page.
                </p>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setStatusConfirmTarget(null)}
                className="px-3.5 py-1.5 text-xs font-bold text-[#6b6b66] dark:text-zinc-300 hover:bg-slate-100 rounded-xl"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmStatusChange}
                disabled={isUpdatingStatus}
                className="px-4 py-1.5 text-xs font-bold text-white bg-[#111111] hover:bg-[#27272a] rounded-xl shadow-xs"
              >
                {isUpdatingStatus ? 'Updating...' : 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
