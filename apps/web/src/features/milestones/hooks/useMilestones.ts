import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { milestoneService } from '@/services/api/milestoneService';
import type { CreateMilestoneInput, UpdateMilestoneInput } from '@/types';

export const milestoneQueryKeys = {
  all: ['milestones'] as const,
  byProject: (projectId: string) => [...milestoneQueryKeys.all, 'project', projectId] as const,
  detail: (projectId: string, milestoneId: string) => [...milestoneQueryKeys.all, projectId, milestoneId] as const,
};

export function useProjectMilestones(projectId: string) {
  return useQuery({
    queryKey: milestoneQueryKeys.byProject(projectId),
    queryFn: () => milestoneService.listMilestonesByProject(projectId),
    enabled: Boolean(projectId),
  });
}

export function useCreateMilestone(projectId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateMilestoneInput) => milestoneService.createMilestone(projectId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: milestoneQueryKeys.byProject(projectId) });
    },
  });
}

export function useUpdateMilestone(projectId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ milestoneId, data }: { milestoneId: string; data: UpdateMilestoneInput }) =>
      milestoneService.updateMilestone(projectId, milestoneId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: milestoneQueryKeys.byProject(projectId) });
    },
  });
}

