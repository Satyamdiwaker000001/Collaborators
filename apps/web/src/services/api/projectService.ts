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
};

