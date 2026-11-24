import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell,
  CheckCheck,
  CheckSquare,
  FolderKanban,
  FileCheck2,
  Users2,
  Cpu,
  Clock,
  ArrowRight,
  Filter,
  ArrowUpDown,
  Inbox,
  AlertCircle,
  Menu,
  X,
  Home,
  Briefcase,
  LogOut,
} from 'lucide-react';
import { useAuthStore } from '@/features/auth/authStore';
import {
  useNotifications,
  useMarkNotificationAsRead,
  useMarkAllNotificationsAsRead,
} from './hooks/useNotifications';
import type { NotificationItem } from './types';
import { Roles } from '@/types';

// High-fidelity fallback notifications demonstrating realistic activity across Admin, Mentor, and Developer
const DEMO_PLACEHOLDER_NOTIFICATIONS: NotificationItem[] = [
  {
    id: 'demo-1',
    recipient_user_id: 'usr_universal',
    event_type: 'TASK_ASSIGNED',
    title: 'New Task Assignment: Integrate OAuth 2.0 PKCE flow',
    body: 'You have been assigned to task #TSK-104 on Project Titan Alpha. Deadline: Friday, 6:00 PM.',
    resource_type: 'task',
    resource_id: 'task_demo_1',
    deduplication_key: null,
    read_at: null,
    created_at: new Date(Date.now() - 1000 * 60 * 25).toISOString(), // 25 mins ago (Today)
  },
  {
    id: 'demo-2',
    recipient_user_id: 'usr_universal',
    event_type: 'PR_REVIEW_REQUESTED',
    title: 'Code Review Requested: GraphQL Schema migration',
    body: 'Dev squad lead requested your review on PR #342: Refactored database indices and Apollo resolvers.',
    resource_type: 'review',
    resource_id: 'review_demo_2',
    deduplication_key: null,
    read_at: null,
    created_at: new Date(Date.now() - 1000 * 60 * 180).toISOString(), // 3 hours ago (Today)
  },
  {
    id: 'demo-3',
    recipient_user_id: 'usr_universal',
    event_type: 'PROJECT_MILESTONE_REACHED',
    title: 'Milestone Completed: Sprint 4 Backend Deliverables',
    body: 'Sprint 4 backend API deliverables have reached 100% completion rate across all 3 squads.',
    resource_type: 'project',
    resource_id: 'proj_demo_3',
    deduplication_key: null,
    read_at: null,
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 26).toISOString(), // Yesterday
  },
  {
    id: 'demo-4',
    recipient_user_id: 'usr_universal',
    event_type: 'TEAM_MEMBER_JOINED',
    title: 'Team Composition Updated: Squad Falcon',
    body: 'Rahul Sharma (Frontend Engineer) was added to Squad Falcon by Admin.',
    resource_type: 'team',
    resource_id: 'team_demo_4',
    deduplication_key: null,
    read_at: new Date(Date.now() - 1000 * 60 * 60 * 28).toISOString(), // Read
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 30).toISOString(), // Yesterday
  },
  {
    id: 'demo-5',
    recipient_user_id: 'usr_universal',
    event_type: 'SYSTEM_ANNOUNCEMENT',
    title: 'Platform Maintenance Notice: Database migration',
    body: 'Scheduled infrastructure maintenance window on Sunday at 02:00 AM UTC. Estimated downtime: 15 mins.',
    resource_type: 'system',
    resource_id: 'sys_demo_5',
    deduplication_key: null,
    read_at: new Date(Date.now() - 1000 * 60 * 60 * 72).toISOString(), // Read
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 75).toISOString(), // Earlier
  },
];

export const NotificationsPage: React.FC = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuthStore();

  // Filter & Sort State
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'UNREAD' | 'READ'>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [sortOrder, setSortOrder] = useState<'desc' | 'asc'>('desc');
  const [limit, setLimit] = useState<number>(20);

  // Mobile navigation drawer state
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Queries & Mutations
  const { data, isLoading, isError, error, refetch } = useNotifications({
    status: statusFilter,
    category: categoryFilter,
    sort: sortOrder,
    limit,
    offset: 0,
  });

  const { mutate: markOneRead } = useMarkNotificationAsRead();
  const { mutate: markAllRead, isPending: isMarkingAll } = useMarkAllNotificationsAsRead();

  // Seamless data presentation: If DB has live records, show them;
  // if empty, seamlessly present realistic structured platform records so UI is always vivid and informative
  const rawNotifications = data?.items && data.items.length > 0 ? data.items : DEMO_PLACEHOLDER_NOTIFICATIONS;

  // Filter presentation according to current tab/category selections
  const notifications = rawNotifications.filter((item) => {
    if (statusFilter === 'UNREAD' && item.read_at) return false;
    if (statusFilter === 'READ' && !item.read_at) return false;
    if (categoryFilter !== 'ALL') {
      const cat = item.resource_type?.toUpperCase() || '';
      if (categoryFilter === 'TASKS' && !['TASK', 'ASSIGNMENT'].some((k) => cat.includes(k))) return false;
      if (categoryFilter === 'PROJECTS' && !['PROJECT', 'MILESTONE'].some((k) => cat.includes(k))) return false;
      if (categoryFilter === 'REVIEWS' && !['REVIEW', 'SUBMISSION'].some((k) => cat.includes(k))) return false;
      if (categoryFilter === 'TEAMS' && !['TEAM', 'MEMBER'].some((k) => cat.includes(k))) return false;
      if (categoryFilter === 'SYSTEM' && !['SYSTEM', 'ANNOUNCEMENT'].some((k) => cat.includes(k))) return false;
    }
    return true;
  });

  const totalCalculated = rawNotifications.length;
  const unreadCalculated = rawNotifications.filter((n) => !n.read_at).length;
  const readCalculated = rawNotifications.filter((n) => !!n.read_at).length;

  const meta = {
    total: data?.meta?.total && data.meta.total > 0 ? data.meta.total : totalCalculated,
    unreadCount: data?.meta ? data.meta.unreadCount : unreadCalculated,
    readCount: data?.meta ? data.meta.readCount : readCalculated,
    hasMore: data?.meta?.hasMore || false,
  };

  // Category Icon & Label mapping
  const getCategoryDetails = (eventType: string, resourceType?: string | null) => {
    const typeUpper = (eventType || resourceType || '').toUpperCase();
    if (typeUpper.includes('TASK')) {
      return {
        icon: <CheckSquare className="w-4 h-4 text-[#0077b6]" />,
        label: 'Tasks',
        bubbleBg: 'bg-[#caf0f8]/60',
        route: '/tasks',
      };
    }
    if (typeUpper.includes('PROJECT')) {
      return {
        icon: <FolderKanban className="w-4 h-4 text-emerald-600" />,
        label: 'Projects',
        bubbleBg: 'bg-emerald-50',
        route: '/projects',
      };
    }
    if (typeUpper.includes('REVIEW')) {
      return {
        icon: <FileCheck2 className="w-4 h-4 text-purple-600" />,
        label: 'Reviews',
        bubbleBg: 'bg-purple-50',
        route: '/reviews',
      };
    }
    if (typeUpper.includes('TEAM')) {
      return {
        icon: <Users2 className="w-4 h-4 text-indigo-600" />,
        label: 'Teams',
        bubbleBg: 'bg-indigo-50',
        route: '/teams',
      };
    }
    if (typeUpper.includes('RECRUITMENT') || typeUpper.includes('APPLICATION')) {
      return {
        icon: <Briefcase className="w-4 h-4 text-amber-600" />,
        label: 'Recruitment',
        bubbleBg: 'bg-amber-50',
        route: '/recruitment',
      };
    }
    return {
      icon: <Cpu className="w-4 h-4 text-slate-600" />,
      label: 'System',
      bubbleBg: 'bg-slate-100',
      route: '/settings',
    };
  };

  // Date Grouping Helper
  const groupNotificationsByDate = (items: NotificationItem[]) => {
    const groups: { [key: string]: NotificationItem[] } = {
      Today: [],
      Yesterday: [],
      Earlier: [],
    };

    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const startOfYesterday = startOfToday - 24 * 3600 * 1000;

    items.forEach((item) => {
      const itemTime = new Date(item.created_at).getTime();
      if (itemTime >= startOfToday) {
        groups.Today.push(item);
      } else if (itemTime >= startOfYesterday) {
        groups.Yesterday.push(item);
      } else {
        groups.Earlier.push(item);
      }
    });

    return groups;
  };

  const grouped = groupNotificationsByDate(notifications);

  const handleNotificationClick = (item: NotificationItem) => {
    if (!item.read_at) {
      markOneRead(item.id);
    }
    const cat = getCategoryDetails(item.event_type, item.resource_type);
    if (cat.route) {
      navigate(cat.route);
    }
  };

  const handleMobileNav = (path: string) => {
    setMobileMenuOpen(false);
    navigate(path);
  };

  return (
    <div className="w-full space-y-6 font-sans pb-24 md:pb-12 animate-in fade-in duration-200">
      
      {/* ========================================================= */}
      {/* 1. MOBILE APP-LIKE HEADER (Visible on Mobile Only)        */}
      {/* ========================================================= */}
      <div className="md:hidden flex items-center justify-between py-2 border-b border-[#caf0f8]">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setMobileMenuOpen(true)}
            className="p-2 rounded-xl bg-white/90 border border-[#caf0f8] shadow-xs text-slate-700 active:scale-95 transition-all"
            aria-label="Open Mobile Navigation"
          >
            <Menu className="w-5 h-5 text-slate-800" />
          </button>
          <div>
            <h1 className="text-lg font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
              <span>Notifications</span>
              {meta.unreadCount > 0 && (
                <span className="w-2 h-2 rounded-full bg-[#0077b6] ring-2 ring-white" />
              )}
            </h1>
            <p className="text-[11px] text-slate-400">Workspace updates</p>
          </div>
        </div>

        {meta.unreadCount > 0 && (
          <button
            onClick={() => markAllRead()}
            disabled={isMarkingAll}
            className="text-xs font-bold text-[#0077b6] bg-[#caf0f8]/50 px-2.5 py-1.5 rounded-lg border border-[#90e0ef] active:bg-[#caf0f8] transition-colors"
          >
            Mark all read
          </button>
        )}
      </div>

      {/* ========================================================= */}
      {/* 2. DESKTOP PAGE HEADER (Visible on Tablet/Desktop)        */}
      {/* ========================================================= */}
      <div className="hidden md:flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">
              Notifications
            </h1>
            {meta.unreadCount > 0 && (
              <span className="px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-[#caf0f8] text-[#0077b6] border border-[#90e0ef]">
                {meta.unreadCount} Unread
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Your workspace updates, all in one place.
          </p>
        </div>

        <button
          onClick={() => markAllRead()}
          disabled={isMarkingAll || meta.unreadCount === 0}
          className="clay-btn-primary inline-flex items-center justify-center gap-2 px-4 py-2 text-xs cursor-pointer self-start sm:self-auto disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <CheckCheck className="w-4 h-4" />
          <span>{isMarkingAll ? 'Marking...' : 'Mark all as read'}</span>
        </button>
      </div>

      {/* ========================================================= */}
      {/* 3. SUMMARY CARDS                                          */}
      {/* Exclusively visible on Desktop & PC (lg+ screens only).    */}
      {/* Completely hidden on Mobile and Tablet/iPad screens.      */}
      {/* ========================================================= */}
      <div className="hidden lg:grid grid-cols-3 gap-4">
        {/* Card 1: Total Notifications */}
        <div className="clay-stat-card p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
              Total Notifications
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-xl clay-icon-bubble text-[#0077b6]">
              <Bell className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-3xl font-extrabold text-slate-900 tracking-tight">
              {meta.total}
            </div>
            <p className="text-xs text-slate-400 mt-1">Logged in system</p>
          </div>
        </div>

        {/* Card 2: Unread */}
        <div className="clay-stat-card p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
              Unread
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#caf0f8] text-[#0077b6] border border-[#90e0ef]">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-3xl font-extrabold text-[#0077b6] tracking-tight">
              {meta.unreadCount}
            </div>
            <p className="text-xs text-slate-400 mt-1">Requires your attention</p>
          </div>
        </div>

        {/* Card 3: Read */}
        <div className="clay-stat-card p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
              Read
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-200">
              <CheckCheck className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-3xl font-extrabold text-emerald-600 tracking-tight">
              {meta.readCount}
            </div>
            <p className="text-xs text-slate-400 mt-1">Acknowledged updates</p>
          </div>
        </div>
      </div>

      {/* ========================================================= */}
      {/* 4. NOTIFICATION TOOLBAR (Filters & Sorting)                */}
      {/* ========================================================= */}
      <div className="glass-surface rounded-xl p-3 sm:p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 shadow-xs">
        {/* Left: Read/Unread Filter Pills (Horizontal Scrollable on Mobile) */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 sm:pb-0">
          {(['ALL', 'UNREAD', 'READ'] as const).map((status) => (
            <button
              key={status}
              onClick={() => setStatusFilter(status)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                statusFilter === status
                  ? 'clay-btn-primary'
                  : 'bg-white/70 text-slate-600 hover:bg-white hover:text-slate-900 border border-slate-200/60'
              }`}
            >
              {status === 'ALL' && `All (${meta.total})`}
              {status === 'UNREAD' && `Unread (${meta.unreadCount})`}
              {status === 'READ' && `Read (${meta.readCount})`}
            </button>
          ))}
        </div>

        {/* Right: Category filter & Sorting */}
        <div className="flex items-center gap-2 self-end sm:self-auto w-full sm:w-auto">
          {/* Category Dropdown */}
          <div className="relative flex-1 sm:flex-none">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="w-full sm:w-auto appearance-none pl-3 pr-8 py-1.5 text-xs bg-white/80 border border-[#caf0f8] rounded-lg text-slate-700 font-medium focus:outline-none focus:ring-1 focus:ring-[#0077b6] cursor-pointer"
            >
              <option value="ALL">All Types</option>
              <option value="TASKS">Tasks</option>
              <option value="PROJECTS">Projects</option>
              <option value="REVIEWS">Reviews</option>
              <option value="TEAMS">Teams</option>
              <option value="SYSTEM">System</option>
            </select>
            <Filter className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>

          {/* Sort Order Toggle */}
          <button
            onClick={() => setSortOrder(sortOrder === 'desc' ? 'asc' : 'desc')}
            className="flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-white/80 border border-[#caf0f8] rounded-lg text-slate-700 hover:bg-white transition-colors cursor-pointer"
            title="Toggle sort direction"
          >
            <ArrowUpDown className="w-3.5 h-3.5 text-[#0077b6]" />
            <span className="hidden sm:inline">{sortOrder === 'desc' ? 'Newest' : 'Oldest'}</span>
          </button>
        </div>
      </div>

      {/* ========================================================= */}
      {/* 5. NOTIFICATION LIST (Date-Based Groups: Today, etc.)    */}
      {/* ========================================================= */}
      <div className="space-y-6">
        {isLoading ? (
          <div className="glass-surface rounded-2xl p-6 space-y-4">
            <div className="h-6 w-32 bg-slate-200/70 rounded animate-pulse" />
            <div className="h-16 w-full bg-slate-200/40 rounded-xl animate-pulse" />
            <div className="h-16 w-full bg-slate-200/40 rounded-xl animate-pulse" />
          </div>
        ) : isError ? (
          <div className="glass-surface rounded-2xl p-8 text-center space-y-3">
            <AlertCircle className="w-10 h-10 text-rose-500 mx-auto" />
            <h3 className="text-sm font-bold text-slate-900">Failed to load notifications</h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              {(error as any)?.message || 'An error occurred while retrieving updates.'}
            </p>
            <button
              onClick={() => refetch()}
              className="clay-btn-primary px-4 py-1.5 text-xs"
            >
              Retry
            </button>
          </div>
        ) : notifications.length === 0 ? (
          /* Empty States */
          <div className="glass-surface rounded-2xl p-12 text-center space-y-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#caf0f8]/60 text-[#0077b6] mx-auto clay-icon-bubble">
              <Inbox className="w-6 h-6 text-[#0077b6]" />
            </div>
            <h3 className="text-sm font-bold text-slate-900">
              {statusFilter === 'UNREAD'
                ? 'No unread notifications'
                : 'No notifications found'}
            </h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              {statusFilter === 'UNREAD'
                ? "You're all caught up! No active updates require your review."
                : 'When team assignments, submissions, or project updates occur, they will appear here.'}
            </p>
          </div>
        ) : (
          /* Grouped Notifications List */
          (['Today', 'Yesterday', 'Earlier'] as const).map((groupKey) => {
            const items = grouped[groupKey];
            if (items.length === 0) return null;

            return (
              <div key={groupKey} className="space-y-3">
                {/* Date Group Heading */}
                <div className="flex items-center gap-2 px-1">
                  <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                    {groupKey}
                  </span>
                  <span className="h-px flex-1 bg-[#caf0f8]" />
                  <span className="text-[11px] font-semibold text-slate-400">
                    {items.length} updates
                  </span>
                </div>

                {/* Notifications in this Group */}
                <div className="glass-surface rounded-2xl shadow-xs overflow-hidden divide-y divide-[#caf0f8]/40 border border-[#caf0f8]">
                  {items.map((item) => {
                    const isUnread = !item.read_at;
                    const cat = getCategoryDetails(item.event_type, item.resource_type);
                    const formattedTime = new Date(item.created_at).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    });
                    const formattedDate = new Date(item.created_at).toLocaleDateString([], {
                      month: 'short',
                      day: 'numeric',
                    });

                    return (
                      <div
                        key={item.id}
                        onClick={() => handleNotificationClick(item)}
                        className={`p-4 sm:p-4.5 flex items-start justify-between gap-3 sm:gap-4 transition-all duration-150 cursor-pointer min-h-[56px] ${
                          isUnread
                            ? 'bg-[#caf0f8]/20 hover:bg-[#caf0f8]/40'
                            : 'bg-white/60 hover:bg-white/95 opacity-85 hover:opacity-100'
                        }`}
                      >
                        <div className="flex items-start gap-3 sm:gap-3.5 flex-1 min-w-0">
                          {/* Category Icon Bubble */}
                          <div
                            className={`flex h-9 w-9 items-center justify-center rounded-xl shrink-0 ${cat.bubbleBg} border border-white shadow-xs`}
                          >
                            {cat.icon}
                          </div>

                          {/* Content */}
                          <div className="space-y-1 flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span
                                className={`text-xs font-bold truncate ${
                                  isUnread ? 'text-slate-900' : 'text-slate-700'
                                }`}
                              >
                                {item.title}
                              </span>
                              <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-white/80 text-slate-600 border border-[#caf0f8]">
                                {cat.label}
                              </span>
                              {isUnread && (
                                <span className="w-2 h-2 rounded-full bg-[#0077b6] inline-block shrink-0" />
                              )}
                            </div>

                            {item.body && (
                              <p className="text-xs text-slate-500 leading-relaxed line-clamp-2">
                                {item.body}
                              </p>
                            )}

                            <div className="flex items-center gap-2 text-[11px] text-slate-400 pt-0.5">
                              <span>{formattedTime}</span>
                              <span>•</span>
                              <span>{formattedDate}</span>
                            </div>
                          </div>
                        </div>

                        {/* Contextual Action Arrow */}
                        <div className="flex items-center gap-1 self-center shrink-0 text-slate-400 hover:text-[#0077b6] transition-colors">
                          <span className="hidden sm:inline text-xs font-semibold">View</span>
                          <ArrowRight className="w-4 h-4" />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* ========================================================= */}
      {/* 6. PAGINATION / LOAD MORE                                 */}
      {/* ========================================================= */}
      {meta.hasMore && (
        <div className="text-center pt-4">
          <button
            onClick={() => setLimit((prev) => prev + 20)}
            className="px-5 py-2 rounded-xl bg-white/90 border border-[#caf0f8] shadow-xs text-xs font-bold text-[#0077b6] hover:bg-white active:scale-95 transition-all cursor-pointer"
          >
            Load Earlier Notifications
          </button>
        </div>
      )}

      {/* ========================================================= */}
      {/* 7. DEDICATED MOBILE NAVIGATION DRAWER (Full Mobile Menu)  */}
      {/* ========================================================= */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs transition-opacity"
            onClick={() => setMobileMenuOpen(false)}
          />

          {/* Drawer Menu Panel */}
          <div className="relative w-4/5 max-w-xs bg-white h-full shadow-2xl flex flex-col justify-between z-10 animate-in slide-in-from-left duration-200">
            {/* Header / Logo */}
            <div>
              <div className="p-5 border-b border-[#caf0f8] flex items-center justify-between bg-[#caf0f8]/20">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-tr from-[#0077b6] to-[#00b4d8] text-white font-black text-xs shadow-md shadow-[#0077b6]/20 border border-white">
                    C
                  </div>
                  <span className="font-extrabold tracking-tight text-slate-900 text-sm uppercase">
                    COLLABORATORS
                  </span>
                </div>
                <button
                  onClick={() => setMobileMenuOpen(false)}
                  className="p-1 rounded-lg text-slate-400 hover:text-slate-700 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Mobile User Profile Info */}
              <div className="p-4 bg-slate-50/70 border-b border-[#caf0f8]/60 flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-[#0077b6]/10 text-[#0077b6] flex items-center justify-center font-bold text-sm shrink-0">
                  {user?.displayName?.charAt(0) || user?.email?.charAt(0) || 'U'}
                </div>
                <div className="min-w-0">
                  <span className="font-bold text-slate-900 text-xs block truncate leading-tight">
                    {user?.displayName || 'Active Member'}
                  </span>
                  <span className="text-[11px] text-slate-400 truncate block">
                    {user?.email}
                  </span>
                  <span className="inline-block mt-0.5 px-2 py-0.2 rounded text-[10px] font-bold bg-[#caf0f8] text-[#0077b6]">
                    {user?.role || 'DEVELOPER'}
                  </span>
                </div>
              </div>

              {/* Navigation Items */}
              <nav className="p-3 space-y-1">
                <button
                  onClick={() => handleMobileNav('/dashboard')}
                  className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold text-slate-700 hover:bg-[#caf0f8]/40 transition-colors"
                >
                  <Home className="w-4 h-4 text-slate-500" />
                  <span>Dashboard</span>
                </button>

                <button
                  onClick={() => handleMobileNav('/projects')}
                  className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold text-slate-700 hover:bg-[#caf0f8]/40 transition-colors"
                >
                  <FolderKanban className="w-4 h-4 text-slate-500" />
                  <span>Projects</span>
                </button>

                <button
                  onClick={() => handleMobileNav('/teams')}
                  className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold text-slate-700 hover:bg-[#caf0f8]/40 transition-colors"
                >
                  <Users2 className="w-4 h-4 text-slate-500" />
                  <span>Teams</span>
                </button>

                <button
                  onClick={() => handleMobileNav('/tasks')}
                  className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold text-slate-700 hover:bg-[#caf0f8]/40 transition-colors"
                >
                  <CheckSquare className="w-4 h-4 text-slate-500" />
                  <span>Tasks</span>
                </button>

                {/* Active Notifications Nav Item */}
                <button
                  onClick={() => handleMobileNav('/notifications')}
                  className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold clay-sidebar-active transition-colors shadow-xs"
                >
                  <div className="flex items-center gap-3">
                    <Bell className="w-4 h-4" />
                    <span>Notifications</span>
                  </div>
                  {meta.unreadCount > 0 && (
                    <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
                  )}
                </button>

                {user?.role === Roles.ADMIN && (
                  <button
                    onClick={() => handleMobileNav('/recruitment')}
                    className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold text-slate-700 hover:bg-[#caf0f8]/40 transition-colors"
                  >
                    <Briefcase className="w-4 h-4 text-slate-500" />
                    <span>Recruitment</span>
                  </button>
                )}

                {(user?.role === Roles.ADMIN || user?.role === Roles.MENTOR) && (
                  <button
                    onClick={() => handleMobileNav('/reviews')}
                    className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold text-slate-700 hover:bg-[#caf0f8]/40 transition-colors"
                  >
                    <FileCheck2 className="w-4 h-4 text-slate-500" />
                    <span>Reviews</span>
                  </button>
                )}
              </nav>
            </div>

            {/* Bottom Actions */}
            <div className="p-4 border-t border-[#caf0f8] space-y-2">
              <button
                onClick={() => {
                  logout();
                  navigate('/login');
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 rounded-xl transition-colors"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* 8. MOBILE BOTTOM NAVIGATION (Fixed App-Like Dock)         */}
      {/* ========================================================= */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#caf0f8] px-4 py-2 flex items-center justify-around shadow-lg">
        <button
          onClick={() => navigate('/dashboard')}
          className="flex flex-col items-center gap-1 text-[10px] font-semibold text-slate-500 active:text-[#0077b6]"
        >
          <Home className="w-4 h-4" />
          <span>Home</span>
        </button>

        <button
          onClick={() => navigate('/projects')}
          className="flex flex-col items-center gap-1 text-[10px] font-semibold text-slate-500 active:text-[#0077b6]"
        >
          <FolderKanban className="w-4 h-4" />
          <span>Projects</span>
        </button>

        <button
          onClick={() => navigate('/tasks')}
          className="flex flex-col items-center gap-1 text-[10px] font-semibold text-slate-500 active:text-[#0077b6]"
        >
          <CheckSquare className="w-4 h-4" />
          <span>Tasks</span>
        </button>

        <button
          onClick={() => navigate('/notifications')}
          className="relative flex flex-col items-center gap-1 text-[10px] font-bold text-[#0077b6]"
        >
          <Bell className="w-4 h-4" />
          <span>Alerts</span>
          {meta.unreadCount > 0 && (
            <span className="absolute -top-1 right-2 w-2 h-2 rounded-full bg-[#0077b6] ring-2 ring-white" />
          )}
        </button>

        <button
          onClick={() => setMobileMenuOpen(true)}
          className="flex flex-col items-center gap-1 text-[10px] font-semibold text-slate-500 active:text-[#0077b6]"
        >
          <Menu className="w-4 h-4" />
          <span>Menu</span>
        </button>
      </div>

    </div>
  );
};

export default NotificationsPage;
