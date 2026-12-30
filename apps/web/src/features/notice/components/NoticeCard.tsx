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
    <div className="group relative rounded-3xl border border-black/[0.05] bg-white p-6 transition-all duration-200 hover:border-black/[0.14] hover:shadow-[0_10px_28px_-14px_rgba(17,17,17,0.12)]">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div className="flex items-start gap-4 min-w-0">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#f2f2f0] text-[#111111] mt-0.5">
            <Megaphone className="w-4 h-4" />
          </div>

          <div className="min-w-0 space-y-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[10px] font-medium uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[#f2f2f0] text-[#3f3f3a]">
                {notice.category || 'BULLETIN'}
              </span>

              <span className="inline-flex items-center gap-1 text-[10px] font-medium px-2.5 py-0.5 rounded-full bg-[#ede9fe] text-[#6d28d9]">
                <Radio className="w-3 h-3" />
                {targetLabel}
              </span>

              {isDraft && (
                <span className="text-[10px] font-medium px-2.5 py-0.5 rounded-full bg-[#fef3c7] text-[#b45309]">
                  Draft
                </span>
              )}
              {isPublished && (
                <span className="inline-flex items-center gap-1 text-[10px] font-medium px-2.5 py-0.5 rounded-full bg-[#ecfccb] text-[#3f6212]">
                  <CheckCircle2 className="w-3 h-3" /> Active
                </span>
              )}
              {isArchived && (
                <span className="text-[10px] font-medium px-2.5 py-0.5 rounded-full bg-[#f2f2f0] text-[#6b6b66]">
                  Archived
                </span>
              )}
            </div>

            <h3
              onClick={() => onView(notice)}
              className="text-base font-medium tracking-[-0.015em] text-[#111111] group-hover:underline cursor-pointer line-clamp-1"
            >
              {notice.title}
            </h3>

            <p className="text-xs text-[#6b6b66] line-clamp-2 leading-relaxed">
              {notice.body}
            </p>

            <div className="flex items-center gap-3 pt-0.5 text-[11px] text-[#8c8c85]">
              <span className="flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" />
                {dateLabel}
              </span>
              <span>·</span>
              <span>By {notice.users?.full_name || 'System'}</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-start">
          <Button
            variant="outline"
            size="sm"
            onClick={() => onView(notice)}
            icon={<ExternalLink className="w-3.5 h-3.5" />}
          >
            Read
          </Button>

          {isAdmin && isDraft && (
            <>
              {onEdit && (
                <Button variant="ghost" size="sm" onClick={() => onEdit(notice)} title="Edit">
                  <Edit className="w-3.5 h-3.5" />
                </Button>
              )}
              {onPublish && (
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => onPublish(notice.id)}
                  icon={<Send className="w-3 h-3" />}
                >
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
              className="text-[#6b6b66] hover:text-[#b45309] hover:bg-[#fef3c7]/70"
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
