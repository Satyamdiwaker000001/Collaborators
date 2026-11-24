import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/services/api/client';
import type {
  RecruitmentDrive,
  ApplicationItem,
} from '../types';

export function useRecruitmentStats() {
  return useQuery({
    queryKey: ['recruitment', 'overview-stats'],
    queryFn: async () => {
      const res: any = await apiClient.get(
        '/recruitment/overview/stats'
      );
      return res?.data ?? res;
    },
    staleTime: 30000,
  });
}

export function useRecruitmentApplications(params?: {
  driveId?: string;
  status?: string;
  search?: string;
}) {
  return useQuery({
    queryKey: ['recruitment', 'applications', params],
    queryFn: async () => {
      const res: any = await apiClient.get(
        '/recruitment/applications',
        { params }
      );
      if (Array.isArray(res)) return res;
      if (Array.isArray(res?.data)) return res.data;
      if (Array.isArray(res?.data?.data)) return res.data.data;
      return [];
    },
    staleTime: 15000,
  });
}

export function useRecruitmentDrives(params?: { status?: string; search?: string }) {
  return useQuery({
    queryKey: ['recruitment', 'drives', params],
    queryFn: async () => {
      const res: any = await apiClient.get(
        '/recruitment/drives',
        { params }
      );
      if (Array.isArray(res)) return res;
      if (Array.isArray(res?.data)) return res.data;
      if (Array.isArray(res?.data?.data)) return res.data.data;
      return [];
    },
    staleTime: 30000,
  });
}

export function useCreateRecruitmentDrive() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: {
      name: string;
      description?: string;
      status?: 'DRAFT' | 'OPEN' | 'CLOSED' | 'ARCHIVED';
      opensAt?: string;
      closesAt?: string;
    }) => {
      const res = await apiClient.post<{ success: boolean; data: RecruitmentDrive }>(
        '/recruitment/drives',
        data
      );
      return res.data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['recruitment', 'drives'] });
      queryClient.invalidateQueries({ queryKey: ['recruitment', 'overview-stats'] });
      queryClient.invalidateQueries({ queryKey: ['public-recruitment'] });
    },
  });
}

export function useUpdateDriveStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      driveId,
      status,
    }: {
      driveId: string;
      status: 'DRAFT' | 'OPEN' | 'CLOSED' | 'ARCHIVED';
    }) => {
      const res = await apiClient.patch<{ success: boolean; data: RecruitmentDrive }>(
        `/recruitment/drives/${driveId}`,
        { status }
      );
      return res.data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['recruitment', 'drives'] });
      queryClient.invalidateQueries({ queryKey: ['recruitment', 'overview-stats'] });
      queryClient.invalidateQueries({ queryKey: ['public-recruitment'] });
    },
  });
}

export function useUpdateApplicationStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      applicationId,
      status,
      notes,
    }: {
      applicationId: string;
      status: string;
      notes?: string;
    }) => {
      const res = await apiClient.patch<{ success: boolean; data: ApplicationItem }>(
        `/recruitment/applications/${applicationId}/status`,
        { status, notes }
      );
      return res.data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['recruitment', 'applications'] });
      queryClient.invalidateQueries({ queryKey: ['recruitment', 'overview-stats'] });
    },
  });
}

export function useApplicationATSEvaluation(applicationId?: string) {
  return useQuery({
    queryKey: ['recruitment', 'application-ats', applicationId],
    queryFn: async () => {
      if (!applicationId) return null;
      const res: any = await apiClient.get(`/recruitment/applications/${applicationId}/ats-evaluation`);
      return res?.data ?? res;
    },
    enabled: Boolean(applicationId),
    staleTime: 60000,
  });
}

export function useScheduleInterview() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      applicationId,
      scheduledAt,
      durationMinutes,
      mode,
      locationOrUrl,
    }: {
      applicationId: string;
      scheduledAt: string;
      durationMinutes?: number;
      mode?: string;
      locationOrUrl?: string;
    }) => {
      const res: any = await apiClient.post(`/recruitment/applications/${applicationId}/interviews`, {
        scheduledAt,
        durationMinutes,
        mode,
        locationOrUrl,
      });
      return res?.data?.data || res?.data || res;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['recruitment', 'applications'] });
    },
  });
}

export function useSubmitInterviewMarks() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      interviewId,
      rating,
      recommendation,
      feedback,
    }: {
      interviewId: string;
      rating: number;
      recommendation?: string;
      feedback?: string;
    }) => {
      const res: any = await apiClient.post(`/recruitment/interviews/${interviewId}/marks`, {
        rating,
        recommendation,
        feedback,
      });
      return res?.data?.data || res?.data || res;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['recruitment', 'applications'] });
    },
  });
}

export function useDriveMeritQualification(driveId?: string) {
  return useQuery({
    queryKey: ['recruitment', 'drive-merit-rule', driveId],
    queryFn: async () => {
      if (!driveId) return null;
      const res: any = await apiClient.get(`/recruitment/drives/${driveId}/merit-qualification`);
      return res?.data?.data || res?.data || null;
    },
    enabled: Boolean(driveId),
  });
}

export function useApplyMeritQualification() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      driveId,
      cutoffType,
      cutoffValue,
    }: {
      driveId: string;
      cutoffType: 'PERCENTAGE' | 'SCORE';
      cutoffValue: number;
    }) => {
      const res: any = await apiClient.post(`/recruitment/drives/${driveId}/merit-qualification`, {
        cutoffType,
        cutoffValue,
      });
      return res?.data?.data || res?.data || res;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['recruitment', 'drive-merit-rule', variables.driveId] });
    },
  });
}

export function useBatchRecruitCandidates() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      driveId,
      applicationIds,
    }: {
      driveId: string;
      applicationIds: string[];
    }) => {
      const res: any = await apiClient.post(`/recruitment/drives/${driveId}/recruit-candidates`, {
        applicationIds,
      });
      return res?.data?.data || res?.data || res;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['recruitment', 'applications'] });
      queryClient.invalidateQueries({ queryKey: ['recruitment', 'overview-stats'] });
      queryClient.invalidateQueries({ queryKey: ['members'] });
    },
  });
}
