import React from 'react';
import { Search, X } from 'lucide-react';
import { Input } from '@/components/ui/Input';

export type NoticeTab = 'PUBLISHED' | 'DRAFTS' | 'ARCHIVED' | 'ALL';

interface NoticeFiltersToolbarProps {
  search: string;
  onSearchChange: (val: string) => void;
  category: string;
  onCategoryChange: (cat: string) => void;
  tab: NoticeTab;
  onTabChange: (tab: NoticeTab) => void;
  onReset: () => void;
  isFiltered: boolean;
  isAdmin?: boolean;
}

export const NoticeFiltersToolbar: React.FC<NoticeFiltersToolbarProps> = ({
  search,
  onSearchChange,
  category,
  onCategoryChange,
  tab,
  onTabChange,
  onReset,
  isFiltered,
  isAdmin = false,
}) => {
  const categories = [
    { id: 'ALL', label: 'All' },
    { id: 'ANNOUNCEMENT', label: 'Announcements' },
    { id: 'RELEASE', label: 'Releases' },
    { id: 'OPERATIONS', label: 'Operations' },
    { id: 'SECURITY', label: 'Security' },
    { id: 'SYSTEM', label: 'System' },
  ];

  const tabs: Array<{ id: NoticeTab; label: string }> = isAdmin
    ? [
        { id: 'PUBLISHED', label: 'Published' },
        { id: 'DRAFTS', label: 'Drafts' },
        { id: 'ARCHIVED', label: 'Archived' },
        { id: 'ALL', label: 'All' },
      ]
    : [
        { id: 'PUBLISHED', label: 'Active' },
        { id: 'ALL', label: 'All Broadcasts' },
      ];

  return (
    <div className="flex flex-col gap-3 rounded-3xl border border-black/[0.05] bg-white p-4 shadow-[0_2px_12px_-4px_rgba(17,17,17,0.04)]">
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Input
            placeholder="Search bulletins by title or details..."
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            leftIcon={<Search className="h-4 w-4" />}
            className="h-10 text-xs"
          />
        </div>

        <div className="flex items-center p-1 rounded-full bg-[#f2f2f0] overflow-x-auto">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => onTabChange(t.id)}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-full whitespace-nowrap transition-all cursor-pointer ${
                tab === t.id
                  ? 'bg-[#111111] text-white shadow-xs'
                  : 'text-[#6b6b66] hover:text-[#111111]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-black/[0.05]">
        <div className="flex flex-wrap items-center gap-1.5 overflow-x-auto">
          <span className="text-[11px] font-medium text-[#8c8c85] mr-1">Category</span>
          {categories.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => onCategoryChange(c.id)}
              className={`px-3 py-1 rounded-full text-xs font-medium transition-all cursor-pointer ${
                category === c.id
                  ? 'bg-[#111111] text-white'
                  : 'bg-[#f2f2f0] text-[#6b6b66] hover:text-[#111111]'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>

        {isFiltered && (
          <button
            type="button"
            onClick={onReset}
            className="flex items-center gap-1 text-xs font-medium text-[#be123c] hover:underline cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
            Clear
          </button>
        )}
      </div>
    </div>
  );
};
