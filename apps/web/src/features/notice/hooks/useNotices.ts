import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { noticeService } from '@/services/api/noticeService';
import type {
  ListNoticesParams,
  CreateNoticePayload,
  UpdateNoticePayload,
} from '../types';

export const noticeQueryKeys = {
  all: ['notices'] as const,
  lists: () => [...noticeQueryKeys.all, 'list'] as const,
  list: (params?: ListNoticesParams) => [...noticeQueryKeys.lists(), params] as const,
  detail: (id: string) => [...noticeQueryKeys.all, 'detail', id] as const,
};

export function useNotices(params?: ListNoticesParams) {
  return useQuery({
    queryKey: noticeQueryKeys.list(params),
    queryFn: () => noticeService.listNotices(params),
  });
}

export function useNoticeDetail(id?: string) {
  return useQuery({
    queryKey: noticeQueryKeys.detail(id || ''),
    queryFn: () => noticeService.getNoticeById(id!),
    enabled: Boolean(id),
  });
}

export function useCreateNotice() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateNoticePayload) => noticeService.createNotice(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: noticeQueryKeys.all });
    },
  });
}

export function useUpdateNotice() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateNoticePayload }) =>
      noticeService.updateNotice(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: noticeQueryKeys.all });
    },
  });
}

export function usePublishNotice() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => noticeService.publishNotice(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: noticeQueryKeys.all });
    },
  });
}

export function useArchiveNotice() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => noticeService.archiveNotice(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: noticeQueryKeys.all });
    },
  });
}
