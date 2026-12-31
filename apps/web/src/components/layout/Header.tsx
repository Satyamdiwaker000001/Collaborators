import React from 'react';
import { Bell, ChevronDown, Menu, Sun, Moon } from 'lucide-react';
import { Avatar, Dropdown } from '@/components/ui';
import type { AuthenticatedUser } from '@/types';
import { useLocation, useNavigate } from 'react-router-dom';
import { useUnreadNotificationsCount } from '@/features/notifications/hooks/useNotifications';
import { useThemeStore } from '@/stores/themeStore';

interface HeaderProps {
  user?: AuthenticatedUser | null;
  onOpenSidebar: () => void;
  onLogout?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  user,
  onOpenSidebar,
  onLogout,
}) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { data: unreadCount = 0 } = useUnreadNotificationsCount();

  const getPageMeta = (path: string) => {
    if (path.startsWith('/recruitment')) {
      return {
        title: 'Recruitment',
        subtitle: 'Manage talent pipeline, candidate records, and hiring drives',
      };
    }
    if (path.startsWith('/assessments')) {
      return {
        title: 'Assessments',
        subtitle: 'Candidate evaluations, test rounds, and scoring rubrics',
      };
    }
    if (path.startsWith('/projects')) {
      return {
        title: 'Projects',
        subtitle: 'Active initiatives, assigned squads, documents, and reports',
      };
    }
    if (path.startsWith('/tracker')) {
      return {
        title: 'Progress Tracker',
        subtitle: 'Verified project completion across teams and milestones',
      };
    }
    if (path.startsWith('/milestones')) {
      return {
        title: 'Milestones',
        subtitle: 'Delivery checkpoints, target dates, and sign-off progress',
      };
    }
    if (path.startsWith('/tasks')) {
      return {
        title: 'Tasks',
        subtitle: 'Track team deliverables, PR links, and mentor reviews',
      };
    }
    if (path.startsWith('/submissions')) {
      return {
        title: 'Submissions',
        subtitle: 'Submitted pull requests and deliverables awaiting verification',
      };
    }
    if (path.startsWith('/reviews')) {
      return {
        title: 'Reviews',
        subtitle: 'Mentor verification queue and completed review feedback',
      };
    }
    if (path.startsWith('/reports')) {
      return {
        title: 'Reports',
        subtitle: 'Team lead progress reports and project status briefs',
      };
    }
    if (path.startsWith('/teams')) {
      return {
        title: 'Teams',
        subtitle: 'Overview of engineering squads and team compositions',
      };
    }
    if (path.startsWith('/members') || path.startsWith('/users')) {
      return {
        title: 'Members',
        subtitle: 'Manage organization members, credentials, and access roles',
      };
    }
    if (path.startsWith('/leaderboard')) {
      return {
        title: 'Leaderboard',
        subtitle: 'Performance rankings and contribution milestones',
      };
    }
    if (path.startsWith('/analytics')) {
      return {
        title: 'Analytics',
        subtitle: 'Organization-wide completion metrics and productivity trends',
      };
    }
    if (path.startsWith('/notice')) {
      return {
        title: 'Notice',
        subtitle: 'Official announcements and platform-wide updates',
      };
    }
    if (path.startsWith('/notifications')) {
      return {
        title: 'Notifications',
        subtitle: 'Your workspace updates, alerts, and system activity',
      };
    }
    if (path.startsWith('/settings')) {
      return {
        title: 'Settings',
        subtitle: 'Profile avatar, account preferences, and security controls',
      };
    }
    return {
      title: 'Dashboard',
      subtitle: 'Overview of organization performance, projects, and team progress',
    };
  };

  const { title, subtitle } = getPageMeta(location.pathname);
  const { resolvedTheme, toggleTheme } = useThemeStore();

  const roleLabel = user?.role
    ? user.role.charAt(0).toUpperCase() + user.role.slice(1).toLowerCase()
    : 'Member';

  const profileMenu = [
    {
      label: 'Settings & Profile',
      onClick: () => navigate('/settings'),
    },
    {
      label: 'Sign Out',
      onClick: () => onLogout?.(),
      danger: true,
    },
  ];

  return (
    <header className="sticky top-0 z-30 flex h-16 w-full items-center justify-between bg-[#f2f2f0]/85 dark:bg-[#0b1020]/80 backdrop-blur-xl border-b border-black/[0.05] dark:border-slate-400/[0.12] px-4 sm:px-6 lg:px-8 select-none transition-colors">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenSidebar}
          className="rounded-full p-2 text-[#6b6b66] dark:text-zinc-400 hover:bg-white dark:hover:bg-white/10 hover:text-[#111111] dark:hover:text-white lg:hidden transition-colors cursor-pointer"
          aria-label="Open sidebar"
        >
          <Menu className="w-5 h-5" />
        </button>
        <div className="min-w-0">
          <h1 className="text-lg font-medium tracking-[-0.025em] text-[#111111] dark:text-stone-100 leading-tight truncate">
            {title}
          </h1>
          <p className="text-[11px] text-[#6b6b66] dark:text-zinc-400 hidden sm:block truncate">
            {subtitle}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        {/* Theme toggle pill */}
        <button
          type="button"
          onClick={toggleTheme}
          aria-label={`Switch to ${resolvedTheme === 'dark' ? 'light' : 'dark'} mode`}
          title={`Switch to ${resolvedTheme === 'dark' ? 'light' : 'dark'} mode`}
          className="flex h-9 w-9 items-center justify-center rounded-full border border-black/[0.06] dark:border-slate-400/[0.18] bg-white dark:bg-[#11182c] text-[#6b6b66] dark:text-slate-300 hover:text-[#111111] dark:hover:text-white hover:border-black/[0.12] dark:hover:border-sky-400/45 transition-all cursor-pointer"
        >
          {resolvedTheme === 'dark' ? (
            <Sun className="w-4 h-4 text-amber-400" />
          ) : (
            <Moon className="w-4 h-4" />
          )}
        </button>

        {/* Notifications pill */}
        <button
          type="button"
          onClick={() => navigate('/notifications')}
          aria-label={`Notifications${unreadCount > 0 ? ` (${unreadCount} unread)` : ''}`}
          className={`relative flex h-9 w-9 items-center justify-center rounded-full border transition-all cursor-pointer ${
            location.pathname.startsWith('/notifications')
              ? 'bg-[#111111] text-white border-[#111111] dark:bg-sky-400/20 dark:text-sky-300 dark:border-sky-400/40'
              : 'bg-white dark:bg-[#11182c] text-[#6b6b66] dark:text-slate-300 border-black/[0.06] dark:border-slate-400/[0.18] hover:text-[#111111] dark:hover:text-white hover:border-black/[0.12] dark:hover:border-sky-400/45'
          }`}
        >
          <Bell className="w-4 h-4" />
          {unreadCount > 0 && (
            <span
              className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#111111] dark:bg-white text-white dark:text-[#111111] text-[10px] font-semibold flex items-center justify-center ring-2 ring-[#f2f2f0] dark:ring-[#0e0e10]"
              title={`${unreadCount} unread`}
            >
              {unreadCount > 99 ? '99+' : unreadCount}
            </span>
          )}
        </button>

        {/* Profile pill dropdown */}
        <Dropdown
          trigger={
            <button
              type="button"
              className="flex items-center gap-2 rounded-full border border-black/[0.06] dark:border-slate-400/[0.18] bg-white dark:bg-[#11182c] pl-1.5 pr-3 py-1 hover:border-black/[0.14] dark:hover:border-sky-400/45 transition-all cursor-pointer text-left"
            >
              <Avatar
                size="sm"
                name={user?.displayName || user?.email || roleLabel}
                src={(user as { profileImageRef?: string | null } | null)?.profileImageRef || undefined}
                className="bg-[#111111] dark:bg-white text-white dark:text-[#111111] font-medium"
              />
              <div className="hidden text-left md:block">
                <span className="block text-xs font-medium text-[#111111] dark:text-stone-100 leading-tight">
                  {user?.displayName || roleLabel}
                </span>
                <span className="block text-[10px] text-[#6b6b66] dark:text-zinc-400 leading-tight">
                  {roleLabel}
                </span>
              </div>
              <ChevronDown className="w-3.5 h-3.5 text-[#6b6b66] dark:text-zinc-400" />
            </button>
          }
          items={profileMenu}
        />
      </div>
    </header>
  );
};
