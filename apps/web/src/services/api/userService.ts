import { apiClient } from '@/services/api/client';
import type {
  ApiSuccessResponse,
  ListUsersParams,
  UserItem,
  CreateUserInput,
  UpdateUserInput,
  UpdateAccountStatusInput,
} from '@/types';

export const userService = {
  /**
   * List users with search, role filter, status filter, and pagination
   */
  async listUsers(params?: ListUsersParams): Promise<ApiSuccessResponse<UserItem[]>> {
    const res = await apiClient.get<any, ApiSuccessResponse<UserItem[]>>('/users', {
      params,
    });
    return res;
  },

  /**
   * Get single user by ID
   */
  async getUserById(userId: string): Promise<ApiSuccessResponse<UserItem>> {
    const res = await apiClient.get<any, ApiSuccessResponse<UserItem>>(`/users/${userId}`);
    return res;
  },

  /**
   * Create/invite new user (Mentor, Developer, Candidate)
   */
  async createUser(data: CreateUserInput): Promise<ApiSuccessResponse<UserItem>> {
    const res = await apiClient.post<any, ApiSuccessResponse<UserItem>>('/users', data);
    return res;
  },

  /**
   * Admin update user profile fields and role
   */
  async updateUser(userId: string, data: UpdateUserInput): Promise<ApiSuccessResponse<UserItem>> {
    const res = await apiClient.patch<any, ApiSuccessResponse<UserItem>>(`/users/${userId}`, data);
    return res;
  },

  /**
   * Update user account status (ACTIVE, SUSPENDED, DEACTIVATED)
   */
  async updateAccountStatus(
    userId: string,
    data: UpdateAccountStatusInput,
  ): Promise<ApiSuccessResponse<UserItem>> {
    const res = await apiClient.patch<any, ApiSuccessResponse<UserItem>>(`/users/${userId}/status`, data);
    return res;
  },
};

