import { useState } from 'react';
import { useAuthStore } from '@/features/auth/authStore';
import {
  useNotices,
  usePublishNotice,
  useArchiveNotice,
} from './hooks/useNotices';
import { Skeleton } from '@/components/ui/Skeleton';
import { ErrorState } from '@/components/ui/ErrorState';
import { Megaphone, Plus } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import {
  NoticeOverviewCards,
  NoticeHeader,
  NoticeFiltersToolbar,
  NoticeCard,
  NoticeDetailModal,
  CreateNoticeModal,
  EditNoticeModal,
  type NoticeTab,
} from './components';
import type { NoticeItem } from './types';

export function NoticePage() {
  const { user } = useAuthStore();
  const isAdmin = user?.role === 'ADMIN';

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('ALL');
  const [tab, setTab] = useState<NoticeTab>('PUBLISHED');

  // Modals state
  const [selectedNotice, setSelectedNotice] = useState<NoticeItem | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingNotice, setEditingNotice] = useState<NoticeItem | null>(null);
  const [isEditOpen, setIsEditOpen] = useState(false);

  // Query notices from API
  const { data, isLoading, isError, error, refetch } = useNotices({
    tab,
    category: category === 'ALL' ? undefined : category,
    search: search.trim() || undefined,
  });

  const { mutate: publishNotice } = usePublishNotice();
  const { mutate: archiveNotice } = useArchiveNotice();

  const notices = data?.items || [];
  const meta = data?.meta || {
    total: notices.length,
    publishedCount: notices.filter((n) => n.published_at && !n.archived_at).length,
    draftCount: notices.filter((n) => !n.published_at && !n.archived_at).length,
    archivedCount: notices.filter((n) => Boolean(n.archived_at)).length,
  };

  const isFiltered = Boolean(search.trim() || category !== 'ALL');

  const handleOpenDetail = (notice: NoticeItem) => {
    setSelectedNotice(notice);
    setIsDetailOpen(true);
  };

  const handleOpenEdit = (notice: NoticeItem) => {
    setEditingNotice(notice);
    setIsEditOpen(true);
  };

  const handlePublish = (id: string) => {
    publishNotice(id, {
      onSuccess: () => {
        setIsDetailOpen(false);
      },
    });
  };

  const handleArchive = (id: string) => {
    archiveNotice(id, {
      onSuccess: () => {
        setIsDetailOpen(false);
      },
    });
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* 1. Header with stats & New Bulletin action */}
      <NoticeHeader
        totalCount={meta.total}
        activeCount={meta.publishedCount}
        draftCount={meta.draftCount}
        isAdmin={isAdmin}
        onCreateNotice={() => setIsCreateOpen(true)}
      />

      {/* 2. Overview KPI Cards */}
      <NoticeOverviewCards
        total={meta.total}
        published={meta.publishedCount}
        drafts={meta.draftCount}
        archived={meta.archivedCount}
      />

      {/* 3. Filters Toolbar */}
      <NoticeFiltersToolbar
        search={search}
        onSearchChange={setSearch}
        category={category}
        onCategoryChange={setCategory}
        tab={tab}
        onTabChange={setTab}
        onReset={() => {
          setSearch('');
          setCategory('ALL');
        }}
        isFiltered={isFiltered}
        isAdmin={isAdmin}
      />

      {/* 4. Bulletins List */}
      {isError ? (
        <div className="p-8 rounded-2xl bg-white border border-[#dbe3dc] shadow-xs">
          <ErrorState
            title="Failed to load bulletins"
            message={error instanceof Error ? error.message : 'An error occurred'}
            onRetry={() => refetch()}
          />
        </div>
      ) : isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="p-5 rounded-2xl border border-sky-100 bg-white space-y-3"
            >
              <div className="flex items-center gap-3">
                <Skeleton className="w-10 h-10 rounded-xl" />
                <div className="space-y-1.5 flex-1">
                  <Skeleton className="h-4 w-1/4 rounded-sm" />
                  <Skeleton className="h-3 w-1/2 rounded-sm" />
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : notices.length === 0 ? (
        <div className="p-12 text-center rounded-2xl bg-white border border-[#dbe3dc] shadow-xs flex flex-col items-center justify-center">
          <div className="p-4 rounded-2xl bg-sky-50 text-[#234d39] mb-3">
            <Megaphone className="w-8 h-8" />
          </div>
          <h3 className="text-base font-bold text-slate-800">
            {tab === 'DRAFTS'
              ? 'No draft bulletins'
              : tab === 'ARCHIVED'
              ? 'No archived bulletins'
              : 'No bulletins found'}
          </h3>
          <p className="text-xs text-slate-500 max-w-sm mt-1">
            {isFiltered
              ? 'No bulletins match your active search and category filters. Try resetting criteria.'
              : tab === 'DRAFTS'
              ? 'All created announcements have been published across member feeds.'
              : 'There are currently no announcements posted for this view.'}
          </p>
          {isAdmin && tab === 'DRAFTS' && (
            <Button
              size="sm"
              onClick={() => setIsCreateOpen(true)}
              className="mt-4 bg-[#234d39] hover:bg-[#1a3b2c] text-white font-bold gap-1.5 text-xs"
            >
              <Plus className="w-4 h-4" />
              Create Bulletin
            </Button>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {notices.map((notice) => (
            <NoticeCard
              key={notice.id}
              notice={notice}
              onView={handleOpenDetail}
              onPublish={handlePublish}
              onArchive={handleArchive}
              onEdit={handleOpenEdit}
              isAdmin={isAdmin}
            />
          ))}
        </div>
      )}

      {/* Modals & Workflows */}
      <NoticeDetailModal
        notice={selectedNotice}
        isOpen={isDetailOpen}
        onClose={() => setIsDetailOpen(false)}
        onPublish={handlePublish}
        onArchive={handleArchive}
        onEdit={(notice) => {
          setIsDetailOpen(false);
          handleOpenEdit(notice);
        }}
        isAdmin={isAdmin}
      />

      <CreateNoticeModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onSuccess={() => refetch()}
      />

      <EditNoticeModal
        notice={editingNotice}
        isOpen={isEditOpen}
        onClose={() => setIsEditOpen(false)}
        onSuccess={() => refetch()}
      />
    </div>
  );
}
export default NoticePage;
