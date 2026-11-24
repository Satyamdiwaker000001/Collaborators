import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { teamService } from '@/services/api/teamService';
import type { ListTeamsParams, CreateTeamInput, UpdateTeamInput } from '@/types';

export const teamQueryKeys = {
  all: ['teams'] as const,
  lists: () => [...teamQueryKeys.all, 'list'] as const,
  list: (params?: ListTeamsParams) => [...teamQueryKeys.lists(), params] as const,
  my: () => [...teamQueryKeys.all, 'my'] as const,
  details: () => [...teamQueryKeys.all, 'detail'] as const,
  detail: (id: string) => [...teamQueryKeys.details(), id] as const,
};

export function useTeams(params?: ListTeamsParams) {
  return useQuery({
    queryKey: teamQueryKeys.list(params),
    queryFn: () => teamService.listTeams(params),
  });
}

export function useMyTeams() {
  return useQuery({
    queryKey: teamQueryKeys.my(),
    queryFn: () => teamService.getMyTeams(),
  });
}

export function useTeam(teamId: string) {
  return useQuery({
    queryKey: teamQueryKeys.detail(teamId),
    queryFn: () => teamService.getTeamById(teamId),
    enabled: Boolean(teamId),
  });
}

export function useCreateTeam() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateTeamInput) => teamService.createTeam(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: teamQueryKeys.lists() });
    },
  });
}

export function useUpdateTeam() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ teamId, data }: { teamId: string; data: UpdateTeamInput }) =>
      teamService.updateTeam(teamId, data),
    onSuccess: (_, { teamId }) => {
      queryClient.invalidateQueries({ queryKey: teamQueryKeys.lists() });
      queryClient.invalidateQueries({ queryKey: teamQueryKeys.detail(teamId) });
    },
  });
}

export function useArchiveTeam() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (teamId: string) => teamService.archiveTeam(teamId),
    onSuccess: (_, teamId) => {
      queryClient.invalidateQueries({ queryKey: teamQueryKeys.lists() });
      queryClient.invalidateQueries({ queryKey: teamQueryKeys.detail(teamId) });
    },
  });
}

