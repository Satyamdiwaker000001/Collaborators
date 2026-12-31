import { useQuery } from '@tanstack/react-query';
import { apiClient } from './client';

export interface PublicProjectTeam {
  name: string;
  description: string | null;
  mentors: string[];
  teamLeader: string | null;
  developers: string[];
}

export interface PublicProject {
  id: string;
  name: string;
  description: string | null;
  completedAt: string | null;
  liveUrl: string | null;
  previewImageUrl?: string | null;
  teams: PublicProjectTeam[];
}

export const publicProjectsService = {
  async listCompletedProjects(): Promise<PublicProject[]> {
    const res: any = await apiClient.get('/public/projects');
    if (Array.isArray(res?.data)) return res.data;
    if (Array.isArray(res)) return res;
    return [];
  },
};

export function usePublicProjects() {
  return useQuery({
    queryKey: ['public-projects'],
    queryFn: () => publicProjectsService.listCompletedProjects(),
    staleTime: 60_000,
    retry: 1,
  });
}
