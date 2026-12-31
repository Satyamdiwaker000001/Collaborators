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
        'bg-[#111111] text-white hover:bg-[#27272a] dark:bg-white dark:text-[#0a0a0a] dark:hover:bg-[#e5e5e5] border border-transparent shadow-xs',
      secondary:
        'bg-[#f2f2f0] text-[#111111] hover:bg-[#e8e8e4] dark:bg-[#1f1f1f] dark:text-[#f5f5f5] dark:hover:bg-[#2a2a2a] border border-black/[0.04] dark:border-[#333333]',
      outline:
        'border border-black/[0.1] dark:border-[#333333] bg-white dark:bg-[#141414] text-[#111111] dark:text-[#f5f5f5] hover:bg-[#f7f7f5] dark:hover:bg-[#1f1f1f] dark:hover:border-[#525252] shadow-[0_1px_2px_rgba(17,17,17,0.03)]',
      ghost:
        'text-[#6b6b66] dark:text-[#a3a3a3] hover:bg-[#f2f2f0] dark:hover:bg-[#1f1f1f] hover:text-[#111111] dark:hover:text-white border border-transparent',
      danger:
        'bg-rose-600 text-white hover:bg-rose-700 dark:bg-rose-600 dark:hover:bg-rose-500 border border-transparent shadow-xs',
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
