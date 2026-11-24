import { apiClient } from '@/services/api/client';
import type {
  ListNotificationsParams,
  ListNotificationsResponse,
  NotificationItem,
} from '@/features/notifications/types';

export const notificationService = {
  async listNotifications(params?: ListNotificationsParams): Promise<ListNotificationsResponse> {
    const res = await apiClient.get<ListNotificationsResponse>('/notifications', {
      params,
    });
    return res.data;
  },

  async getUnreadCount(): Promise<number> {
    const res = await apiClient.get<{ unreadCount: number }>('/notifications/unread-count');
    return res.data.unreadCount;
  },

  async markAsRead(id: string): Promise<NotificationItem> {
    const res = await apiClient.patch<NotificationItem>(`/notifications/${id}/read`);
    return res.data;
  },

  async markAllAsRead(): Promise<{ updatedCount: number }> {
    const res = await apiClient.patch<{ updatedCount: number }>('/notifications/mark-all-read');
    return res.data;
  },
};
