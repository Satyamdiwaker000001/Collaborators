import React from 'react';
import { LucideIcon, Calendar } from 'lucide-react';
import { Link } from 'react-router-dom';

interface PrimaryAction {
  label: string;
  href?: string;
  onClick?: () => void;
  icon?: LucideIcon;
}

interface DashboardHeaderProps {
  userName?: string;
  role: 'ADMIN' | 'MENTOR' | 'DEVELOPER';
  title?: string;
  subtitle?: string;
  primaryAction?: PrimaryAction;
}

export const DashboardHeader: React.FC<DashboardHeaderProps> = ({
  userName,
  role,
  title,
  subtitle,
  primaryAction,
}) => {
  const currentDate = new Date().toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  // Role-aware contextual greeting and description
  const roleDisplay = role.charAt(0) + role.slice(1).toLowerCase();
  const greeting = userName ? `Welcome back, ${userName}` : `Welcome to Collaborators`;

  const defaultSubtitle =
    role === 'ADMIN'
      ? 'Organization-wide operations, active projects, and oversight center'
      : role === 'MENTOR'
        ? 'Assigned teams, project delivery tracking, and reviews'
        : 'Your personal workspace, assigned tasks, and active deliverables';

  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-2 border-b border-[#caf0f8]/50">
      <div className="space-y-1">
        <div className="flex items-center gap-2">
          <h1 className="text-xl sm:text-2xl font-black tracking-tight text-slate-900">
            {title || greeting}
          </h1>
          <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold bg-[#caf0f8] text-[#0077b6] uppercase tracking-wider">
            {roleDisplay}
          </span>
        </div>
        <p className="text-xs text-slate-500 font-medium max-w-2xl">
          {subtitle || defaultSubtitle}
        </p>
      </div>

      <div className="flex items-center gap-3 self-start sm:self-auto shrink-0">
        <div className="flex items-center gap-1.5 text-xs text-slate-500 font-medium bg-white/70 px-3 py-1.5 rounded-xl border border-[#caf0f8]/70 shadow-2xs">
          <Calendar className="w-3.5 h-3.5 text-[#0077b6]" />
          <span>{currentDate}</span>
        </div>

        {primaryAction &&
          (primaryAction.href ? (
            <Link
              to={primaryAction.href}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl clay-btn-primary text-xs font-bold transition-all shadow-xs"
            >
              {primaryAction.icon && <primaryAction.icon className="w-3.5 h-3.5" />}
              <span>{primaryAction.label}</span>
            </Link>
          ) : (
            <button
              onClick={primaryAction.onClick}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl clay-btn-primary text-xs font-bold transition-all shadow-xs"
            >
              {primaryAction.icon && <primaryAction.icon className="w-3.5 h-3.5" />}
              <span>{primaryAction.label}</span>
            </button>
          ))}
      </div>
    </div>
  );
};
