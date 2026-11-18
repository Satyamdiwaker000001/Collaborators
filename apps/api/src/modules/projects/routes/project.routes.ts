import { Router } from 'express';
import { requirePermission } from '../../../common/auth/index.js';
import { Permissions } from '../../../common/auth/permissions.js';
import type { ProjectController } from '../controllers/project.controller.js';
import type { IProjectRepository } from '../repositories/project-repository.interface.js';

export function createProjectRouter(
  projectController: ProjectController,
  projectRepository?: IProjectRepository,
): Router {
  const router = Router();

  /**
   * Helper to resolve project resource context for permission middleware
   */
  const projectResourceResolver = async (req: import('express').Request) => {
    const rawId = req.params.projectId;
    const projectId = Array.isArray(rawId) ? rawId[0] : rawId;
    if (!projectId || !projectRepository) {
      return { projectId: projectId ?? '' };
    }
    const project = await projectRepository.findById(projectId);
    return {
      projectId,
      teamId: project?.teamId,
    };
  };

  // 1. My projects (assigned to current user)
  router.get(
    '/my',
    requirePermission({
      permission: Permissions.PROJECTS_VIEW_ASSIGNED,
    }),
    projectController.getMyProjects,
  );

  // 2. List projects (with scoping based on role)
  router.get(
    '/',
    requirePermission({
      permission: Permissions.PROJECTS_VIEW_ASSIGNED,
    }),
    projectController.listProjects,
  );

  // 3. Create project (Admin only)
  router.post(
    '/',
    requirePermission({
      permission: Permissions.PROJECTS_CREATE,
    }),
    projectController.createProject,
  );

  // 4. Get project by ID
  router.get(
    '/:projectId',
    requirePermission({
      permission: Permissions.PROJECTS_VIEW_ASSIGNED,
      resource: projectResourceResolver,
    }),
    projectController.getProjectById,
  );

  // 5. Update project (Admin only)
  router.patch(
    '/:projectId',
    requirePermission({
      permission: Permissions.PROJECTS_UPDATE,
      resource: projectResourceResolver,
    }),
    projectController.updateProject,
  );

  // 6. Archive project (Admin only)
  router.post(
    '/:projectId/archive',
    requirePermission({
      permission: Permissions.PROJECTS_ARCHIVE,
      resource: projectResourceResolver,
    }),
    projectController.archiveProject,
  );

  // 7. Delete project (Admin only)
  router.delete(
    '/:projectId',
    requirePermission({
      permission: Permissions.PROJECTS_DELETE,
      resource: projectResourceResolver,
    }),
    projectController.deleteProject,
  );

  // 8. Assign developer to project (Admin only)
  router.post(
    '/:projectId/members',
    requirePermission({
      permission: Permissions.PROJECTS_MEMBERS_ASSIGN,
      resource: projectResourceResolver,
    }),
    projectController.assignMember,
  );

  // 9. Remove developer from project (Admin only)
  router.delete(
    '/:projectId/members/:userId',
    requirePermission({
      permission: Permissions.PROJECTS_MEMBERS_REMOVE,
      resource: projectResourceResolver,
    }),
    projectController.removeMember,
  );

  // 10. View member history (Admin, assigned mentor, assigned developer)
  router.get(
    '/:projectId/members/history',
    requirePermission({
      permission: Permissions.PROJECTS_HISTORY_VIEW,
      resource: projectResourceResolver,
    }),
    projectController.getMemberHistory,
  );

  return router;
}
