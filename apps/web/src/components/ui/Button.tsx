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
    // 8px-based standardized enterprise button hierarchy
    const baseStyles =
      'inline-flex items-center justify-center font-medium rounded-md transition-colors focus:outline-none focus:ring-2 focus:ring-offset-1 select-none disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none active:scale-[0.99]';

    const variants = {
      primary:
        'bg-[#234d39] text-white hover:bg-[#1a3b2c] active:bg-[#142d22] focus:ring-[#234d39] shadow-2xs border border-transparent',
      secondary:
        'bg-[#eef1eb] text-slate-800 hover:bg-[#e2e7dd] active:bg-[#d6ddd0] focus:ring-slate-400 border border-transparent',
      outline:
        'border border-slate-300 bg-white text-slate-700 hover:bg-[#fafaf9] hover:text-slate-900 active:bg-slate-100 focus:ring-[#234d39] shadow-2xs',
      ghost:
        'text-slate-600 hover:bg-[#eef1eb] hover:text-slate-900 active:bg-slate-200 focus:ring-slate-400 border border-transparent',
      danger:
        'bg-rose-600 text-white hover:bg-rose-700 active:bg-rose-800 focus:ring-rose-500 shadow-2xs border border-transparent',
    };

    const sizes = {
      sm: 'h-8 px-2.5 text-xs gap-1.5', // 32px
      md: 'h-9 px-3.5 text-sm gap-2',   // 36px (Standard enterprise form height)
      lg: 'h-10 px-4 text-sm gap-2',    // 40px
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
