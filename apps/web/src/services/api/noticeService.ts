import { apiClient } from '@/services/api/client';
import type {
  NoticeItem,
  ListNoticesParams,
  ListNoticesResponse,
  CreateNoticePayload,
  UpdateNoticePayload,
} from '@/features/notice/types';

export const noticeService = {
  async listNotices(params?: ListNoticesParams): Promise<ListNoticesResponse> {
    const res = await apiClient.get<ListNoticesResponse>('/notices', {
      params,
    });
    return res.data;
  },

  async getNoticeById(id: string): Promise<NoticeItem> {
    const res = await apiClient.get<NoticeItem>(`/notices/${id}`);
    return res.data;
  },

  async createNotice(payload: CreateNoticePayload): Promise<NoticeItem> {
    const res = await apiClient.post<NoticeItem>('/notices', payload);
    return res.data;
  },

  async updateNotice(id: string, payload: UpdateNoticePayload): Promise<NoticeItem> {
    const res = await apiClient.patch<NoticeItem>(`/notices/${id}`, payload);
    return res.data;
  },

  async publishNotice(id: string): Promise<NoticeItem> {
    const res = await apiClient.post<NoticeItem>(`/notices/${id}/publish`);
    return res.data;
  },

  async archiveNotice(id: string): Promise<NoticeItem> {
    const res = await apiClient.post<NoticeItem>(`/notices/${id}/archive`);
    return res.data;
  },
};
