import { apiClient } from './client';
import type {
  ApiSuccessResponse,
  TeamItem,
  TeamDetailResponse,
  ListTeamsParams,
  CreateTeamInput,
  UpdateTeamInput,
} from '@/types';

export const teamService = {
  async listTeams(params?: ListTeamsParams): Promise<ApiSuccessResponse<TeamItem[]>> {
    return apiClient.get('/teams', { params });
  },

  async getMyTeams(): Promise<ApiSuccessResponse<TeamItem[]>> {
    return apiClient.get('/teams/my');
  },

  async getTeamById(teamId: string): Promise<ApiSuccessResponse<TeamDetailResponse>> {
    return apiClient.get(`/teams/${teamId}`);
  },

  async createTeam(data: CreateTeamInput): Promise<ApiSuccessResponse<TeamItem>> {
    return apiClient.post('/teams', data);
  },

  async updateTeam(teamId: string, data: UpdateTeamInput): Promise<ApiSuccessResponse<TeamItem>> {
    return apiClient.patch(`/teams/${teamId}`, data);
  },

  async archiveTeam(teamId: string): Promise<ApiSuccessResponse<TeamItem>> {
    return apiClient.post(`/teams/${teamId}/archive`);
  },

  async deleteTeam(teamId: string): Promise<ApiSuccessResponse<{ success: true }>> {
    return apiClient.delete(`/teams/${teamId}`);
  },

  async assignMentor(teamId: string, mentorId: string): Promise<ApiSuccessResponse<any>> {
    return apiClient.post(`/teams/${teamId}/mentors`, { mentorId });
  },

  async removeMentor(teamId: string, mentorId: string): Promise<ApiSuccessResponse<any>> {
    return apiClient.delete(`/teams/${teamId}/mentors/${mentorId}`);
  },

  async addMember(teamId: string, userId: string): Promise<ApiSuccessResponse<any>> {
    return apiClient.post(`/teams/${teamId}/members`, { userId });
  },

  async removeMember(teamId: string, userId: string): Promise<ApiSuccessResponse<any>> {
    return apiClient.delete(`/teams/${teamId}/members/${userId}`);
  },

  async assignTeamLeader(teamId: string, userId: string): Promise<ApiSuccessResponse<any>> {
    return apiClient.post(`/teams/${teamId}/leader`, { userId });
  },

  async revokeTeamLeader(teamId: string, userId: string, reason?: string): Promise<ApiSuccessResponse<any>> {
    return apiClient.post(`/teams/${teamId}/leader/revoke`, { userId, reason });
  },

  async getMembershipHistory(teamId: string): Promise<ApiSuccessResponse<any>> {
    return apiClient.get(`/teams/${teamId}/history`);
  },
};

