import React from 'react';
import { cn } from '@/lib/utils';
import { Loader2 } from 'lucide-react';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  isLoading?: boolean;
  icon?: React.ReactNode;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = 'primary',
      size = 'md',
      isLoading = false,
      disabled,
      icon,
      children,
      ...props
    },
    ref,
  ) => {
    const baseStyles =
      'inline-flex items-center justify-center font-medium rounded-full transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#111111]/30 dark:focus-visible:ring-white/30 focus-visible:ring-offset-1 focus-visible:ring-offset-transparent select-none disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none active:scale-[0.98] cursor-pointer';

    const variants = {
      primary:
        'bg-[#111111] text-white hover:bg-[#27272a] dark:bg-white dark:text-[#09090b] dark:hover:bg-stone-200 border border-transparent shadow-xs dark:shadow-[0_6px_20px_-6px_rgba(255,255,255,0.28)]',
      secondary:
        'bg-[#f2f2f0] text-[#111111] hover:bg-[#e8e8e4] dark:bg-white/[0.08] dark:text-stone-100 dark:hover:bg-white/[0.14] border border-black/[0.04] dark:border-white/[0.08]',
      outline:
        'border border-black/[0.1] dark:border-white/[0.14] bg-white dark:bg-[#121215] text-[#111111] dark:text-stone-100 hover:bg-[#f7f7f5] dark:hover:bg-white/[0.06] dark:hover:border-white/[0.24] shadow-[0_1px_2px_rgba(17,17,17,0.03)]',
      ghost:
        'text-[#6b6b66] dark:text-zinc-400 hover:bg-[#f2f2f0] dark:hover:bg-white/[0.08] hover:text-[#111111] dark:hover:text-white border border-transparent',
      danger:
        'bg-rose-600 text-white hover:bg-rose-700 dark:bg-rose-500/90 dark:hover:bg-rose-500 border border-transparent shadow-xs dark:shadow-[0_6px_20px_-6px_rgba(244,63,94,0.35)]',
    };

    const sizes = {
      sm: 'h-8 px-3.5 text-xs gap-1.5',
      md: 'h-9 px-4 text-sm gap-2',
      lg: 'h-11 px-6 text-sm gap-2',
    };

    return (
      <button
        ref={ref}
        disabled={disabled || isLoading}
        className={cn(baseStyles, variants[variant], sizes[size], className)}
        {...props}
      >
        {isLoading ? (
          <Loader2 className="w-4 h-4 animate-spin shrink-0 text-current" />
        ) : icon ? (
          <span className="shrink-0">{icon}</span>
        ) : null}
        {children}
      </button>
    );
  },
);

Button.displayName = 'Button';
