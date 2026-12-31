import React from 'react';
import { cn } from '@/lib/utils';

interface BrandMarkProps {
  size?: 'sm' | 'md' | 'lg';
  showWordmark?: boolean;
  subtitle?: string;
  className?: string;
}

export const BrandMark: React.FC<BrandMarkProps> = ({
  size = 'md',
  showWordmark = true,
  subtitle,
  className,
}) => {
  const iconBox =
    size === 'sm'
      ? 'h-7 w-7'
      : size === 'lg'
      ? 'h-10 w-10'
      : 'h-8 w-8';

  const wordSize = size === 'sm' ? 'text-[15px]' : size === 'lg' ? 'text-[20px]' : 'text-[16px]';

  return (
    <span className={cn('inline-flex items-center gap-2.5 select-none', className)}>
      {/* Light mode logo */}
      <img
        src="/logo-light.svg"
        alt="Collaborators"
        className={cn('block dark:hidden shrink-0', iconBox)}
      />
      {/* Dark mode logo */}
      <img
        src="/logo-dark.svg"
        alt="Collaborators"
        className={cn('hidden dark:block shrink-0', iconBox)}
      />

      {showWordmark && (
        <span className="flex flex-col leading-none">
          <span
            className={cn(
              'font-semibold tracking-[-0.035em] text-[#111111] dark:text-white transition-colors duration-200',
              wordSize,
            )}
          >
            Collaborators
          </span>
          {subtitle && (
            <span className="text-[10px] font-medium text-[#73736e] dark:text-[#a3a3a3] tracking-[0.01em] mt-[3px] transition-colors duration-200">
              {subtitle}
            </span>
          )}
        </span>
      )}
    </span>
  );
};
