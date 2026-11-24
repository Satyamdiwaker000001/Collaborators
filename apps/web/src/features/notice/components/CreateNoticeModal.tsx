import React, { useState } from 'react';
import { X, Send, Megaphone, Target, Shield, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { useCreateNotice } from '../hooks/useNotices';
import { useTeams } from '@/features/teams/hooks/useTeams';
import type { TeamItem } from '@/types';

interface CreateNoticeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export const CreateNoticeModal: React.FC<CreateNoticeModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
}) => {
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [category, setCategory] = useState('ANNOUNCEMENT');
  const [targetType, setTargetType] = useState<'ALL' | 'ROLE' | 'TEAM'>('ALL');
  const [targetRole, setTargetRole] = useState<'ADMIN' | 'MENTOR' | 'DEVELOPER'>('DEVELOPER');
  const [targetTeamId, setTargetTeamId] = useState('');
  const [publishImmediately, setPublishImmediately] = useState(true);

  const { data: teamsData } = useTeams({ limit: 100 });
  const rawTeams = (teamsData as any)?.data;
  const teams: TeamItem[] = Array.isArray(rawTeams)
    ? rawTeams
    : Array.isArray(rawTeams?.data)
    ? rawTeams.data
    : [];

  const { mutate: createNotice, isPending } = useCreateNotice();

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !body.trim()) return;

    createNotice(
      {
        title: title.trim(),
        body: body.trim(),
        category,
        targetType,
        targetRole: targetType === 'ROLE' ? targetRole : undefined,
        targetTeamId: targetType === 'TEAM' ? targetTeamId || undefined : undefined,
        publishImmediately,
      },
      {
        onSuccess: () => {
          onClose();
          if (onSuccess) onSuccess();
        },
      }
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
      <div className="relative w-full max-w-2xl rounded-2xl border border-sky-100 bg-white p-6 shadow-2xl transition-all">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-100 text-[#0077b6]">
              <Megaphone className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-black text-slate-900">Publish New Notice</h2>
              <p className="text-xs text-slate-500 font-medium">
                Broadcast official platform, engineering, and guild bulletins
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label className="text-xs font-bold text-slate-700">Notice Headline / Title</label>
            <Input
              required
              placeholder="e.g., Q4 Engineering Milestone Sync & Release Schedule"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="mt-1"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-bold text-slate-700">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-[#0077b6] focus:outline-hidden"
              >
                <option value="ANNOUNCEMENT">Official Announcement</option>
                <option value="RELEASE">Product & Release Milestone</option>
                <option value="OPERATIONS">Operations & Guidelines</option>
                <option value="SECURITY">Security Advisory</option>
                <option value="SYSTEM">Platform Maintenance</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700">Target Audience</label>
              <select
                value={targetType}
                onChange={(e) => setTargetType(e.target.value as any)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-[#0077b6] focus:outline-hidden"
              >
                <option value="ALL">Entire Organization (All Members)</option>
                <option value="ROLE">Specific Role Cohort</option>
                <option value="TEAM">Designated Team Squad</option>
              </select>
            </div>
          </div>

          {targetType === 'ROLE' && (
            <div>
              <label className="text-xs font-bold text-slate-700">Select Role Cohort</label>
              <div className="mt-1.5 flex gap-2">
                {(['DEVELOPER', 'MENTOR', 'ADMIN'] as const).map((r) => (
                  <button
                    type="button"
                    key={r}
                    onClick={() => setTargetRole(r)}
                    className={`flex-1 py-1.5 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                      targetRole === r
                        ? 'border-[#0077b6] bg-sky-50 text-[#0077b6]'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <Shield className="w-3.5 h-3.5" />
                    {r}
                  </button>
                ))}
              </div>
            </div>
          )}

          {targetType === 'TEAM' && (
            <div>
              <label className="text-xs font-bold text-slate-700">Select Target Squad</label>
              <select
                value={targetTeamId}
                onChange={(e) => setTargetTeamId(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-[#0077b6] focus:outline-hidden"
              >
                <option value="">Select a squad...</option>
                {teams.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="text-xs font-bold text-slate-700">Notice Bulletin Body</label>
            <textarea
              required
              rows={5}
              placeholder="Provide comprehensive details, timelines, expectations, and actionable items..."
              value={body}
              onChange={(e) => setBody(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 p-3 text-xs font-medium text-slate-800 placeholder-slate-400 focus:border-[#0077b6] focus:outline-hidden"
            />
          </div>

          <div className="flex items-center gap-2 pt-2">
            <input
              type="checkbox"
              id="publishImmediately"
              checked={publishImmediately}
              onChange={(e) => setPublishImmediately(e.target.checked)}
              className="h-4 w-4 rounded-sm border-slate-300 text-[#0077b6] focus:ring-[#0077b6]"
            />
            <label htmlFor="publishImmediately" className="text-xs font-bold text-slate-700 cursor-pointer">
              Publish immediately to bulletin feeds (uncheck to save as draft)
            </label>
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
            <Button type="button" variant="outline" size="sm" onClick={onClose} disabled={isPending}>
              Cancel
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={isPending || !title.trim() || !body.trim()}
              className="bg-[#0077b6] hover:bg-[#023e8a] text-white font-bold gap-2"
            >
              {isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Saving...
                </>
              ) : publishImmediately ? (
                <>
                  <Send className="h-4 w-4" />
                  Broadcast Notice
                </>
              ) : (
                <>
                  <Target className="h-4 w-4" />
                  Save Draft
                </>
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};
