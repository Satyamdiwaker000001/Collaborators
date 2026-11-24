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
    { id: 'ALL', label: 'All Categories' },
    { id: 'ANNOUNCEMENT', label: 'Announcements' },
    { id: 'RELEASE', label: 'Releases & Milestones' },
    { id: 'OPERATIONS', label: 'Operations & Guidelines' },
    { id: 'SECURITY', label: 'Security Advisories' },
    { id: 'SYSTEM', label: 'Platform Maintenance' },
  ];

  const tabs: Array<{ id: NoticeTab; label: string }> = isAdmin
    ? [
        { id: 'PUBLISHED', label: 'Published' },
        { id: 'DRAFTS', label: 'Drafts' },
        { id: 'ARCHIVED', label: 'Archived' },
        { id: 'ALL', label: 'All Bulletins' },
      ]
    : [
        { id: 'PUBLISHED', label: 'Active Bulletins' },
        { id: 'ALL', label: 'All Broadcasts' },
      ];

  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-[#caf0f8] bg-white p-3.5 shadow-xs">
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        {/* Search */}
        <div className="relative flex-1 min-w-[200px]">
          <Input
            placeholder="Search bulletins by title, details..."
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            leftIcon={<Search className="h-4 w-4 text-slate-400" />}
            className="h-9 text-xs bg-slate-50/50"
          />
        </div>

        {/* Tab selector */}
        <div className="flex items-center p-0.5 rounded-lg bg-slate-100 border border-slate-200 overflow-x-auto">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => onTabChange(t.id)}
              className={`px-3 py-1 text-xs font-bold rounded-md whitespace-nowrap transition-colors ${
                tab === t.id
                  ? 'bg-white text-[#0077b6] shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Secondary filter strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
        <div className="flex flex-wrap items-center gap-1.5 overflow-x-auto">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mr-1">
            Category:
          </span>
          {categories.map((c) => (
            <button
              key={c.id}
              onClick={() => onCategoryChange(c.id)}
              className={`px-2.5 py-0.5 rounded-full text-xs font-medium transition-all ${
                category === c.id
                  ? 'bg-[#0077b6] text-white font-bold'
                  : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>

        {isFiltered && (
          <button
            onClick={onReset}
            className="flex items-center gap-1 text-xs font-bold text-slate-400 hover:text-slate-700"
          >
            <X className="w-3.5 h-3.5" />
            Clear Filters
          </button>
        )}
      </div>
    </div>
  );
};
