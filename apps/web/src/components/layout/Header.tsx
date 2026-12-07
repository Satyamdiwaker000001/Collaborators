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

  // Page title and contextual subtitle mapping
  const getPageMeta = (path: string) => {
    if (path.startsWith('/recruitment')) {
      return {
        title: 'Recruitment',
        subtitle: 'Manage talent pipeline, candidate records, and hiring drives',
      };
    }
    if (path.startsWith('/tasks')) {
      return {
        title: 'Tasks',
        subtitle: 'Track team deliverables, task statuses, and reviews',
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
        subtitle: 'Official announcements and platform-wide notifications',
      };
    }
    if (path.startsWith('/notifications')) {
      return {
        title: 'Notifications',
        subtitle: 'Your workspace updates, alerts, and system activity',
      };
    }
    return {
      title: 'Dashboard',
      subtitle: 'Overview of organization performance, pending projects, and team progress',
    };
  };

  const { title, subtitle } = getPageMeta(location.pathname);
  const { resolvedTheme, toggleTheme } = useThemeStore();

  const profileMenu = [
    {
      label: 'Admin Profile',
      onClick: () => {},
    },
    {
      label: 'Sign Out',
      onClick: () => onLogout?.(),
      danger: true,
    },
  ];

  return (
    <header className="sticky top-0 z-30 flex h-16 w-full items-center justify-between glass-header px-6 lg:px-8 select-none">
      <div className="flex items-center gap-4">
        <button
          onClick={onOpenSidebar}
          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-700 lg:hidden"
          aria-label="Open sidebar"
        >
          <Menu className="w-5 h-5" />
        </button>
        <div>
          <h1 className="font-display text-xl font-medium text-slate-900 leading-tight">
            {title}
          </h1>
          <p className="text-xs text-slate-500 hidden sm:block">
            {subtitle}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-3">
        {/* Dark / Light Theme Toggle Button */}
        <button
          type="button"
          onClick={toggleTheme}
          aria-label={`Switch to ${resolvedTheme === 'dark' ? 'light' : 'dark'} mode`}
          title={`Switch to ${resolvedTheme === 'dark' ? 'light' : 'dark'} mode`}
          className="relative rounded-lg p-2 text-slate-500 dark:text-slate-400 hover:bg-[#eef1eb] dark:hover:bg-slate-800 hover:text-[#234d39] dark:hover:text-[#2f664c] transition-all cursor-pointer"
        >
          {resolvedTheme === 'dark' ? (
            <Sun className="w-4 h-4 text-amber-400 animate-in spin-in-180 duration-300" />
          ) : (
            <Moon className="w-4 h-4 text-slate-600 animate-in spin-in-180 duration-300" />
          )}
        </button>

        {/* Notification Icon - Navigates directly to dedicated /notifications page with zero dropdown/popup */}
        <button
          type="button"
          onClick={() => navigate('/notifications')}
          aria-label={`Notifications${unreadCount > 0 ? ` (${unreadCount} unread)` : ''}`}
          className={`relative rounded-lg p-2 transition-all cursor-pointer ${
            location.pathname.startsWith('/notifications')
              ? 'bg-[#eef1eb] text-[#234d39] ring-1 ring-[#234d39]/20'
              : 'text-slate-500 hover:bg-[#eef1eb] hover:text-[#234d39]'
          }`}
        >
          <Bell className="w-4 h-4" />
          {unreadCount > 0 && (
            <span
              className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#234d39] text-white text-[10px] font-bold flex items-center justify-center ring-2 ring-white shadow-xs"
              title={`${unreadCount} unread`}
            >
              {unreadCount > 99 ? '99+' : unreadCount}
            </span>
          )}
        </button>

        <div className="h-4 w-px bg-slate-200 mx-1 hidden sm:block" />

        {/* Admin profile avatar and dropdown indicator */}
        <Dropdown
          trigger={
            <button
              type="button"
              className="flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 hover:bg-[#dbe3dc]/30 transition-colors cursor-pointer text-left border border-transparent hover:border-[#b7c9bd]/40"
            >
              <Avatar
                size="sm"
                name={user?.displayName || user?.email || 'Admin'}
                className="bg-gradient-to-tr from-[#234d39] to-[#2f664c] text-white font-medium shadow-xs"
              />
              <div className="hidden text-left md:block">
                <span className="block text-xs font-semibold text-slate-800 leading-tight">
                  {user?.displayName || 'System Admin'}
                </span>
                <span className="block text-[11px] text-slate-400">
                  {user?.email || 'admin@collaborators.org'}
                </span>
              </div>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
            </button>
          }
          items={profileMenu}
        />
      </div>
    </header>
  );
};
