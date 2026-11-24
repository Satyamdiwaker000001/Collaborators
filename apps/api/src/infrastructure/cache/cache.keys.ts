export const CacheKeys = {
  user: (userId: string) => `user:${userId}`,
  userProfile: (userId: string) => `user:profile:${userId}`,
  userPermissions: (userId: string) => `user:permissions:${userId}`,
  team: (teamId: string) => `team:${teamId}`,
  teamMembers: (teamId: string) => `team:members:${teamId}`,
  project: (projectId: string) => `project:${projectId}`,
  projectPhases: (projectId: string) => `project:phases:${projectId}`,
  task: (taskId: string) => `task:${taskId}`,
} as const;

export const CachePrefixes = {
  user: 'user:',
  team: 'team:',
  project: 'project:',
  task: 'task:',
} as const;
