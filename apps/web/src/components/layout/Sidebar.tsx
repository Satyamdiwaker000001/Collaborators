import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  UserPlus,
  CheckSquare,
  Users2,
  Users,
  Trophy,
  BarChart3,
  Bell,
  FolderKanban,
  Target,
  X,
} from 'lucide-react';
import { cn } from '@/lib/utils';

export interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
}

export const adminNavItems: NavItem[] = [
  {
    label: 'Dashboard',
    href: '/dashboard',
    icon: LayoutDashboard,
  },
  {
    label: 'Recruitment',
    href: '/recruitment',
    icon: UserPlus,
  },
  {
    label: 'Tasks',
    href: '/tasks',
    icon: CheckSquare,
  },
  {
    label: 'Teams',
    href: '/teams',
    icon: Users2,
  },
  {
    label: 'Tracker',
    href: '/tracker',
    icon: Target,
  },
  {
    label: 'Members',
    href: '/members',
    icon: Users,
  },
  {
    label: 'Leaderboard',
    href: '/leaderboard',
    icon: Trophy,
  },
  {
    label: 'Analytics',
    href: '/analytics',
    icon: BarChart3,
  },
  {
    label: 'Notice',
    href: '/notice',
    icon: Bell,
  },
];

export const mentorNavItems: NavItem[] = [
  { label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
  { label: 'Projects', href: '/projects', icon: FolderKanban },
  { label: 'Tasks', href: '/tasks', icon: CheckSquare },
  { label: 'Teams', href: '/teams', icon: Users2 },
  { label: 'Tracker', href: '/tracker', icon: Target },
  { label: 'Analytics', href: '/analytics', icon: BarChart3 },
  { label: 'Leaderboard', href: '/leaderboard', icon: Trophy },
  { label: 'Notice', href: '/notice', icon: Bell },
];

export const developerNavItems: NavItem[] = [
  { label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
  { label: 'Projects', href: '/projects', icon: FolderKanban },
  { label: 'Tasks', href: '/tasks', icon: CheckSquare },
  { label: 'Teams', href: '/teams', icon: Users2 },
  { label: 'Tracker', href: '/tracker', icon: Target },
  { label: 'Leaderboard', href: '/leaderboard', icon: Trophy },
  { label: 'Notice', href: '/notice', icon: Bell },
];

interface SidebarProps {
  currentRole?: string;
  isOpen: boolean;
  onClose: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ currentRole, isOpen, onClose }) => {
  const normalizedRole = currentRole?.toUpperCase();
  const navItems =
    normalizedRole === 'ADMIN'
      ? adminNavItems
      : normalizedRole === 'MENTOR'
        ? mentorNavItems
        : developerNavItems;
  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/20 backdrop-blur-xs lg:hidden"
          onClick={onClose}
        />
      )}

      {/* Fixed Left Sidebar Container with Clean Modern Light/Dark Theme */}
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 flex w-60 flex-col bg-[#f2f2f0] dark:bg-[#0e0e10] text-[#111111] dark:text-stone-100 transition-all lg:static lg:translate-x-0 shrink-0 select-none overflow-hidden border-r border-black/[0.06] dark:border-white/10',
          isOpen ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        {/* Brand Header */}
        <div className="flex h-16 items-center justify-between px-5 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#111111] dark:bg-white text-white dark:text-[#111111] font-bold text-sm shadow-xs">
              C
            </div>
            <span className="font-semibold tracking-tight text-[#111111] dark:text-white text-sm">
              Collaborators
            </span>
          </div>
          <button
            onClick={onClose}
            className="rounded-full p-1.5 text-stone-500 hover:bg-white dark:hover:bg-white/10 hover:text-[#111111] dark:hover:text-white lg:hidden transition-colors"
            aria-label="Close sidebar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Items */}
        <nav className="flex-1 overflow-y-auto no-scrollbar px-3 py-2 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.href}
                to={item.href}
                onClick={onClose}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-3 rounded-full px-3.5 py-2.5 text-xs font-medium transition-all duration-150',
                    isActive
                      ? 'bg-[#111111] dark:bg-white text-white dark:text-[#111111] font-semibold shadow-sm'
                      : 'text-[#6b6b66] dark:text-zinc-400 hover:bg-white dark:hover:bg-white/[0.06] hover:text-[#111111] dark:hover:text-white',
                  )
                }
              >
                <Icon className="w-4 h-4 shrink-0 text-current" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </aside>
    </>
  );
};
