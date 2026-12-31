import React from 'react';
import type { AdaptivePersonData } from './types';
import { AdaptivePersonItem } from './AdaptivePersonItem';
import { Skeleton } from '@/components/ui/Skeleton';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import {
  Search,
  ChevronLeft,
  ChevronRight,
  Inbox,
  AlertCircle,
  RefreshCw,
  X,
} from 'lucide-react';

export interface FilterOption {
  id: string;
  label: string;
  options: Array<{ label: string; value: string }>;
  value: string;
  onChange: (value: string) => void;
}

export interface SortOption {
  label: string;
  column: string;
}

interface AdaptivePersonCollectionProps {
  title?: string;
  description?: string;
  items: AdaptivePersonData[];
  isLoading?: boolean;
  isError?: boolean;
  errorMessage?: string;
  onRetry?: () => void;
  // Search
  search?: string;
  onSearchChange?: (val: string) => void;
  searchPlaceholder?: string;
  // Filters
  filters?: FilterOption[];
  onResetFilters?: () => void;
  isFiltered?: boolean;
  // Sorting
  sortOptions?: SortOption[];
  activeSortColumn?: string;
  activeSortOrder?: 'asc' | 'desc';
  onSortChange?: (column: string) => void;
  // Pagination
  page?: number;
  totalPages?: number;
  totalItems?: number;
  limit?: number;
  onPageChange?: (page: number) => void;
  // Bulk Selection
  enableSelection?: boolean;
  selectedIds?: string[];
  onSelectionChange?: (selectedIds: string[]) => void;
  bulkActions?: React.ReactNode;
  // Empty State Customization
  emptyTitle?: string;
  emptyDescription?: string;
  emptyActionLabel?: string;
  onEmptyAction?: () => void;
  // Header Action CTA
  headerAction?: React.ReactNode;
}

export const AdaptivePersonCollection: React.FC<AdaptivePersonCollectionProps> = ({
  title,
  description,
  items,
  isLoading = false,
  isError = false,
  errorMessage = 'Failed to load directory items.',
  onRetry,
  search,
  onSearchChange,
  searchPlaceholder = 'Search by name, email, or keywords...',
  filters = [],
  onResetFilters,
  isFiltered = false,
  sortOptions = [],
  activeSortColumn,
  activeSortOrder = 'desc',
  onSortChange,
  page = 1,
  totalPages = 1,
  totalItems = 0,
  limit = 10,
  onPageChange,
  enableSelection = false,
  selectedIds = [],
  onSelectionChange,
  bulkActions,
  emptyTitle = 'No records found',
  emptyDescription = 'There are no items matching the selected parameters.',
  emptyActionLabel,
  onEmptyAction,
  headerAction,
}) => {
  const handleItemSelect = (id: string, selected: boolean) => {
    if (!onSelectionChange) return;
    if (selected) {
      onSelectionChange([...selectedIds, id]);
    } else {
      onSelectionChange(selectedIds.filter((item) => item !== id));
    }
  };

  return (
    <div className="space-y-4 font-sans">
      {/* Header bar (Optional) */}
      {(title || headerAction) && (
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          {title && (
            <div>
              <h2 className="text-xl font-bold tracking-tight text-slate-900">{title}</h2>
              {description && <p className="text-xs text-slate-500 mt-0.5">{description}</p>}
            </div>
          )}
          {headerAction && <div className="shrink-0">{headerAction}</div>}
        </div>
      )}

      {/* Toolbar: Search, Filters, Sorting & Bulk Selection */}
      <div className="glass-surface rounded-2xl p-3.5 border border-[#e8e8e4] dark:border-slate-400/[0.14] shadow-xs flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        {/* Search Input */}
        <div className="relative flex-1 min-w-[240px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
          <Input
            value={search || ''}
            onChange={(e) => onSearchChange?.(e.target.value)}
            placeholder={searchPlaceholder}
            className="pl-9 pr-8 h-9 text-xs bg-white/70 dark:bg-[#0d1426] border-slate-200 dark:border-slate-400/[0.18] focus:bg-white dark:focus:bg-[#161f38] rounded-xl"
          />
          {search && (
            <button
              onClick={() => onSearchChange?.('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Filter Dropdowns & Sorting */}
        <div className="flex items-center gap-2 flex-wrap">
          {filters.map((filter) => (
            <select
              key={filter.id}
              value={filter.value}
              onChange={(e) => filter.onChange(e.target.value)}
              className="h-9 px-3 rounded-xl border border-slate-200 dark:border-slate-400/[0.18] bg-white/80 dark:bg-[#0d1426] text-xs font-semibold text-slate-700 dark:text-slate-100 hover:bg-white dark:hover:bg-[#161f38] focus:outline-hidden focus:ring-1 focus:ring-[#111111] dark:focus:ring-sky-400/40 cursor-pointer"
            >
              <option value="">{filter.label}: All</option>
              {filter.options.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          ))}

          {/* Sort Selection */}
          {sortOptions.length > 0 && onSortChange && (
            <select
              value={activeSortColumn || ''}
              onChange={(e) => onSortChange(e.target.value)}
              className="h-9 px-3 rounded-xl border border-slate-200 dark:border-slate-400/[0.18] bg-white/80 dark:bg-[#0d1426] text-xs font-semibold text-slate-700 dark:text-slate-100 hover:bg-white dark:hover:bg-[#161f38] focus:outline-hidden focus:ring-1 focus:ring-[#111111] dark:focus:ring-sky-400/40 cursor-pointer"
            >
              <option value="" disabled>
                Sort By
              </option>
              {sortOptions.map((opt) => (
                <option key={opt.column} value={opt.column}>
                  {opt.label} {activeSortColumn === opt.column ? `(${activeSortOrder.toUpperCase()})` : ''}
                </option>
              ))}
            </select>
          )}

          {isFiltered && onResetFilters && (
            <Button
              variant="ghost"
              size="sm"
              onClick={onResetFilters}
              className="h-9 text-xs text-rose-600 hover:bg-rose-50 hover:text-rose-700 font-semibold"
            >
              Reset
            </Button>
          )}
        </div>
      </div>

      {/* Bulk Action Strip (When selection enabled and items selected) */}
      {enableSelection && selectedIds.length > 0 && (
        <div className="px-4 py-2.5 rounded-xl bg-[#e8e8e4]/40 border border-[#b7c9bd] flex items-center justify-between text-xs font-semibold text-slate-800 animate-in fade-in-50">
          <div className="flex items-center gap-3">
            <span className="text-[#111111] font-bold">
              {selectedIds.length} {selectedIds.length === 1 ? 'record' : 'records'} selected
            </span>
            <button
              onClick={() => onSelectionChange?.([])}
              className="text-slate-500 hover:text-slate-800 underline text-[11px]"
            >
              Clear selection
            </button>
          </div>
          {bulkActions && <div className="flex items-center gap-2">{bulkActions}</div>}
        </div>
      )}

      {/* Main Collection Content */}
      <div className="space-y-2.5">
        {isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div
                key={idx}
                className="w-full rounded-2xl border border-slate-200 bg-white p-5 animate-pulse flex items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3">
                  <Skeleton className="h-10 w-10 rounded-full" />
                  <div className="space-y-1.5">
                    <Skeleton className="h-4 w-32" />
                    <Skeleton className="h-3 w-48" />
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Skeleton className="h-6 w-20 rounded-md" />
                  <Skeleton className="h-6 w-20 rounded-md" />
                </div>
                <Skeleton className="h-4 w-36" />
                <Skeleton className="h-8 w-8 rounded-lg" />
              </div>
            ))}
          </div>
        ) : isError ? (
          <div className="glass-surface rounded-2xl border border-rose-200 p-8 text-center flex flex-col items-center justify-center">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-50 text-rose-600 mb-2.5 border border-rose-100">
              <AlertCircle className="w-5 h-5" />
            </div>
            <h4 className="text-sm font-bold text-slate-800">Directory Error</h4>
            <p className="text-xs text-slate-500 max-w-sm mt-1">{errorMessage}</p>
            {onRetry && (
              <Button
                variant="secondary"
                size="sm"
                onClick={onRetry}
                className="mt-3 text-xs inline-flex items-center gap-1.5"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Retry</span>
              </Button>
            )}
          </div>
        ) : items.length === 0 ? (
          <div className="glass-surface rounded-2xl border border-[#e8e8e4] p-10 text-center flex flex-col items-center justify-center">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#e8e8e4]/50 text-[#111111] mb-2.5">
              <Inbox className="w-5 h-5 text-[#111111]" />
            </div>
            <h4 className="text-sm font-bold text-slate-800">{emptyTitle}</h4>
            <p className="text-xs text-slate-500 max-w-sm mt-1">{emptyDescription}</p>
            {emptyActionLabel && onEmptyAction && (
              <Button
                variant="primary"
                size="sm"
                onClick={onEmptyAction}
                className="mt-4 text-xs font-semibold"
              >
                {emptyActionLabel}
              </Button>
            )}
          </div>
        ) : (
          items.map((person) => (
            <AdaptivePersonItem
              key={person.id}
              person={person}
              isSelected={selectedIds.includes(person.id)}
              onSelect={enableSelection ? handleItemSelect : undefined}
            />
          ))
        )}
      </div>

      {/* Pagination Controls */}
      {totalPages > 1 && onPageChange && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2 text-xs text-slate-500 font-medium">
          <div>
            Showing <span className="font-bold text-slate-800">{(page - 1) * limit + 1}</span> to{' '}
            <span className="font-bold text-slate-800">
              {Math.min(page * limit, totalItems || items.length)}
            </span>{' '}
            of <span className="font-bold text-slate-800">{totalItems || items.length}</span> records
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => onPageChange(Math.max(1, page - 1))}
              disabled={page <= 1}
              className="h-8 text-xs font-semibold"
            >
              <ChevronLeft className="w-3.5 h-3.5 mr-1" />
              Previous
            </Button>
            <span className="px-2 font-bold text-slate-700">
              {page} / {totalPages}
            </span>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => onPageChange(Math.min(totalPages, page + 1))}
              disabled={page >= totalPages}
              className="h-8 text-xs font-semibold"
            >
              Next
              <ChevronRight className="w-3.5 h-3.5 ml-1" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};
