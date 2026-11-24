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

interface SidebarProps {
  currentRole?: string;
  isOpen: boolean;
  onClose: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ isOpen, onClose }) => {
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
          'fixed inset-y-0 left-0 z-50 flex w-60 flex-col bg-white/95 dark:bg-slate-900/95 backdrop-blur-md text-slate-800 dark:text-slate-100 transition-all lg:static lg:translate-x-0 shrink-0 select-none overflow-hidden border-r border-[#90e0ef]/60 dark:border-slate-800 shadow-xs',
          isOpen ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        {/* Brand Header */}
        <div className="flex h-16 items-center justify-between px-6 border-b border-[#caf0f8] dark:border-slate-800 shrink-0 bg-[#caf0f8]/20 dark:bg-slate-800/40">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-tr from-[#0077b6] to-[#00b4d8] text-white font-black text-xs shadow-md shadow-[#0077b6]/20 border border-white dark:border-slate-700">
              C
            </div>
            <span className="font-extrabold tracking-tight text-slate-900 dark:text-white text-sm uppercase">
              COLLABORATORS
            </span>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-[#caf0f8]/60 dark:hover:bg-slate-800 hover:text-[#0077b6] dark:hover:text-[#38bdf8] lg:hidden transition-colors"
            aria-label="Close sidebar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Items (Exactly 8 Items) */}
        <nav className="flex-1 overflow-y-auto no-scrollbar px-3 py-4 space-y-1.5">
          {adminNavItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.href}
                to={item.href}
                onClick={onClose}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-3 rounded-xl px-3 py-2 text-xs font-semibold transition-all duration-150',
                    isActive
                      ? 'clay-sidebar-active'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-[#caf0f8]/50 dark:hover:bg-slate-800/70 hover:text-[#0077b6] dark:hover:text-[#38bdf8]',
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
