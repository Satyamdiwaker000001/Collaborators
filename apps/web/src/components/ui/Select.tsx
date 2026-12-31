import React from 'react';
import { cn } from '@/lib/utils';
import { ChevronDown } from 'lucide-react';

export interface SelectOption {
  label: string;
  value: string;
}

export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  options: SelectOption[];
  error?: string;
  placeholder?: string;
}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, label, options, error, placeholder, id, ...props }, ref) => {
    const selectId = id || props.name;

    return (
      <div className="w-full space-y-1.5">
        {label && (
          <label
            htmlFor={selectId}
            className="block text-xs font-medium text-[#111111] dark:text-stone-200 select-none pl-1"
          >
            {label}
            {props.required && <span className="text-rose-500 ml-0.5">*</span>}
          </label>
        )}
        <div className="relative">
          <select
            ref={ref}
            id={selectId}
            className={cn(
              'flex h-10 w-full appearance-none rounded-full border border-black/[0.06] dark:border-white/[0.1] bg-[#f7f7f5] dark:bg-white/[0.04] px-4 py-2 pr-9 text-sm text-[#111111] dark:text-stone-100 focus:bg-white dark:focus:bg-[#18181c] focus:outline-none focus:ring-2 focus:ring-[#111111]/15 dark:focus:ring-emerald-400/20 focus:border-[#111111]/40 dark:focus:border-emerald-400/45 transition-all disabled:cursor-not-allowed disabled:opacity-50',
              error && 'border-rose-400 dark:border-rose-500/70 focus:border-rose-500 focus:ring-rose-500/20',
              className,
            )}
            {...props}
          >
            {placeholder && (
              <option value="" disabled>
                {placeholder}
              </option>
            )}
            {options.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          <div className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-[#6b6b66] dark:text-zinc-400">
            <ChevronDown className="w-4 h-4" />
          </div>
        </div>
        {error && <p className="text-xs text-rose-600 dark:text-rose-400 font-medium pl-1 tracking-tight">{error}</p>}
      </div>
    );
  },
);

Select.displayName = 'Select';
