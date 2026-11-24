export interface NoticeTarget {
  id: string;
  notice_id: string;
  target_type: string; // 'ALL' | 'ROLE' | 'TEAM'
  role?: 'ADMIN' | 'MENTOR' | 'DEVELOPER' | null;
  team_id?: string | null;
  teams?: {
    id: string;
    name: string;
  } | null;
}

export interface NoticeAuthor {
  id: string;
  full_name: string;
  email: string;
  role: string;
  avatar_url?: string | null;
}

export interface NoticeItem {
  id: string;
  title: string;
  body: string;
  category: string;
  published_by: string;
  published_at: string | null;
  expires_at: string | null;
  archived_at: string | null;
  created_at: string;
  users?: NoticeAuthor;
  notice_targets?: NoticeTarget[];
}

export interface ListNoticesParams {
  tab?: 'PUBLISHED' | 'DRAFTS' | 'ARCHIVED' | 'ALL';
  category?: string;
  search?: string;
}

export interface ListNoticesResponse {
  items: NoticeItem[];
  meta: {
    total: number;
    publishedCount: number;
    draftCount: number;
    archivedCount: number;
  };
}

export interface CreateNoticePayload {
  title: string;
  body: string;
  category?: string;
  targetType?: 'ALL' | 'ROLE' | 'TEAM';
  targetRole?: 'ADMIN' | 'MENTOR' | 'DEVELOPER';
  targetTeamId?: string;
  publishImmediately?: boolean;
}

export interface UpdateNoticePayload {
  title?: string;
  body?: string;
  category?: string;
  targetType?: 'ALL' | 'ROLE' | 'TEAM';
  targetRole?: 'ADMIN' | 'MENTOR' | 'DEVELOPER';
  targetTeamId?: string;
}
