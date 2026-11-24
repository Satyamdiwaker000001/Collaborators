export interface NotificationItem {
  id: string;
  recipient_user_id: string;
  event_type: string;
  title: string;
  body: string | null;
  resource_type: string | null;
  resource_id: string | null;
  deduplication_key: string | null;
  read_at: string | null;
  created_at: string;
}

export interface ListNotificationsParams {
  status?: 'ALL' | 'UNREAD' | 'READ';
  category?: 'ALL' | 'TASKS' | 'PROJECTS' | 'REVIEWS' | 'TEAMS' | 'SYSTEM' | string;
  sort?: 'desc' | 'asc';
  limit?: number;
  offset?: number;
}

export interface ListNotificationsResponse {
  items: NotificationItem[];
  meta: {
    total: number;
    unreadCount: number;
    readCount: number;
    limit: number;
    offset: number;
    hasMore: boolean;
  };
}
