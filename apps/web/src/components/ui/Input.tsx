import React from 'react';
import { cn } from '@/lib/utils';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  helperText?: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, label, error, helperText, leftIcon, rightIcon, id, ...props }, ref) => {
    const inputId = id || props.name;

    return (
      <div className="w-full space-y-1.5">
        {label && (
          <label
            htmlFor={inputId}
            className="block text-xs font-medium text-[#111111] dark:text-stone-200 select-none pl-1"
          >
            {label}
            {props.required && <span className="text-rose-500 ml-0.5">*</span>}
          </label>
        )}
        <div className="relative flex items-center">
          {leftIcon && (
            <div className="absolute left-3.5 flex items-center pointer-events-none text-[#6b6b66] dark:text-zinc-400">
              {leftIcon}
            </div>
          )}
          <input
            ref={ref}
            id={inputId}
            className={cn(
              'flex h-10 w-full rounded-full border border-black/[0.06] dark:border-white/[0.1] bg-[#f7f7f5] dark:bg-white/[0.04] px-4 py-2 text-sm text-[#111111] dark:text-stone-100 placeholder:text-[#8c8c85] dark:placeholder:text-zinc-500 focus:bg-white dark:focus:bg-[#18181c] focus:outline-none focus:ring-2 focus:ring-[#111111]/15 dark:focus:ring-emerald-400/20 focus:border-[#111111]/40 dark:focus:border-emerald-400/45 transition-all disabled:cursor-not-allowed disabled:opacity-50',
              leftIcon && 'pl-10',
              rightIcon && 'pr-10',
              error && 'border-rose-400 dark:border-rose-500/70 focus:border-rose-500 focus:ring-rose-500/20 text-rose-900 dark:text-rose-200 placeholder:text-rose-300',
              className,
            )}
            {...props}
          />
          {rightIcon && (
            <div className="absolute right-3.5 flex items-center pointer-events-none text-[#6b6b66] dark:text-zinc-400">
              {rightIcon}
            </div>
          )}
        </div>
        {error && <p className="text-xs text-rose-600 dark:text-rose-400 font-medium pl-1 tracking-tight">{error}</p>}
        {helperText && !error && <p className="text-xs text-[#6b6b66] dark:text-zinc-400 pl-1">{helperText}</p>}
      </div>
    );
  },
);

Input.displayName = 'Input';
