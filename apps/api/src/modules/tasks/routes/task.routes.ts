import { Router } from 'express';
import { requirePermission } from '../../../common/auth/index.js';
import { Permissions } from '../../../common/auth/permissions.js';
import type { IProjectRepository } from '../../projects/repositories/project-repository.interface.js';
import type { TaskController } from '../controllers/task.controller.js';
import type { IMilestoneRepository, ITaskRepository } from '../repositories/task-repository.interface.js';

export function createTaskRouter(
  taskController: TaskController,
  taskRepository?: ITaskRepository,
  projectRepository?: IProjectRepository,
  milestoneRepository?: IMilestoneRepository,
): { taskRouter: Router; projectMilestonesRouter: Router } {
  const taskRouter = Router();
  const projectMilestonesRouter = Router({ mergeParams: true });

  // Resource resolver for task routes
  const taskResourceResolver = async (req: import('express').Request) => {
    const rawId = req.params.taskId;
    const taskId = Array.isArray(rawId) ? rawId[0] : rawId;
    if (!taskId || !taskRepository) {
      return { resourceType: 'task', resourceId: taskId };
    }
    const task = await taskRepository.findById(taskId);
    if (!task) {
      return { resourceType: 'task', resourceId: taskId };
    }
    const project = projectRepository ? await projectRepository.findById(task.projectId) : null;
    const activeAssignments = await taskRepository.findAssignmentsByTask(taskId, true);
    const isAssigned = req.user ? activeAssignments.some((a) => a.userId === req.user?.id) : false;
    return {
      resourceType: 'task',
      resourceId: taskId,
      projectId: task.projectId,
      teamId: project?.teamId,
      ownerId: task.createdById,
      assigneeId: isAssigned && req.user ? req.user.id : undefined,
    };
  };

  // Resource resolver for project/milestone routes
  const projectResourceResolver = async (req: import('express').Request) => {
    const rawProjectId = req.params.projectId;
    const projectId = Array.isArray(rawProjectId) ? rawProjectId[0] : rawProjectId;
    if (!projectId || !projectRepository) {
      return { projectId };
    }
    const project = await projectRepository.findById(projectId);
    return {
      projectId,
      teamId: project?.teamId,
    };
  };

  // ==========================================
  // PROJECT MILESTONE ROUTES (/projects/:projectId/milestones)
  // ==========================================

  projectMilestonesRouter.post(
    '/',
    requirePermission({
      permission: Permissions.MILESTONES_CREATE,
      resource: projectResourceResolver,
    }),
    taskController.createMilestone,
  );

  projectMilestonesRouter.get(
    '/',
    requirePermission({
      permission: Permissions.MILESTONES_VIEW,
      resource: projectResourceResolver,
    }),
    taskController.listMilestonesByProject,
  );

  projectMilestonesRouter.get(
    '/:milestoneId',
    requirePermission({
      permission: Permissions.MILESTONES_VIEW,
      resource: projectResourceResolver,
    }),
    taskController.getMilestoneById,
  );

  projectMilestonesRouter.patch(
    '/:milestoneId',
    requirePermission({
      permission: Permissions.MILESTONES_UPDATE,
      resource: projectResourceResolver,
    }),
    taskController.updateMilestone,
  );

  projectMilestonesRouter.delete(
    '/:milestoneId',
    requirePermission({
      permission: Permissions.MILESTONES_DELETE,
      resource: projectResourceResolver,
    }),
    taskController.deleteMilestone,
  );

  // ==========================================
  // TASK ROUTES (/tasks)
  // ==========================================

  // 1. List accessible tasks
  taskRouter.get(
    '/',
    requirePermission({
      permission: Permissions.TASKS_VIEW_ASSIGNED,
    }),
    taskController.listTasks,
  );

  // 2. Create task
  taskRouter.post(
    '/',
    requirePermission({
      permission: Permissions.TASKS_CREATE,
      resource: async (req) => {
        const projectId = req.body?.projectId;
        if (!projectId || !projectRepository) return { projectId };
        const project = await projectRepository.findById(projectId);
        return { projectId, teamId: project?.teamId };
      },
    }),
    taskController.createTask,
  );

  // 3. Get task details
  taskRouter.get(
    '/:taskId',
    requirePermission({
      permission: Permissions.TASKS_VIEW_ASSIGNED,
      resource: taskResourceResolver,
    }),
    taskController.getTaskById,
  );

  // 4. Update task metadata
  taskRouter.patch(
    '/:taskId',
    requirePermission({
      permission: Permissions.TASKS_UPDATE,
      resource: taskResourceResolver,
    }),
    taskController.updateTask,
  );

  // 5. Update task status
  taskRouter.patch(
    '/:taskId/status',
    requirePermission({
      permission: Permissions.TASKS_STATUS_UPDATE,
      resource: taskResourceResolver,
    }),
    taskController.updateTaskStatus,
  );

  // 6. Archive task
  taskRouter.post(
    '/:taskId/archive',
    requirePermission({
      permission: Permissions.TASKS_ARCHIVE,
      resource: taskResourceResolver,
    }),
    taskController.archiveTask,
  );

  // 7. Delete task
  taskRouter.delete(
    '/:taskId',
    requirePermission({
      permission: Permissions.TASKS_DELETE,
      resource: taskResourceResolver,
    }),
    taskController.deleteTask,
  );

  // 8. Assign users to task
  taskRouter.post(
    '/:taskId/assignees',
    requirePermission({
      permission: Permissions.TASKS_ASSIGN,
      resource: taskResourceResolver,
    }),
    taskController.assignUsers,
  );

  // 9. Remove user from task
  taskRouter.delete(
    '/:taskId/assignees/:developerId',
    requirePermission({
      permission: Permissions.TASKS_ASSIGN,
      resource: taskResourceResolver,
    }),
    taskController.unassignUser,
  );

  // 10. Create subtask
  taskRouter.post(
    '/:taskId/subtasks',
    requirePermission({
      permission: Permissions.TASKS_CREATE,
      resource: taskResourceResolver,
    }),
    taskController.createSubtask,
  );

  // 11. Add task dependency
  taskRouter.post(
    '/:taskId/dependencies',
    requirePermission({
      permission: Permissions.TASKS_UPDATE,
      resource: taskResourceResolver,
    }),
    taskController.addDependency,
  );

  // 12. Remove task dependency
  taskRouter.delete(
    '/:taskId/dependencies/:dependsOnTaskId',
    requirePermission({
      permission: Permissions.TASKS_UPDATE,
      resource: taskResourceResolver,
    }),
    taskController.removeDependency,
  );

  // 13. Submit task work
  taskRouter.post(
    '/:taskId/submissions',
    requirePermission({
      permission: Permissions.TASKS_WORK_SUBMIT,
      resource: taskResourceResolver,
    }),
    taskController.submitWork,
  );

  // 14. Review task submission
  taskRouter.post(
    '/:taskId/reviews',
    requirePermission({
      permission: Permissions.TASKS_SUBMISSION_REVIEW,
      resource: taskResourceResolver,
    }),
    taskController.reviewSubmission,
  );

  // 15. Comments
  taskRouter.post(
    '/:taskId/comments',
    requirePermission({
      permission: Permissions.TASKS_COMMENT,
      resource: taskResourceResolver,
    }),
    taskController.addComment,
  );

  taskRouter.get(
    '/:taskId/comments',
    requirePermission({
      permission: Permissions.TASKS_VIEW_ASSIGNED,
      resource: taskResourceResolver,
    }),
    taskController.getComments,
  );

  // 16. Activity History
  taskRouter.get(
    '/:taskId/history',
    requirePermission({
      permission: Permissions.TASKS_HISTORY_VIEW,
      resource: taskResourceResolver,
    }),
    taskController.getActivityHistory,
  );

  return { taskRouter, projectMilestonesRouter };
}

