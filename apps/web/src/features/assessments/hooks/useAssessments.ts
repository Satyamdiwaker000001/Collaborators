import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { assessmentService } from '@/services/api/assessmentService';
import type { CreateAssessmentInput, UploadQuestionPaperInput } from '@/types';

export const assessmentQueryKeys = {
  all: ['assessments'] as const,
  lists: () => [...assessmentQueryKeys.all, 'list'] as const,
  detail: (id: string) => [...assessmentQueryKeys.all, 'detail', id] as const,
  assignments: (assessmentId?: string) => [...assessmentQueryKeys.all, 'assignments', assessmentId] as const,
  invigilations: () => [...assessmentQueryKeys.all, 'invigilations'] as const,
  results: (assessmentId: string) => [...assessmentQueryKeys.all, 'results', assessmentId] as const,
  applications: () => [...assessmentQueryKeys.all, 'applications'] as const,
};

export function useAssessments() {
  return useQuery({
    queryKey: assessmentQueryKeys.lists(),
    queryFn: () => assessmentService.listAssessments(),
  });
}

export function useApplications() {
  return useQuery({
    queryKey: assessmentQueryKeys.applications(),
    queryFn: () => assessmentService.listApplications(),
  });
}

export function useScreenApplication() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: { status: string; screeningNotes?: string } }) =>
      assessmentService.screenApplication(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: assessmentQueryKeys.applications() });
    },
  });
}


export function useAssessmentDetail(id: string) {
  return useQuery({
    queryKey: assessmentQueryKeys.detail(id),
    queryFn: () => assessmentService.getAdminDetail(id),
    enabled: Boolean(id),
  });
}

export function useAssessmentAssignments(assessmentId?: string) {
  return useQuery({
    queryKey: assessmentQueryKeys.assignments(assessmentId),
    queryFn: () => assessmentService.listAssignments(assessmentId),
  });
}

export function useInvigilations() {
  return useQuery({
    queryKey: assessmentQueryKeys.invigilations(),
    queryFn: () => assessmentService.listInvigilations(),
    refetchInterval: 5000, // Poll active surveillance every 5 seconds
  });
}

export function useAssessmentResults(assessmentId: string) {
  return useQuery({
    queryKey: assessmentQueryKeys.results(assessmentId),
    queryFn: () => assessmentService.listResults(assessmentId),
    enabled: Boolean(assessmentId),
  });
}

export function useAllEvaluations() {
  return useQuery({
    queryKey: ['assessments', 'all-evaluations'],
    queryFn: async () => {
      const res = await assessmentService.listAllEvaluations();
      return res.data || [];
    },
    refetchInterval: 10000,
  });
}

export function useAssignAssessment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: { assessmentId: string; candidateEmail: string; candidateName: string }) =>
      assessmentService.assignAssessment(data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: assessmentQueryKeys.assignments(variables.assessmentId) });
      queryClient.invalidateQueries({ queryKey: assessmentQueryKeys.assignments(undefined) });
    },
  });
}

export function useBulkAssignAssessment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: {
      assessmentId: string;
      driveId?: string;
      candidates?: Array<{ candidateEmail: string; candidateName: string }>;
    }) => assessmentService.bulkAssignAssessment(data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: assessmentQueryKeys.assignments(variables.assessmentId) });
      queryClient.invalidateQueries({ queryKey: assessmentQueryKeys.assignments(undefined) });
      queryClient.invalidateQueries({ queryKey: ['recruitment'] });
    },
  });
}


export function useCreateAssessment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateAssessmentInput) => assessmentService.createAssessment(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: assessmentQueryKeys.lists() });
    },
  });
}

export function useUploadQuestionPaper() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: UploadQuestionPaperInput) => assessmentService.uploadQuestionPaper(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: assessmentQueryKeys.lists() });
    },
  });
}

export function usePublishAssessment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => assessmentService.publishAssessment(id),
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: assessmentQueryKeys.lists() });
      queryClient.invalidateQueries({ queryKey: assessmentQueryKeys.detail(id) });
    },
  });
}

export function useCloseAssessment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, driveId }: { id: string; driveId?: string }) =>
      assessmentService.closeAssessment(id, driveId),
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: assessmentQueryKeys.lists() });
      queryClient.invalidateQueries({ queryKey: assessmentQueryKeys.detail(id) });
      queryClient.invalidateQueries({ queryKey: ['recruitment'] });
    },
  });
}

export function useDriveShortlistedCandidates(driveId?: string) {
  return useQuery({
    queryKey: ['recruitment', 'drives', driveId, 'shortlisted-candidates'],
    queryFn: async () => {
      if (!driveId) return null;
      const res: any = await assessmentService.getDriveShortlisted(driveId);
      return res?.data ?? res;
    },
    enabled: Boolean(driveId),
  });
}

