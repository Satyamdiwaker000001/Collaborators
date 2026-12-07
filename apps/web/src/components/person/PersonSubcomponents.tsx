import React, { useState } from 'react';
import { Badge } from '@/components/ui/Badge';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { MoreHorizontal, ChevronDown, ChevronUp } from 'lucide-react';
import type { PersonActionItem } from './types';

// =====================================================================
// 1. PersonAvatar
// =====================================================================
interface PersonAvatarProps {
  name: string;
  avatarUrl?: string | null;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}

export const PersonAvatar: React.FC<PersonAvatarProps> = ({
  name,
  avatarUrl,
  className = '',
  size = 'md',
}) => {
  return (
    <Avatar
      name={name}
      src={avatarUrl || undefined}
      size={size}
      className={`border border-slate-200 shadow-2xs shrink-0 ${className}`}
    />
  );
};

// =====================================================================
// 2. PersonIdentity
// =====================================================================
interface PersonIdentityProps {
  name: string;
  email: string;
  avatarUrl?: string | null;
  subtext?: string;
}

export const PersonIdentity: React.FC<PersonIdentityProps> = ({
  name,
  email,
  avatarUrl,
  subtext,
}) => {
  return (
    <div className="flex items-center gap-3 min-w-0">
      <PersonAvatar name={name} avatarUrl={avatarUrl} size="md" />
      <div className="flex flex-col min-w-0">
        <span className="text-sm font-bold text-slate-900 leading-tight truncate">
          {name}
        </span>
        <span className="text-xs text-slate-500 font-medium truncate mt-0.5">
          {email}
        </span>
        {subtext && (
          <span className="text-[11px] text-[#234d39] font-semibold truncate mt-0.5">
            {subtext}
          </span>
        )}
      </div>
    </div>
  );
};

// =====================================================================
// 3. PersonStatus & Badges
// =====================================================================
interface PersonStatusProps {
  primaryBadge: {
    label: string;
    variant: 'primary' | 'warning' | 'success' | 'danger' | 'default' | 'outline';
  };
  statusBadge: {
    label: string;
    variant: 'primary' | 'warning' | 'success' | 'danger' | 'default' | 'outline';
  };
  className?: string;
}

export const PersonStatus: React.FC<PersonStatusProps> = ({
  primaryBadge,
  statusBadge,
  className = '',
}) => {
  return (
    <div className={`flex items-center gap-2 flex-wrap ${className}`}>
      <Badge variant={primaryBadge.variant}>
        {primaryBadge.label}
      </Badge>
      <Badge variant={statusBadge.variant}>
        {statusBadge.label}
      </Badge>
    </div>
  );
};

// =====================================================================
// 4. PersonMetadata
// =====================================================================
interface PersonMetadataProps {
  items: Array<{
    label: string;
    value: string | number;
    icon?: React.ReactNode;
  }>;
  className?: string;
}

export const PersonMetadata: React.FC<PersonMetadataProps> = ({
  items,
  className = '',
}) => {
  return (
    <div className={`flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-slate-600 ${className}`}>
      {items.map((item, idx) => (
        <div key={idx} className="flex items-center gap-1.5 min-w-0">
          {item.icon && <span className="text-slate-400 shrink-0">{item.icon}</span>}
          <span className="text-slate-400 font-medium">{item.label}:</span>
          <span className="font-semibold text-slate-800 truncate">{item.value}</span>
        </div>
      ))}
    </div>
  );
};

// =====================================================================
// 5. PersonSkills
// =====================================================================
interface PersonSkillsProps {
  skills?: Array<{
    name: string;
    proficiency?: string;
  }>;
  maxVisible?: number;
  className?: string;
}

export const PersonSkills: React.FC<PersonSkillsProps> = ({
  skills = [],
  maxVisible = 3,
  className = '',
}) => {
  const [showAll, setShowAll] = useState(false);

  if (!skills || skills.length === 0) {
    return null;
  }

  const visibleSkills = showAll ? skills : skills.slice(0, maxVisible);
  const remainingCount = skills.length - maxVisible;

  return (
    <div className={`flex items-center gap-1.5 flex-wrap ${className}`}>
      {visibleSkills.map((s, idx) => (
        <span
          key={idx}
          className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold bg-[#dbe3dc]/60 text-[#234d39] border border-[#dbe3dc]"
        >
          {s.name}
        </span>
      ))}
      {!showAll && remainingCount > 0 && (
        <button
          type="button"
          onClick={() => setShowAll(true)}
          className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] font-bold text-slate-500 hover:text-slate-800 bg-slate-100 hover:bg-slate-200 transition-colors"
        >
          <span>+{remainingCount}</span>
          <ChevronDown className="w-2.5 h-2.5" />
        </button>
      )}
      {showAll && skills.length > maxVisible && (
        <button
          type="button"
          onClick={() => setShowAll(false)}
          className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] font-bold text-slate-500 hover:text-slate-800 bg-slate-100 transition-colors"
        >
          <span>less</span>
          <ChevronUp className="w-2.5 h-2.5" />
        </button>
      )}
    </div>
  );
};

// =====================================================================
// 6. PersonActions
// =====================================================================
interface PersonActionsProps {
  actions: PersonActionItem[];
}

export const PersonActions: React.FC<PersonActionsProps> = ({ actions }) => {
  const [isOpen, setIsOpen] = useState(false);

  if (!actions || actions.length === 0) {
    return null;
  }

  // If exactly 1 action, show as direct button
  if (actions.length === 1) {
    const act = actions[0]!;
    return (
      <Button
        variant={act.variant === 'primary' ? 'primary' : 'secondary'}
        size="sm"
        onClick={act.onClick}
        className="h-8 text-xs font-semibold px-3"
      >
        {act.icon && <span className="mr-1.5">{act.icon}</span>}
        <span>{act.label}</span>
      </Button>
    );
  }

  // Multi-actions dropdown
  return (
    <div className="relative inline-block text-left">
      <Button
        variant="ghost"
        size="sm"
        className="h-8 w-8 p-0 rounded-lg hover:bg-slate-100"
        onClick={() => setIsOpen(!isOpen)}
        aria-label="Actions"
      >
        <MoreHorizontal className="h-4 w-4 text-slate-600" />
      </Button>

      {isOpen && (
        <>
          <div className="fixed inset-0 z-20" onClick={() => setIsOpen(false)} />
          <div className="absolute right-0 z-30 mt-1 w-48 rounded-xl border border-slate-200 bg-white py-1.5 shadow-lg ring-1 ring-black/5 animate-in fade-in-50 zoom-in-95 text-left">
            {actions.map((act) => (
              <button
                key={act.id}
                type="button"
                className={`flex w-full items-center gap-2 px-3.5 py-2 text-xs font-semibold transition-colors ${
                  act.variant === 'danger'
                    ? 'text-rose-600 hover:bg-rose-50'
                    : 'text-slate-700 hover:bg-slate-50'
                }`}
                onClick={() => {
                  setIsOpen(false);
                  act.onClick();
                }}
              >
                {act.icon && <span className="shrink-0">{act.icon}</span>}
                <span>{act.label}</span>
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
};
