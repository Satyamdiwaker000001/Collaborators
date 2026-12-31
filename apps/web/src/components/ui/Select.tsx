import React, { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';
import { Check, ChevronDown } from 'lucide-react';

export interface SelectOption {
  label: string;
  value: string;
}

export interface SelectProps
  extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'onChange' | 'value'> {
  label?: string;
  options: SelectOption[];
  error?: string;
  placeholder?: string;
  value?: string | number | readonly string[];
  onChange?: (e: { target: { value: string; name?: string } }) => void;
  name?: string;
  required?: boolean;
}

export const Select = React.forwardRef<HTMLButtonElement, SelectProps>(
  (
    {
      className,
      label,
      options,
      error,
      placeholder = 'Select an option',
      id,
      name,
      value,
      onChange,
      disabled,
      required,
      ...props
    },
    ref,
  ) => {
    const [open, setOpen] = useState(false);
    const containerRef = useRef<HTMLDivElement>(null);
    const selectId = id || name;

    const currentValue = value === undefined || value === null ? '' : String(value);
    const selectedOption = options.find((opt) => opt.value === currentValue);

    useEffect(() => {
      if (!open) return;
      const handleOutside = (e: MouseEvent) => {
        if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
          setOpen(false);
        }
      };
      const handleEsc = (e: KeyboardEvent) => {
        if (e.key === 'Escape') setOpen(false);
      };
      document.addEventListener('mousedown', handleOutside);
      document.addEventListener('keydown', handleEsc);
      return () => {
        document.removeEventListener('mousedown', handleOutside);
        document.removeEventListener('keydown', handleEsc);
      };
    }, [open]);

    const handleSelect = (val: string) => {
      onChange?.({ target: { value: val, name } });
      setOpen(false);
    };

    return (
      <div ref={containerRef} className="w-full space-y-1.5 relative">
        {label && (
          <label
            htmlFor={selectId}
            className="block text-xs font-medium text-[#111111] dark:text-[#f5f5f5] select-none pl-1"
          >
            {label}
            {required && <span className="text-rose-500 ml-0.5">*</span>}
          </label>
        )}

        <button
          ref={ref}
          id={selectId}
          type="button"
          disabled={disabled}
          aria-haspopup="listbox"
          aria-expanded={open}
          onClick={() => !disabled && setOpen((prev) => !prev)}
          className={cn(
            'flex h-10 w-full items-center justify-between gap-2 rounded-full border border-black/[0.08] dark:border-[#2e2e2e] bg-[#f7f7f5] dark:bg-[#141414] px-4 text-left text-xs font-medium text-[#111111] dark:text-[#f5f5f5] hover:bg-white dark:hover:bg-[#1a1a1a] focus:outline-none focus:ring-2 focus:ring-[#111111]/15 dark:focus:ring-white/20 transition-all disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer',
            open && 'bg-white dark:bg-[#1a1a1a] border-[#111111]/30 dark:border-[#525252]',
            error && 'border-rose-400 dark:border-rose-500/70',
            className,
          )}
          {...props}
        >
          <span className={cn('truncate', !selectedOption && 'text-[#8c8c85] dark:text-[#737373]')}>
            {selectedOption ? selectedOption.label : placeholder}
          </span>
          <ChevronDown
            className={cn(
              'w-3.5 h-3.5 shrink-0 text-[#525252] dark:text-[#a3a3a3] transition-transform duration-150',
              open && 'rotate-180',
            )}
          />
        </button>

        {open && (
          <div
            role="listbox"
            className="absolute left-0 right-0 z-50 mt-1.5 min-w-[180px] rounded-2xl border border-black/[0.08] dark:border-[#2e2e2e] bg-white dark:bg-[#141414] p-1.5 shadow-[0_16px_40px_-12px_rgba(0,0,0,0.18)] dark:shadow-[0_20px_50px_-12px_rgba(0,0,0,0.9)] max-h-64 overflow-y-auto"
          >
            {options.map((opt) => {
              const isSelected = opt.value === currentValue;
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => handleSelect(opt.value)}
                  className={cn(
                    'flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs font-medium transition-colors cursor-pointer',
                    isSelected
                      ? 'bg-[#111111] dark:bg-white text-white dark:text-[#0a0a0a]'
                      : 'text-[#111111] dark:text-[#e5e5e5] hover:bg-[#f2f2f0] dark:hover:bg-[#222222]',
                  )}
                >
                  <span className="truncate">{opt.label}</span>
                  {isSelected && <Check className="w-3.5 h-3.5 shrink-0" />}
                </button>
              );
            })}
          </div>
        )}

        {error && (
          <p className="text-xs text-rose-600 dark:text-rose-400 font-medium pl-1 tracking-tight">
            {error}
          </p>
        )}
      </div>
    );
  },
);

Select.displayName = 'Select';
