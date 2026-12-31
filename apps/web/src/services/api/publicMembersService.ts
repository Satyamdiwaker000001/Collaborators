import { useQuery } from '@tanstack/react-query';
import { apiClient } from './client';

export interface PublicMember {
  id: string;
  name: string;
  role: 'MENTOR' | 'DEVELOPER';
  status: 'ACTIVE' | 'INACTIVE';
  avatarUrl: string | null;
  bio: string | null;
  department: string | null;
  githubUrl: string | null;
  linkedinUrl: string | null;
  joinedAt: string | null;
}

export const publicMembersService = {
  async listMembers(): Promise<PublicMember[]> {
    const res: any = await apiClient.get('/public/members');
    if (Array.isArray(res?.data)) return res.data;
    if (Array.isArray(res)) return res;
    return [];
  },
};

export function usePublicMembers() {
  return useQuery({
    queryKey: ['public-members'],
    queryFn: () => publicMembersService.listMembers(),
    staleTime: 60_000,
    retry: 1,
  });
}
