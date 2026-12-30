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
      ? 'h-8 w-8 rounded-[10px]'
      : size === 'lg'
      ? 'h-11 w-11 rounded-[14px]'
      : 'h-9 w-9 rounded-[12px]';

  const svgSize = size === 'sm' ? 16 : size === 'lg' ? 22 : 18;
  const wordSize = size === 'sm' ? 'text-[15px]' : size === 'lg' ? 'text-xl' : 'text-[17px]';

  return (
    <span className={cn('inline-flex items-center gap-2.5 select-none', className)}>
      <span
        className={cn(
          'relative inline-flex items-center justify-center bg-[#111111] text-white shadow-[0_4px_12px_-4px_rgba(17,17,17,0.35)] shrink-0',
          iconBox,
        )}
      >
        <svg
          width={svgSize}
          height={svgSize}
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <path
            d="M6.5 5V19"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <path
            d="M17.5 5.5L9.5 12L17.5 18.5"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="17.5" cy="12" r="2.2" fill="#7ad87c" />
        </svg>
      </span>

      {showWordmark && (
        <span className="flex flex-col leading-none">
          <span
            className={cn(
              'font-semibold tracking-[-0.035em] text-[#111111]',
              wordSize,
            )}
          >
            korsa
          </span>
          {subtitle && (
            <span className="text-[10px] font-medium text-[#8c8c85] tracking-[0.02em] mt-0.5">
              {subtitle}
            </span>
          )}
        </span>
      )}
    </span>
  );
};
