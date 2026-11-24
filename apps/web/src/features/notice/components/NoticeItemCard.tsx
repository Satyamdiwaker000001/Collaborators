import React from 'react';
import {
  CheckCircle2,
  Clock,
  CheckSquare,
  FolderKanban,
  FileCheck2,
  Users2,
  Cpu,
  Check,
} from 'lucide-react';
import type { NotificationItem } from '@/features/notifications/types';
import { Button } from '@/components/ui/Button';

interface NoticeItemCardProps {
  notice: NotificationItem;
  onMarkRead: (id: string) => void;
  isMarkingRead?: boolean;
}

export const NoticeItemCard: React.FC<NoticeItemCardProps> = ({
  notice,
  onMarkRead,
  isMarkingRead = false,
}) => {
  const isUnread = !notice.read_at;

  const getCategoryConfig = (eventType: string) => {
    const typeUpper = eventType.toUpperCase();
    if (typeUpper.includes('TASK')) {
      return {
        label: 'Task',
        icon: CheckSquare,
        color: 'text-[#0077b6]',
        bg: 'bg-sky-50 border-sky-200',
      };
    }
    if (typeUpper.includes('PROJECT') || typeUpper.includes('MILESTONE')) {
      return {
        label: 'Project',
        icon: FolderKanban,
        color: 'text-indigo-600',
        bg: 'bg-indigo-50 border-indigo-200',
      };
    }
    if (typeUpper.includes('REVIEW')) {
      return {
        label: 'Review',
        icon: FileCheck2,
        color: 'text-emerald-600',
        bg: 'bg-emerald-50 border-emerald-200',
      };
    }
    if (typeUpper.includes('TEAM')) {
      return {
        label: 'Team',
        icon: Users2,
        color: 'text-purple-600',
        bg: 'bg-purple-50 border-purple-200',
      };
    }
    return {
      label: 'System',
      icon: Cpu,
      color: 'text-slate-600',
      bg: 'bg-slate-100 border-slate-200',
    };
  };

  const config = getCategoryConfig(notice.event_type);
  const Icon = config.icon;
  const createdDate = new Date(notice.created_at).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <div
      className={`group relative rounded-2xl border p-4 transition-all duration-200 ${
        isUnread
          ? 'bg-white border-[#90e0ef] shadow-sm hover:border-[#0077b6]'
          : 'bg-white/80 border-slate-200/80 hover:border-slate-300'
      }`}
    >
      <div className="flex items-start justify-between gap-4">
        {/* Left: Icon & Content */}
        <div className="flex items-start gap-3.5 min-w-0">
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${config.bg} ${config.color} shadow-xs mt-0.5`}
          >
            <Icon className="w-5 h-5" />
          </div>

          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full border ${config.bg} ${config.color}`}
              >
                {config.label}
              </span>
              <span className="text-xs text-slate-400 font-medium flex items-center gap-1">
                <Clock className="w-3 h-3" />
                {createdDate}
              </span>
              {isUnread && (
                <span className="h-2 w-2 rounded-full bg-[#0077b6] animate-pulse" title="Unread Notice" />
              )}
            </div>

            <h3 className="font-bold text-sm text-slate-900 group-hover:text-[#0077b6] transition-colors">
              {notice.title}
            </h3>

            {notice.body && (
              <p className="text-xs text-slate-600 leading-relaxed max-w-3xl">
                {notice.body}
              </p>
            )}
          </div>
        </div>

        {/* Right: Actions */}
        <div className="flex items-center gap-2 shrink-0">
          {isUnread ? (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onMarkRead(notice.id)}
              disabled={isMarkingRead}
              className="h-8 px-2.5 text-xs text-[#0077b6] hover:bg-[#caf0f8]/40"
              title="Acknowledge & Mark Read"
            >
              <Check className="w-3.5 h-3.5 mr-1" />
              Mark Read
            </Button>
          ) : (
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">
              <CheckCircle2 className="w-3 h-3" />
              Read
            </span>
          )}
        </div>
      </div>
    </div>
  );
};
