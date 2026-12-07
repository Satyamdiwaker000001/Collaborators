import React from 'react';
import { cn } from '@/lib/utils';

export interface SectionContainerProps {
  title?: string;
  subtitle?: string;
  icon?: React.ReactNode;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  fixedHeight?: boolean;
}

export const SectionContainer: React.FC<SectionContainerProps> = ({
  title,
  subtitle,
  icon,
  action,
  children,
  className,
  fixedHeight = true,
}) => {
  return (
    <div
      className={cn(
        'glass-surface rounded-2xl p-6 shadow-xs flex flex-col justify-between border border-[#dbe3dc]',
        fixedHeight && 'h-[300px]',
        className
      )}
    >
      <div>
        {(title || action) && (
          <div className="flex items-center justify-between pb-3 border-b border-[#dbe3dc]/70">
            <div className="flex items-center gap-2">
              {icon}
              {title && <h3 className="text-sm font-semibold text-[#141c18]">{title}</h3>}
            </div>
            {action || (subtitle && (
              <span className="text-xs font-medium text-[#526058]">{subtitle}</span>
            ))}
          </div>
        )}
        <div className="mt-2">{children}</div>
      </div>
    </div>
  );
};
