import { apiClient } from './client';
import type {
  ApiSuccessResponse,
  ProjectItem,
  ProjectMemberItem,
  ListProjectsParams,
  CreateProjectInput,
  UpdateProjectInput,
} from '@/types';

export const projectService = {
  async listProjects(params?: ListProjectsParams): Promise<ApiSuccessResponse<ProjectItem[]>> {
    return apiClient.get('/projects', { params });
  },

  async getMyProjects(): Promise<ApiSuccessResponse<ProjectItem[]>> {
    return apiClient.get('/projects/my');
  },

  async getProjectById(projectId: string): Promise<ApiSuccessResponse<ProjectItem>> {
    return apiClient.get(`/projects/${projectId}`);
  },

  async createProject(data: CreateProjectInput): Promise<ApiSuccessResponse<ProjectItem>> {
    return apiClient.post('/projects', data);
  },

  async updateProject(projectId: string, data: UpdateProjectInput): Promise<ApiSuccessResponse<ProjectItem>> {
    return apiClient.patch(`/projects/${projectId}`, data);
  },

  async archiveProject(projectId: string): Promise<ApiSuccessResponse<ProjectItem>> {
    return apiClient.post(`/projects/${projectId}/archive`);
  },

  async deleteProject(projectId: string): Promise<ApiSuccessResponse<{ success: true }>> {
    return apiClient.delete(`/projects/${projectId}`);
  },

  async assignMember(projectId: string, userId: string): Promise<ApiSuccessResponse<ProjectMemberItem>> {
    return apiClient.post(`/projects/${projectId}/members`, { userId });
  },

  async removeMember(projectId: string, userId: string): Promise<ApiSuccessResponse<any>> {
    return apiClient.delete(`/projects/${projectId}/members/${userId}`);
  },

  async getMemberHistory(projectId: string): Promise<ApiSuccessResponse<any>> {
    return apiClient.get(`/projects/${projectId}/members/history`);
  },

  async getProgressTracker(): Promise<ApiSuccessResponse<ProjectTrackerItem[]>> {
    return apiClient.get('/projects/tracker');
  },

  async getLeaderboard(): Promise<ApiSuccessResponse<LeaderboardResponse>> {
    return apiClient.get('/projects/leaderboard');
  },

  async getAnalytics(params?: {
    window?: 'ALL' | '30D' | '90D' | 'YEAR';
    teamId?: string;
  }): Promise<ApiSuccessResponse<ProjectAnalyticsResponse>> {
    return apiClient.get('/projects/analytics', { params });
  },

  async listDocuments(projectId: string): Promise<ApiSuccessResponse<ProjectDocumentItem[]>> {
    return apiClient.get(`/projects/${projectId}/documents`);
  },

  async uploadDocument(
    projectId: string,
    payload: {
      category: string;
      title: string;
      filename: string;
      contentBase64: string;
      contentType: string;
    },
  ): Promise<ApiSuccessResponse<ProjectDocumentItem>> {
    return apiClient.post(`/projects/${projectId}/documents`, payload);
  },

  async downloadDocument(projectId: string, documentId: string): Promise<Blob> {
    return apiClient.get(`/projects/${projectId}/documents/${documentId}/download`, {
      responseType: 'blob',
    }) as unknown as Promise<Blob>;
  },
};

export interface ProjectTrackerItem {
  projectId: string;
  projectName: string;
  status: string;
  team: { id: string; name: string } | null;
  currentPhase: string | null;
  targetEndDate: string | null;
  totalTasks: number;
  completedTasks: number;
  inProgressTasks: number;
  remainingTasks: number;
  progressPercent: number;
}

export interface LeaderboardTeamStanding {
  teamId: string;
  teamName: string;
  projectCount: number;
  totalTasks: number;
  completedTasks: number;
  inProgressTasks: number;
  remainingTasks: number;
  progressPercent: number;
}

export interface LeaderboardDeveloperEntry {
  userId: string;
  rank: number;
  name: string;
  email: string;
  avatarUrl: string | null;
  score: number;
  completedTasks: number;
  inProgressTasks: number;
  teamName: string | null;
}

export interface LeaderboardResponse {
  developers: LeaderboardDeveloperEntry[];
  teamStandings: LeaderboardTeamStanding[];
  summary: {
    rankedCount: number;
    topScore: number;
    averageScore: number;
    totalCompleted: number;
  };
}

export interface AnalyticsTeamMetric {
  teamId: string;
  teamName: string;
  total: number;
  pending: number;
  inProgress: number;
  submitted: number;
  rejected: number;
  verified: number;
  overdue: number;
  verificationRate: number;
}

export interface ProjectAnalyticsResponse {
  window: string;
  teams: Array<{ id: string; name: string }>;
  summary: {
    totalTasks: number;
    verificationRate: number;
    rejectionRate: number;
    overdueCount: number;
    awaitingReview: number;
  };
  statusCounts: {
    PENDING: number;
    IN_PROGRESS: number;
    SUBMITTED: number;
    REJECTED: number;
    VERIFIED: number;
  };
  priorityCounts: {
    URGENT: number;
    HIGH: number;
    MEDIUM: number;
    LOW: number;
  };
  teamMetrics: AnalyticsTeamMetric[];
}

export interface ProjectDocumentItem {
  id: string;
  project_id: string;
  category: string;
  title: string;
  version_no: number;
  uploaded_by: string;
  uploaded_at: string;
}

