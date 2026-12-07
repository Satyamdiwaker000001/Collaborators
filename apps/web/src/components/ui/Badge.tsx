import React from 'react';
import { cn } from '@/lib/utils';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'default' | 'primary' | 'success' | 'warning' | 'danger' | 'outline';
  size?: 'sm' | 'md';
}

export const Badge: React.FC<BadgeProps> = ({
  className,
  variant = 'default',
  size = 'sm',
  ...props
}) => {
  const variants = {
    default: 'bg-[#eef1eb] text-[#3a4a41] border-[#dbe3dc]',
    primary: 'bg-[#eef1eb] text-[#234d39] border-[#b7c9bd]',
    success: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    warning: 'bg-amber-50 text-amber-800 border-amber-200',
    danger: 'bg-rose-50 text-rose-700 border-rose-200',
    outline: 'bg-transparent text-slate-600 border-slate-300',
  };

  const sizes = {
    sm: 'px-2 py-0.5 text-[11px] leading-tight font-medium',
    md: 'px-2.5 py-1 text-xs leading-tight font-medium',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded border select-none tracking-tight',
        variants[variant],
        sizes[size],
        className,
      )}
      {...props}
    />
  );
};
