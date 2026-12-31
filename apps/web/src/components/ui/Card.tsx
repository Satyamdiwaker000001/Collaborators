import React from 'react';
import { cn } from '@/lib/utils';

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  hover?: boolean;
}

export const Card = React.forwardRef<HTMLDivElement, CardProps>(
  ({ className, hover = false, ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={cn(
          'rounded-3xl border border-black/[0.05] dark:border-[#262626] bg-white dark:bg-[#141414] p-6 text-[#111111] dark:text-[#f5f5f5] shadow-[0_2px_12px_-4px_rgba(17,17,17,0.05)] dark:shadow-[0_12px_32px_-14px_rgba(0,0,0,0.85)] transition-all duration-200',
          hover &&
            'cursor-pointer hover:-translate-y-0.5 hover:border-black/[0.12] dark:hover:border-[#404040] hover:shadow-[0_10px_28px_-10px_rgba(17,17,17,0.1)] dark:hover:shadow-[0_16px_38px_-14px_rgba(0,0,0,0.92)]',
          className,
        )}
        {...props}
      />
    );
  },
);

Card.displayName = 'Card';

export const CardHeader: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({ className, ...props }) => (
  <div className={cn('mb-4 flex flex-col space-y-1', className)} {...props} />
);

export const CardTitle: React.FC<React.HTMLAttributes<HTMLHeadingElement>> = ({ className, ...props }) => (
  <h3
    className={cn(
      'text-base font-medium leading-tight tracking-[-0.02em] text-[#111111] dark:text-stone-100',
      className,
    )}
    {...props}
  />
);

export const CardDescription: React.FC<React.HTMLAttributes<HTMLParagraphElement>> = ({ className, ...props }) => (
  <p className={cn('text-xs text-[#6b6b66] dark:text-zinc-400 leading-relaxed', className)} {...props} />
);

export const CardContent: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({ className, ...props }) => (
  <div className={cn('', className)} {...props} />
);

export const CardFooter: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({ className, ...props }) => (
  <div
    className={cn('mt-4 flex items-center pt-4 border-t border-black/[0.06] dark:border-white/10', className)}
    {...props}
  />
);
