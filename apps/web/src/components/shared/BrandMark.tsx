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
      ? 'h-7 w-7 rounded-[7px]'
      : size === 'lg'
      ? 'h-10 w-10 rounded-[10px]'
      : 'h-8 w-8 rounded-[8px]';

  const svgSize = size === 'sm' ? 16 : size === 'lg' ? 22 : 18;
  const wordSize = size === 'sm' ? 'text-[15px]' : size === 'lg' ? 'text-[20px]' : 'text-[16px]';

  return (
    <span className={cn('inline-flex items-center gap-2.5 select-none', className)}>
      {/* Monochrome interlocking architectural mark — pure 24x24 geometric grid */}
      <span
        className={cn(
          'inline-flex items-center justify-center bg-[#111111] text-white shrink-0',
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
          {/* Left interlocking half-frame */}
          <path
            d="M4 5H13.5V9H8V15H13.5V19H4V5Z"
            fill="currentColor"
          />
          {/* Right offset interlocking counterweight */}
          <path
            d="M20 5H15.5V9H16V15H15.5V19H20V5Z"
            fill="currentColor"
            fillOpacity="0.42"
          />
          {/* Central shared join bar */}
          <rect x="10.5" y="10.5" width="7" height="3" fill="currentColor" />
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
            Collaborators
          </span>
          {subtitle && (
            <span className="text-[10px] font-medium text-[#73736e] tracking-[0.01em] mt-[3px]">
              {subtitle}
            </span>
          )}
        </span>
      )}
    </span>
  );
};
