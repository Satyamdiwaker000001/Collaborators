import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { projectService } from '@/services/api/projectService';
import type { ListProjectsParams, CreateProjectInput, UpdateProjectInput } from '@/types';

export const projectQueryKeys = {
  all: ['projects'] as const,
  lists: () => [...projectQueryKeys.all, 'list'] as const,
  list: (params?: ListProjectsParams) => [...projectQueryKeys.lists(), params] as const,
  my: () => [...projectQueryKeys.all, 'my'] as const,
  details: () => [...projectQueryKeys.all, 'detail'] as const,
  detail: (id: string) => [...projectQueryKeys.details(), id] as const,
  documents: (id: string) => [...projectQueryKeys.all, 'documents', id] as const,
  tracker: () => [...projectQueryKeys.all, 'tracker'] as const,
  leaderboard: () => [...projectQueryKeys.all, 'leaderboard'] as const,
  analytics: (window: string, teamId: string) =>
    [...projectQueryKeys.all, 'analytics', window, teamId] as const,
};

export function useProjects(params?: ListProjectsParams) {
  return useQuery({
    queryKey: projectQueryKeys.list(params),
    queryFn: () => projectService.listProjects(params),
  });
}

export function useMyProjects() {
  return useQuery({
    queryKey: projectQueryKeys.my(),
    queryFn: () => projectService.getMyProjects(),
  });
}

export function useProject(projectId: string) {
  return useQuery({
    queryKey: projectQueryKeys.detail(projectId),
    queryFn: () => projectService.getProjectById(projectId),
    enabled: Boolean(projectId),
  });
}

export function useCreateProject() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateProjectInput) => projectService.createProject(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: projectQueryKeys.lists() });
    },
  });
}

export function useUpdateProject() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ projectId, data }: { projectId: string; data: UpdateProjectInput }) =>
      projectService.updateProject(projectId, data),
    onSuccess: (_, { projectId }) => {
      queryClient.invalidateQueries({ queryKey: projectQueryKeys.lists() });
      queryClient.invalidateQueries({ queryKey: projectQueryKeys.detail(projectId) });
    },
  });
}

export function useArchiveProject() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (projectId: string) => projectService.archiveProject(projectId),
    onSuccess: (_, projectId) => {
      queryClient.invalidateQueries({ queryKey: projectQueryKeys.lists() });
      queryClient.invalidateQueries({ queryKey: projectQueryKeys.detail(projectId) });
    },
  });
}

export function useProgressTracker() {
  return useQuery({
    queryKey: projectQueryKeys.tracker(),
    queryFn: () => projectService.getProgressTracker(),
  });
}

export function useLeaderboard() {
  return useQuery({
    queryKey: projectQueryKeys.leaderboard(),
    queryFn: () => projectService.getLeaderboard(),
  });
}

export function useProjectAnalytics(
  window: 'ALL' | '30D' | '90D' | 'YEAR' = 'ALL',
  teamId: string = 'ALL',
) {
  return useQuery({
    queryKey: projectQueryKeys.analytics(window, teamId),
    queryFn: () => projectService.getAnalytics({ window, teamId }),
  });
}

export function useProjectDocuments(projectId: string) {
  return useQuery({
    queryKey: projectQueryKeys.documents(projectId),
    queryFn: () => projectService.listDocuments(projectId),
    enabled: Boolean(projectId),
  });
}

export function useUploadProjectDocument(projectId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: {
      category: string;
      title: string;
      filename: string;
      contentBase64: string;
      contentType: string;
    }) => projectService.uploadDocument(projectId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: projectQueryKeys.documents(projectId) });
    },
  });
}

