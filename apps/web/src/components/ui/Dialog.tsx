import React, { useEffect } from 'react';
import { cn } from '@/lib/utils';
import { X } from 'lucide-react';

export interface DialogProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  className?: string;
}

export const Dialog: React.FC<DialogProps> = ({
  isOpen,
  onClose,
  title,
  description,
  children,
  className,
}) => {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.body.style.overflow = 'unset';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/40 dark:bg-black/65 backdrop-blur-xs transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Modal Container */}
      <div
        role="dialog"
        aria-modal="true"
        className={cn(
          'relative z-50 w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-3xl border border-black/[0.06] dark:border-slate-400/[0.18] bg-white dark:bg-[#11182c] p-6 sm:p-7 text-[#111111] dark:text-slate-100 shadow-[0_24px_60px_-16px_rgba(0,0,0,0.22)] dark:shadow-[0_32px_80px_-16px_rgba(2,6,23,0.95),inset_0_1px_0_rgba(226,232,240,0.08)] transition-all',
          className,
        )}
      >
        <div className="flex items-start justify-between gap-4 pb-4 mb-5 border-b border-black/[0.06] dark:border-white/10">
          <div>
            <h2 className="text-lg font-medium tracking-[-0.02em] text-[#111111] dark:text-stone-100 leading-tight">
              {title}
            </h2>
            {description && (
              <p className="mt-1 text-xs text-[#6b6b66] dark:text-zinc-400 leading-relaxed">{description}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="rounded-full p-1.5 text-[#6b6b66] dark:text-zinc-400 hover:bg-[#f2f2f0] dark:hover:bg-white/10 hover:text-[#111111] dark:hover:text-white transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#111111]/20 dark:focus-visible:ring-white/20 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div>{children}</div>
      </div>
    </div>
  );
};
