import { apiClient } from './client';
import type {
  ApiSuccessResponse,
  MilestoneItem,
  CreateMilestoneInput,
  UpdateMilestoneInput,
} from '@/types';

export const milestoneService = {
  async listMilestonesByProject(projectId: string): Promise<ApiSuccessResponse<MilestoneItem[]>> {
    return apiClient.get(`/projects/${projectId}/milestones`);
  },

  async getMilestoneById(projectId: string, milestoneId: string): Promise<ApiSuccessResponse<MilestoneItem>> {
    return apiClient.get(`/projects/${projectId}/milestones/${milestoneId}`);
  },

  async createMilestone(projectId: string, data: CreateMilestoneInput): Promise<ApiSuccessResponse<MilestoneItem>> {
    return apiClient.post(`/projects/${projectId}/milestones`, data);
  },

  async updateMilestone(
    projectId: string,
    milestoneId: string,
    data: UpdateMilestoneInput,
  ): Promise<ApiSuccessResponse<MilestoneItem>> {
    return apiClient.patch(`/projects/${projectId}/milestones/${milestoneId}`, data);
  },

  async deleteMilestone(projectId: string, milestoneId: string): Promise<ApiSuccessResponse<{ success: true }>> {
    return apiClient.delete(`/projects/${projectId}/milestones/${milestoneId}`);
  },
};

