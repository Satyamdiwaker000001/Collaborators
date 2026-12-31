import React from 'react';
import { cn } from '@/lib/utils';

export const Table = React.forwardRef<HTMLTableElement, React.HTMLAttributes<HTMLTableElement>>(
  ({ className, ...props }, ref) => (
    <div className="relative w-full overflow-x-auto rounded-3xl border border-black/[0.05] dark:border-white/[0.09] bg-white dark:bg-[#121215] shadow-[0_2px_12px_-4px_rgba(17,17,17,0.04)] dark:shadow-[0_16px_40px_-16px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,255,255,0.04)]">
      <table ref={ref} className={cn('w-full text-left text-sm border-collapse', className)} {...props} />
    </div>
  ),
);
Table.displayName = 'Table';

export const TableHeader = React.forwardRef<HTMLTableSectionElement, React.HTMLAttributes<HTMLTableSectionElement>>(
  ({ className, ...props }, ref) => (
    <thead
      ref={ref}
      className={cn(
        'bg-[#f7f7f5]/80 dark:bg-white/[0.03] border-b border-black/[0.06] dark:border-white/[0.08] text-[11px] font-medium text-[#6b6b66] dark:text-zinc-400 uppercase tracking-wider',
        className,
      )}
      {...props}
    />
  ),
);
TableHeader.displayName = 'TableHeader';

export const TableBody = React.forwardRef<HTMLTableSectionElement, React.HTMLAttributes<HTMLTableSectionElement>>(
  ({ className, ...props }, ref) => (
    <tbody
      ref={ref}
      className={cn('divide-y divide-black/[0.05] dark:divide-white/[0.06] bg-white dark:bg-transparent', className)}
      {...props}
    />
  ),
);
TableBody.displayName = 'TableBody';

export const TableRow = React.forwardRef<HTMLTableRowElement, React.HTMLAttributes<HTMLTableRowElement>>(
  ({ className, ...props }, ref) => (
    <tr
      ref={ref}
      className={cn('transition-colors hover:bg-[#f7f7f5]/80 dark:hover:bg-white/[0.03]', className)}
      {...props}
    />
  ),
);
TableRow.displayName = 'TableRow';

export const TableHead = React.forwardRef<HTMLTableCellElement, React.ThHTMLAttributes<HTMLTableCellElement>>(
  ({ className, ...props }, ref) => (
    <th
      ref={ref}
      className={cn('h-11 px-5 text-left align-middle font-medium text-[#6b6b66] dark:text-zinc-400 select-none text-[11px] whitespace-nowrap', className)}
      {...props}
    />
  ),
);
TableHead.displayName = 'TableHead';

export const TableCell = React.forwardRef<HTMLTableCellElement, React.TdHTMLAttributes<HTMLTableCellElement>>(
  ({ className, ...props }, ref) => (
    <td ref={ref} className={cn('px-5 py-3.5 align-middle text-[#111111] dark:text-stone-200 text-sm', className)} {...props} />
  ),
);
TableCell.displayName = 'TableCell';
