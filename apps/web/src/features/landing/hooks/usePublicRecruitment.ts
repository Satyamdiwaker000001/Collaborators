import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  publicRecruitmentService,
  type SubmitApplicationPayload,
} from '@/services/api/publicRecruitmentService';

export const publicRecruitmentQueryKeys = {
  all: ['public-recruitment'] as const,
  portalStatus: () => [...publicRecruitmentQueryKeys.all, 'portal-status'] as const,
  drives: () => [...publicRecruitmentQueryKeys.all, 'drives'] as const,
  drive: (id: string) => [...publicRecruitmentQueryKeys.all, 'drive', id] as const,
};

export function usePublicPortalStatus() {
  return useQuery({
    queryKey: publicRecruitmentQueryKeys.portalStatus(),
    queryFn: () => publicRecruitmentService.getPortalStatus(),
    staleTime: 15000,
  });
}

export function usePublicOpenDrives() {
  return useQuery({
    queryKey: publicRecruitmentQueryKeys.drives(),
    queryFn: () => publicRecruitmentService.listOpenDrives(),
    staleTime: 30000,
  });
}

export function usePublicOpenDrive(driveId?: string) {
  return useQuery({
    queryKey: publicRecruitmentQueryKeys.drive(driveId || ''),
    queryFn: () => publicRecruitmentService.getOpenDriveById(driveId!),
    enabled: Boolean(driveId),
  });
}

export function useSubmitCandidateApplication() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      driveId,
      payload,
    }: {
      driveId: string;
      payload: SubmitApplicationPayload;
    }) => publicRecruitmentService.submitApplication(driveId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: publicRecruitmentQueryKeys.all });
      queryClient.invalidateQueries({ queryKey: ['recruitment', 'applications'] });
      queryClient.invalidateQueries({ queryKey: ['recruitment', 'overview-stats'] });
      queryClient.invalidateQueries({ queryKey: ['recruitment', 'drives'] });
    },
  });
}
