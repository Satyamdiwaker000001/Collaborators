import React from 'react';
import { cn } from '@/lib/utils';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'default' | 'primary' | 'success' | 'warning' | 'danger' | 'outline' | 'info' | 'violet';
  size?: 'sm' | 'md';
}

export const Badge: React.FC<BadgeProps> = ({
  className,
  variant = 'default',
  size = 'sm',
  ...props
}) => {
  const variants = {
    default: 'bg-[#f2f2f0] text-[#3f3f3a] border-black/[0.06] dark:bg-white/10 dark:text-zinc-200 dark:border-white/10',
    primary: 'bg-[#111111] text-white border-transparent dark:bg-white dark:text-[#111111]',
    success: 'bg-[#ecfccb] text-[#3f6212] border-[#d9f99d] dark:bg-lime-400/15 dark:text-lime-300 dark:border-lime-400/20',
    warning: 'bg-[#fef3c7] text-[#b45309] border-[#fde68a] dark:bg-amber-400/15 dark:text-amber-300 dark:border-amber-400/20',
    danger: 'bg-[#ffe4e6] text-[#be123c] border-[#fecdd3] dark:bg-rose-400/15 dark:text-rose-300 dark:border-rose-400/20',
    info: 'bg-[#dbeafe] text-[#1d4ed8] border-[#bfdbfe] dark:bg-blue-400/15 dark:text-blue-300 dark:border-blue-400/20',
    violet: 'bg-[#ede9fe] text-[#6d28d9] border-[#ddd6fe] dark:bg-violet-400/15 dark:text-violet-300 dark:border-violet-400/20',
    outline: 'bg-transparent text-[#6b6b66] border-black/[0.12] dark:text-zinc-300 dark:border-white/15',
  };

  const sizes = {
    sm: 'px-2.5 py-0.5 text-[11px] leading-tight font-medium',
    md: 'px-3 py-1 text-xs leading-tight font-medium',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full border select-none tracking-[-0.01em] whitespace-nowrap',
        variants[variant],
        sizes[size],
        className,
      )}
      {...props}
    />
  );
};
