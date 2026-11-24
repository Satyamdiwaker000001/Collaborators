import React from 'react';
import { X, Calendar, User, Megaphone, CheckCircle2, Radio } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import type { NoticeItem } from '../types';

interface NoticeDetailModalProps {
  notice: NoticeItem | null;
  isOpen: boolean;
  onClose: () => void;
  onPublish?: (id: string) => void;
  onArchive?: (id: string) => void;
  onEdit?: (notice: NoticeItem) => void;
  isAdmin?: boolean;
}

export const NoticeDetailModal: React.FC<NoticeDetailModalProps> = ({
  notice,
  isOpen,
  onClose,
  onPublish,
  onArchive,
  onEdit,
  isAdmin = false,
}) => {
  if (!isOpen || !notice) return null;

  const target = notice.notice_targets?.[0];
  const isDraft = !notice.published_at && !notice.archived_at;
  const isArchived = Boolean(notice.archived_at);
  const isPublished = Boolean(notice.published_at) && !notice.archived_at;

  const createdDate = new Date(notice.created_at).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  const publishedDate = notice.published_at
    ? new Date(notice.published_at).toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
    : null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
      <div className="relative w-full max-w-3xl rounded-2xl border border-sky-100 bg-white p-6 shadow-2xl transition-all max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-start justify-between pb-4 border-b border-slate-100 gap-4">
          <div className="flex items-start gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-sky-100 text-[#0077b6] mt-0.5">
              <Megaphone className="h-5 w-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-sky-50 text-[#0077b6] border border-sky-200">
                  {notice.category || 'GENERAL'}
                </span>

                {isDraft && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
                    Draft Notice
                  </span>
                )}
                {isPublished && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" /> Published
                  </span>
                )}
                {isArchived && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200">
                    Archived
                  </span>
                )}
              </div>
              <h2 className="text-xl font-black text-slate-900 mt-1">{notice.title}</h2>
            </div>
          </div>

          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Audience & Metadata Banner */}
        <div className="my-4 grid grid-cols-1 sm:grid-cols-3 gap-3 rounded-xl bg-slate-50 border border-slate-200/70 p-3 text-xs">
          <div className="flex items-center gap-2 text-slate-600">
            <User className="w-4 h-4 text-slate-400" />
            <div>
              <span className="text-slate-400 text-[10px] block font-bold uppercase">Published By</span>
              <span className="font-semibold text-slate-800">
                {notice.users?.full_name || 'System Administrator'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 text-slate-600">
            <Calendar className="w-4 h-4 text-slate-400" />
            <div>
              <span className="text-slate-400 text-[10px] block font-bold uppercase">Date</span>
              <span className="font-semibold text-slate-800">{publishedDate || createdDate}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 text-slate-600">
            <Radio className="w-4 h-4 text-[#0077b6]" />
            <div>
              <span className="text-slate-400 text-[10px] block font-bold uppercase">Target Audience</span>
              <span className="font-semibold text-[#0077b6]">
                {target?.target_type === 'ALL'
                  ? 'All Organization Members'
                  : target?.target_type === 'ROLE'
                  ? `${target.role} Cohort`
                  : target?.teams?.name
                  ? `Squad: ${target.teams.name}`
                  : 'Designated Members'}
              </span>
            </div>
          </div>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto py-2 pr-1 space-y-4 text-slate-700 text-sm leading-relaxed whitespace-pre-wrap">
          {notice.body}
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between pt-4 border-t border-slate-100 mt-2">
          <div className="text-[11px] text-slate-400 font-medium">
            Bulletin ID: <code className="text-slate-500">{notice.id.substring(0, 8)}</code>
          </div>

          <div className="flex items-center gap-2">
            {isAdmin && isDraft && (
              <>
                {onEdit && (
                  <Button variant="outline" size="sm" onClick={() => onEdit(notice)}>
                    Edit Draft
                  </Button>
                )}
                {onPublish && (
                  <Button
                    size="sm"
                    onClick={() => onPublish(notice.id)}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold"
                  >
                    Publish Notice
                  </Button>
                )}
              </>
            )}

            {isAdmin && isPublished && onArchive && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => onArchive(notice.id)}
                className="text-amber-700 border-amber-200 hover:bg-amber-50"
              >
                Archive Notice
              </Button>
            )}

            <Button variant="secondary" size="sm" onClick={onClose}>
              Close
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};
