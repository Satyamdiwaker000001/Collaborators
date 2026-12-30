import { apiClient } from './client';
import type {
  ApiSuccessResponse,
  TaskItem,
  TaskDetailResponse,
  ListTasksParams,
  CreateTaskInput,
  UpdateTaskInput,
  TaskStatus,
} from '@/types';

export const taskService = {
  async getMyLeadScope(): Promise<
    ApiSuccessResponse<{ isTeamLead: boolean; ledTeamIds: string[]; ledProjectIds: string[] }>
  > {
    return apiClient.get('/tasks/my-lead-scope');
  },

  async listTasks(params?: ListTasksParams): Promise<ApiSuccessResponse<TaskItem[]>> {
    return apiClient.get('/tasks', { params });
  },

  async getTaskById(taskId: string): Promise<ApiSuccessResponse<TaskDetailResponse>> {
    return apiClient.get(`/tasks/${taskId}`);
  },

  async createTask(data: CreateTaskInput): Promise<ApiSuccessResponse<TaskItem>> {
    return apiClient.post('/tasks', data);
  },

  async updateTask(taskId: string, data: UpdateTaskInput): Promise<ApiSuccessResponse<TaskItem>> {
    return apiClient.patch(`/tasks/${taskId}`, data);
  },

  async updateTaskStatus(taskId: string, status: TaskStatus): Promise<ApiSuccessResponse<TaskItem>> {
    return apiClient.patch(`/tasks/${taskId}/status`, { status });
  },

  async archiveTask(taskId: string): Promise<ApiSuccessResponse<TaskItem>> {
    return apiClient.post(`/tasks/${taskId}/archive`);
  },

  async deleteTask(taskId: string): Promise<ApiSuccessResponse<{ success: true }>> {
    return apiClient.delete(`/tasks/${taskId}`);
  },

  async assignUsers(taskId: string, userIds: string[]): Promise<ApiSuccessResponse<any>> {
    const developerUserId = userIds[0];
    return apiClient.post(`/tasks/${taskId}/assign`, { developerUserId });
  },

  async unassignUser(taskId: string, developerId: string): Promise<ApiSuccessResponse<any>> {
    return apiClient.delete(`/tasks/${taskId}/assignees/${developerId}`);
  },

  async createSubtask(taskId: string, data: { title: string; description?: string }): Promise<ApiSuccessResponse<TaskItem>> {
    return apiClient.post(`/tasks/${taskId}/subtasks`, data);
  },

  async submitWork(taskId: string, data: { content: string; artifactsUrl?: string }): Promise<ApiSuccessResponse<any>> {
    return apiClient.post(`/tasks/${taskId}/submissions`, data);
  },

  async reviewSubmission(
    taskId: string,
    data: { submissionId: string; verdict: 'APPROVED' | 'CHANGES_REQUESTED' | 'REJECTED'; feedback: string },
  ): Promise<ApiSuccessResponse<any>> {
    return apiClient.post(`/tasks/${taskId}/reviews`, data);
  },

  async getComments(taskId: string): Promise<ApiSuccessResponse<any[]>> {
    return apiClient.get(`/tasks/${taskId}/comments`);
  },

  async addComment(taskId: string, content: string): Promise<ApiSuccessResponse<any>> {
    return apiClient.post(`/tasks/${taskId}/comments`, { content });
  },

  async getActivityHistory(taskId: string): Promise<ApiSuccessResponse<any[]>> {
    return apiClient.get(`/tasks/${taskId}/history`);
  },
};

