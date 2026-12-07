import React, { useState, useEffect } from 'react';
import { X, Save, Edit3, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { useUpdateNotice } from '../hooks/useNotices';
import type { NoticeItem } from '../types';

interface EditNoticeModalProps {
  notice: NoticeItem | null;
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export const EditNoticeModal: React.FC<EditNoticeModalProps> = ({
  notice,
  isOpen,
  onClose,
  onSuccess,
}) => {
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [category, setCategory] = useState('ANNOUNCEMENT');

  useEffect(() => {
    if (notice) {
      setTitle(notice.title);
      setBody(notice.body);
      setCategory(notice.category || 'ANNOUNCEMENT');
    }
  }, [notice]);

  const { mutate: updateNotice, isPending } = useUpdateNotice();

  if (!isOpen || !notice) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !body.trim()) return;

    updateNotice(
      {
        id: notice.id,
        payload: {
          title: title.trim(),
          body: body.trim(),
          category,
        },
      },
      {
        onSuccess: () => {
          onClose();
          if (onSuccess) onSuccess();
        },
      }
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
      <div className="relative w-full max-w-2xl rounded-2xl border border-sky-100 bg-white p-6 shadow-2xl transition-all">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-100 text-[#234d39]">
              <Edit3 className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-black text-slate-900">Edit Notice Draft</h2>
              <p className="text-xs text-slate-500 font-medium">
                Modify notice content, headline, or category
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label className="text-xs font-bold text-slate-700">Notice Headline / Title</label>
            <Input
              required
              placeholder="Headline"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="mt-1"
            />
          </div>

          <div>
            <label className="text-xs font-bold text-slate-700">Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-[#234d39] focus:outline-hidden"
            >
              <option value="ANNOUNCEMENT">Official Announcement</option>
              <option value="RELEASE">Product & Release Milestone</option>
              <option value="OPERATIONS">Operations & Guidelines</option>
              <option value="SECURITY">Security Advisory</option>
              <option value="SYSTEM">Platform Maintenance</option>
            </select>
          </div>

          <div>
            <label className="text-xs font-bold text-slate-700">Notice Bulletin Body</label>
            <textarea
              required
              rows={6}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 p-3 text-xs font-medium text-slate-800 placeholder-slate-400 focus:border-[#234d39] focus:outline-hidden"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
            <Button type="button" variant="outline" size="sm" onClick={onClose} disabled={isPending}>
              Cancel
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={isPending || !title.trim() || !body.trim()}
              className="bg-[#234d39] hover:bg-[#1a3b2c] text-white font-bold gap-2"
            >
              {isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Updating...
                </>
              ) : (
                <>
                  <Save className="h-4 w-4" />
                  Save Changes
                </>
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};
