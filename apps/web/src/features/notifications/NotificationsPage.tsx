import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell,
  CheckCheck,
  CheckCircle2,
  ClipboardList,
  FolderKanban,
  Info,
  RefreshCw,
  Search,
  ShieldAlert,
  Users2,
} from 'lucide-react';
import {
  useMarkAllNotificationsAsRead,
  useMarkNotificationAsRead,
  useNotifications,
} from './hooks/useNotifications';
import type { NotificationItem } from './types';

type StatusTab = 'ALL' | 'UNREAD' | 'READ';
type CategoryFilter = 'ALL' | 'TASKS' | 'PROJECTS' | 'REVIEWS' | 'TEAMS' | 'SYSTEM';

const STATUS_TABS: Array<{ id: StatusTab; label: string }> = [
  { id: 'ALL', label: 'All' },
  { id: 'UNREAD', label: 'Unread' },
  { id: 'READ', label: 'Read' },
];

const CATEGORY_OPTIONS: Array<{ id: CategoryFilter; label: string }> = [
  { id: 'ALL', label: 'All Categories' },
  { id: 'TASKS', label: 'Tasks' },
  { id: 'PROJECTS', label: 'Projects' },
  { id: 'REVIEWS', label: 'Reviews' },
  { id: 'TEAMS', label: 'Teams' },
  { id: 'SYSTEM', label: 'System' },
];

function getEventIcon(eventType?: string) {
  const type = (eventType || '').toUpperCase();
  if (type.includes('TASK')) return ClipboardList;
  if (type.includes('PROJECT')) return FolderKanban;
  if (type.includes('REVIEW')) return CheckCircle2;
  if (type.includes('TEAM')) return Users2;
  if (type.includes('SECURITY')) return ShieldAlert;
  return Info;
}

function getRelativeTime(iso?: string | null): string {
  if (!iso) return '';
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (diffSec < 60) return 'Just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  if (diffSec < 604800) return `${Math.floor(diffSec / 86400)}d ago`;
  return new Date(iso).toLocaleDateString();
}

function getTargetRoute(item: NotificationItem): string | null {
  const type = (item.event_type || '').toUpperCase();
  if (type.includes('TASK')) return '/tasks';
  if (type.includes('PROJECT')) return '/projects';
  if (type.includes('REVIEW')) return '/tasks';
  if (type.includes('TEAM')) return '/teams';
  return null;
}

export const NotificationsPage: React.FC = () => {
  const navigate = useNavigate();
  const [statusTab, setStatusTab] = useState<StatusTab>('ALL');
  const [category, setCategory] = useState<CategoryFilter>('ALL');
  const [search, setSearch] = useState('');

  const { data, isLoading, isFetching, isError, refetch } = useNotifications({
    status: statusTab,
    category,
    limit: 50,
    offset: 0,
  });

  const markRead = useMarkNotificationAsRead();
  const markAllRead = useMarkAllNotificationsAsRead();

  const items: NotificationItem[] = useMemo(() => {
    const raw = (data as any)?.items ?? (data as any)?.data?.items ?? [];
    if (!Array.isArray(raw)) return [];
    const q = search.trim().toLowerCase();
    if (!q) return raw;
    return raw.filter(
      (n) =>
        (n.title || '').toLowerCase().includes(q) ||
        (n.message || '').toLowerCase().includes(q) ||
        (n.event_type || '').toLowerCase().includes(q),
    );
  }, [data, search]);

  const meta = (data as any)?.meta ?? (data as any)?.data?.meta;
  const totalCount = meta?.total ?? items.length;
  const unreadCount = meta?.unreadCount ?? items.filter((n) => !n.read_at).length;
  const readCount = meta?.readCount ?? items.filter((n) => Boolean(n.read_at)).length;

  const handleItemClick = (item: NotificationItem) => {
    if (!item.read_at) {
      markRead.mutate(item.id);
    }
    const route = getTargetRoute(item);
    if (route) navigate(route);
  };

  return (
    <div className="space-y-5 max-w-5xl mx-auto pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-semibold tracking-[-0.03em] text-[#111111] dark:text-white">
              Notifications
            </h1>
            <span className="rounded-full border border-black/[0.08] dark:border-[#2e2e2e] bg-white dark:bg-[#1a1a1a] px-2.5 py-0.5 text-[11px] font-medium text-[#525252] dark:text-[#d4d4d4] tabular-nums">
              {unreadCount} unread
            </span>
          </div>
          <p className="text-xs text-[#6b6b66] dark:text-[#a3a3a3]">
            Live workspace alerts, task updates, reviews, and team activity.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void refetch()}
            disabled={isFetching}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-black/[0.1] dark:border-[#333333] bg-white dark:bg-[#141414] px-3.5 text-xs font-medium text-[#111111] dark:text-[#f5f5f5] hover:bg-[#f2f2f0] dark:hover:bg-[#1f1f1f] transition-colors cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isFetching ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            onClick={() => markAllRead.mutate()}
            disabled={unreadCount === 0 || markAllRead.isPending}
            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#111111] dark:bg-white px-4 text-xs font-medium text-white dark:text-[#0a0a0a] hover:bg-[#27272a] dark:hover:bg-[#e5e5e5] transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
          >
            <CheckCheck className="w-3.5 h-3.5" />
            <span>{markAllRead.isPending ? 'Updating...' : 'Mark all read'}</span>
          </button>
        </div>
      </div>

      {/* Compact KPI Row */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: 'Total', value: totalCount },
          { label: 'Unread', value: unreadCount },
          { label: 'Read', value: readCount },
        ].map((stat) => (
          <div
            key={stat.label}
            className="rounded-2xl border border-black/[0.06] dark:border-[#262626] bg-white dark:bg-[#141414] px-4 py-3.5"
          >
            <p className="text-[11px] font-medium text-[#6b6b66] dark:text-[#a3a3a3]">{stat.label}</p>
            <p className="text-2xl font-semibold tracking-tight text-[#111111] dark:text-white mt-0.5 tabular-nums">
              {stat.value}
            </p>
          </div>
        ))}
      </div>

      {/* Toolbar */}
      <div className="rounded-3xl border border-black/[0.06] dark:border-[#262626] bg-white dark:bg-[#141414] p-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-1 rounded-full bg-[#f2f2f0] dark:bg-[#0f0f0f] border border-black/[0.04] dark:border-[#262626] p-1 self-start">
          {STATUS_TABS.map((tab) => {
            const active = statusTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusTab(tab.id)}
                className={`h-8 rounded-full px-3.5 text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#111111] dark:bg-white text-white dark:text-[#0a0a0a]'
                    : 'text-[#6b6b66] dark:text-[#a3a3a3] hover:text-[#111111] dark:hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 flex-1 md:justify-end">
          <div className="relative w-full sm:w-56">
            <Search className="w-3.5 h-3.5 text-[#737373] dark:text-[#a3a3a3] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search notifications..."
              className="h-9 w-full rounded-full border border-black/[0.08] dark:border-[#2e2e2e] bg-[#f7f7f5] dark:bg-[#0f0f0f] pl-9 pr-3.5 text-xs text-[#111111] dark:text-[#f5f5f5] placeholder:text-[#8c8c85] dark:placeholder:text-[#737373] focus:outline-none focus:ring-2 focus:ring-[#111111]/15 dark:focus:ring-white/20"
            />
          </div>

          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as CategoryFilter)}
            className="h-9 rounded-full border border-black/[0.08] dark:border-[#2e2e2e] bg-[#f7f7f5] dark:bg-[#0f0f0f] px-3.5 text-xs font-medium text-[#111111] dark:text-[#f5f5f5] focus:outline-none focus:ring-2 focus:ring-[#111111]/15 dark:focus:ring-white/20 cursor-pointer"
          >
            {CATEGORY_OPTIONS.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Feed */}
      {isLoading ? (
        <div className="space-y-2.5">
          {[0, 1, 2].map((idx) => (
            <div
              key={idx}
              className="h-20 rounded-2xl border border-black/[0.06] dark:border-[#262626] bg-white dark:bg-[#141414] animate-pulse"
            />
          ))}
        </div>
      ) : isError ? (
        <div className="rounded-3xl border border-black/[0.06] dark:border-[#262626] bg-white dark:bg-[#141414] p-10 text-center space-y-3">
          <p className="text-sm font-medium text-[#111111] dark:text-white">
            Could not load notifications
          </p>
          <p className="text-xs text-[#6b6b66] dark:text-[#a3a3a3]">
            Please check your connection and try again.
          </p>
          <button
            type="button"
            onClick={() => void refetch()}
            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#111111] dark:bg-white px-4 text-xs font-medium text-white dark:text-[#0a0a0a] cursor-pointer"
          >
            Retry
          </button>
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-3xl border border-black/[0.06] dark:border-[#262626] bg-white dark:bg-[#141414] p-12 text-center space-y-3">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#f2f2f0] dark:bg-[#262626] text-[#111111] dark:text-white">
            <Bell className="w-5 h-5" />
          </div>
          <h3 className="text-sm font-semibold text-[#111111] dark:text-white">
            No notifications yet
          </h3>
          <p className="text-xs text-[#6b6b66] dark:text-[#a3a3a3] max-w-sm mx-auto">
            {statusTab === 'UNREAD'
              ? 'You have no unread notifications right now.'
              : 'Real task, review, project, and team notifications will appear here automatically.'}
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {items.map((item) => {
            const Icon = getEventIcon(item.event_type);
            const isUnread = !item.read_at;

            return (
              <div
                key={item.id}
                onClick={() => handleItemClick(item)}
                className={`group rounded-2xl border p-4 flex items-start justify-between gap-4 transition-all cursor-pointer ${
                  isUnread
                    ? 'border-black/[0.16] dark:border-white/30 bg-white dark:bg-[#1a1a1a]'
                    : 'border-black/[0.05] dark:border-[#262626] bg-white/80 dark:bg-[#141414] opacity-85 hover:opacity-100'
                }`}
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  <div
                    className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
                      isUnread
                        ? 'bg-[#111111] dark:bg-white text-white dark:text-[#0a0a0a]'
                        : 'bg-[#f2f2f0] dark:bg-[#262626] text-[#525252] dark:text-[#d4d4d4]'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>

                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-semibold text-[#111111] dark:text-white leading-snug">
                        {item.title || 'Workspace Update'}
                      </h3>
                      {isUnread && (
                        <span className="h-2 w-2 rounded-full bg-[#111111] dark:bg-white shrink-0" />
                      )}
                    </div>
                    {item.message && (
                      <p className="text-xs text-[#525252] dark:text-[#a3a3a3] leading-relaxed">
                        {item.message}
                      </p>
                    )}
                    <div className="flex items-center gap-2 text-[11px] text-[#737373] dark:text-[#737373]">
                      <span>{getRelativeTime(item.created_at)}</span>
                      {item.event_type && (
                        <>
                          <span>·</span>
                          <span className="uppercase tracking-wider text-[10px]">
                            {item.event_type.replace(/_/g, ' ')}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {isUnread && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      markRead.mutate(item.id);
                    }}
                    className="shrink-0 h-8 rounded-full border border-black/[0.1] dark:border-[#333333] bg-[#f7f7f5] dark:bg-[#262626] px-3 text-[11px] font-medium text-[#111111] dark:text-white hover:bg-[#111111] hover:text-white dark:hover:bg-white dark:hover:text-[#0a0a0a] transition-colors cursor-pointer"
                  >
                    Mark read
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default NotificationsPage;
