import React from 'react';
import { cn } from '@/lib/utils';

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
  helperText?: string;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, label, error, helperText, id, rows = 3, ...props }, ref) => {
    const textareaId = id || props.name;

    return (
      <div className="w-full space-y-1.5">
        {label && (
          <label
            htmlFor={textareaId}
            className="block text-xs font-medium text-[#111111] dark:text-stone-200 select-none pl-1"
          >
            {label}
          </label>
        )}
        <textarea
          ref={ref}
          id={textareaId}
          rows={rows}
          className={cn(
            'flex w-full rounded-2xl border border-black/[0.06] dark:border-white/[0.1] bg-[#f7f7f5] dark:bg-white/[0.04] px-4 py-3 text-sm text-[#111111] dark:text-stone-100 placeholder:text-[#8c8c85] dark:placeholder:text-zinc-500 focus:bg-white dark:focus:bg-[#18181c] focus:outline-none focus:ring-2 focus:ring-[#111111]/15 dark:focus:ring-emerald-400/20 focus:border-[#111111]/40 dark:focus:border-emerald-400/45 transition-all disabled:cursor-not-allowed disabled:opacity-50',
            error && 'border-rose-400 dark:border-rose-500/70 focus:border-rose-500 focus:ring-rose-500/20',
            className,
          )}
          {...props}
        />
        {error && <p className="text-xs text-rose-600 dark:text-rose-400 font-medium pl-1">{error}</p>}
        {helperText && !error && <p className="text-xs text-[#6b6b66] dark:text-zinc-400 pl-1">{helperText}</p>}
      </div>
    );
  },
);

Textarea.displayName = 'Textarea';
