import React from 'react';
import {
  Megaphone,
  Radio,
  Clock,
  CheckCircle2,
  ExternalLink,
  Archive,
  Send,
  Edit,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import type { NoticeItem } from '../types';

interface NoticeCardProps {
  notice: NoticeItem;
  onView: (notice: NoticeItem) => void;
  onPublish?: (id: string) => void;
  onArchive?: (id: string) => void;
  onEdit?: (notice: NoticeItem) => void;
  isAdmin?: boolean;
}

export const NoticeCard: React.FC<NoticeCardProps> = ({
  notice,
  onView,
  onPublish,
  onArchive,
  onEdit,
  isAdmin = false,
}) => {
  const isDraft = !notice.published_at && !notice.archived_at;
  const isArchived = Boolean(notice.archived_at);
  const isPublished = Boolean(notice.published_at) && !notice.archived_at;

  const target = notice.notice_targets?.[0];
  const targetLabel =
    target?.target_type === 'ALL'
      ? 'All Members'
      : target?.target_type === 'ROLE'
      ? `${target.role}s`
      : target?.teams?.name
      ? `Squad: ${target.teams.name}`
      : 'Targeted';

  const dateLabel = notice.published_at
    ? new Date(notice.published_at).toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
      })
    : new Date(notice.created_at).toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
      });

  return (
    <div className="group relative rounded-2xl border border-sky-100 bg-white p-5 shadow-xs transition-all hover:border-[#0077b6] hover:shadow-md">
      <div className="flex items-start justify-between gap-4">
        {/* Left Side */}
        <div className="flex items-start gap-3.5 min-w-0">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-[#0077b6] border border-sky-200 mt-0.5">
            <Megaphone className="w-5 h-5" />
          </div>

          <div className="min-w-0 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
                {notice.category || 'BULLETIN'}
              </span>

              <span className="flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#caf0f8]/50 text-[#0077b6] border border-[#90e0ef]">
                <Radio className="w-3 h-3" />
                {targetLabel}
              </span>

              {isDraft && (
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
                  Draft
                </span>
              )}
              {isPublished && (
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" /> Active
                </span>
              )}
              {isArchived && (
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200">
                  Archived
                </span>
              )}
            </div>

            <h3
              onClick={() => onView(notice)}
              className="text-base font-bold text-slate-900 group-hover:text-[#0077b6] cursor-pointer transition-colors line-clamp-1"
            >
              {notice.title}
            </h3>

            <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
              {notice.body}
            </p>

            <div className="flex items-center gap-4 pt-1 text-[11px] text-slate-400">
              <span className="flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" />
                {dateLabel}
              </span>
              <span>•</span>
              <span>By {notice.users?.full_name || 'System'}</span>
            </div>
          </div>
        </div>

        {/* Right Action Menu */}
        <div className="flex items-center gap-1.5 shrink-0">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onView(notice)}
            className="text-xs font-bold text-[#0077b6] hover:bg-sky-50 gap-1"
          >
            <span>Read</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </Button>

          {isAdmin && isDraft && (
            <>
              {onEdit && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => onEdit(notice)}
                  className="text-slate-600 hover:text-slate-900"
                >
                  <Edit className="w-3.5 h-3.5" />
                </Button>
              )}
              {onPublish && (
                <Button
                  size="sm"
                  onClick={() => onPublish(notice.id)}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold gap-1"
                >
                  <Send className="w-3 h-3" />
                  Publish
                </Button>
              )}
            </>
          )}

          {isAdmin && isPublished && onArchive && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onArchive(notice.id)}
              className="text-slate-400 hover:text-amber-600 hover:bg-amber-50"
              title="Archive Notice"
            >
              <Archive className="w-3.5 h-3.5" />
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};
