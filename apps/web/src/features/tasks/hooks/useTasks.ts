import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { taskService } from '@/services/api/taskService';
import type { ListTasksParams, CreateTaskInput, UpdateTaskInput, TaskStatus } from '@/types';

export const taskQueryKeys = {
  all: ['tasks'] as const,
  lists: () => [...taskQueryKeys.all, 'list'] as const,
  list: (params?: ListTasksParams) => [...taskQueryKeys.lists(), params] as const,
  details: () => [...taskQueryKeys.all, 'detail'] as const,
  detail: (id: string) => [...taskQueryKeys.details(), id] as const,
};

export function useMyLeadScope() {
  return useQuery({
    queryKey: [...taskQueryKeys.all, 'my-lead-scope'] as const,
    queryFn: () => taskService.getMyLeadScope(),
    staleTime: 60_000,
  });
}

export function useTasks(params?: ListTasksParams) {
  return useQuery({
    queryKey: taskQueryKeys.list(params),
    queryFn: () => taskService.listTasks(params),
  });
}

export function useTask(taskId: string) {
  return useQuery({
    queryKey: taskQueryKeys.detail(taskId),
    queryFn: () => taskService.getTaskById(taskId),
    enabled: Boolean(taskId),
  });
}

export function useCreateTask() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateTaskInput) => taskService.createTask(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: taskQueryKeys.lists() });
    },
  });
}

export function useUpdateTask() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ taskId, data }: { taskId: string; data: UpdateTaskInput }) =>
      taskService.updateTask(taskId, data),
    onSuccess: (_, { taskId }) => {
      queryClient.invalidateQueries({ queryKey: taskQueryKeys.lists() });
      queryClient.invalidateQueries({ queryKey: taskQueryKeys.detail(taskId) });
    },
  });
}

export function useUpdateTaskStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ taskId, status }: { taskId: string; status: TaskStatus }) =>
      taskService.updateTaskStatus(taskId, status),
    onSuccess: (_, { taskId }) => {
      queryClient.invalidateQueries({ queryKey: taskQueryKeys.lists() });
      queryClient.invalidateQueries({ queryKey: taskQueryKeys.detail(taskId) });
    },
  });
}

export function useAssignTaskUser() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ taskId, developerId }: { taskId: string; developerId: string }) =>
      taskService.assignUsers(taskId, [developerId]),
    onSuccess: (_, { taskId }) => {
      queryClient.invalidateQueries({ queryKey: taskQueryKeys.lists() });
      queryClient.invalidateQueries({ queryKey: taskQueryKeys.detail(taskId) });
    },
  });
}

export function useAddTaskComment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ taskId, content }: { taskId: string; content: string }) =>
      taskService.addComment(taskId, content),
    onSuccess: (_, { taskId }) => {
      queryClient.invalidateQueries({ queryKey: taskQueryKeys.detail(taskId) });
    },
  });
}

