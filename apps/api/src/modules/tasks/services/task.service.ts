import type { AuthenticatedUser } from '../../../common/auth/index.js';
import { Roles } from '../../../common/auth/roles.js';
import type { IProjectRepository } from '../../projects/repositories/project-repository.interface.js';
import type { IUserRepository } from '../../users/repositories/user-repository.interface.js';
import {
  type Milestone,
  type MilestoneResponse,
  type ReviewDecision,
  type Task,
  type TaskActivity,
  type TaskAssigneeResponse,
  type TaskComment,
  type TaskResponse,
  type TaskReview,
  type TaskStatus,
  type TaskSubmission,
  MilestoneStatuses,
  ReviewDecisions,
  TaskStatuses,
  toMilestoneResponse,
  toTaskResponse,
} from '../domain/task.types.js';
import type {
  AddTaskCommentDto,
  AssignTaskUsersDto,
  CreateMilestoneDto,
  CreateSubtaskDto,
  CreateTaskDto,
  ListTasksQueryDto,
  ReviewTaskSubmissionDto,
  SubmitTaskWorkDto,
  UpdateMilestoneDto,
  UpdateTaskDto,
  UpdateTaskStatusDto,
} from '../dto/task.schemas.js';
import type {
  IMilestoneRepository,
  ITaskRepository,
  PaginatedResult,
} from '../repositories/task-repository.interface.js';

export class TaskServiceError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly code: string,
  ) {
    super(message);
    this.name = 'TaskServiceError';
  }
}

export class TaskService {
  constructor(
    private readonly milestoneRepository: IMilestoneRepository,
    private readonly taskRepository: ITaskRepository,
    private readonly projectRepository: IProjectRepository,
    private readonly userRepository: IUserRepository,
  ) {}

  // ==========================================
  // MILESTONE OPERATIONS
  // ==========================================

  /**
   * Create milestone under a project.
   * Access: ADMIN or assigned MENTOR (of parent team).
   */
  async createMilestone(
    projectId: string,
    dto: CreateMilestoneDto,
    currentUser: AuthenticatedUser,
  ): Promise<MilestoneResponse> {
    const project = await this.verifyProjectAccess(projectId, currentUser, true);

    if (project.status === 'ARCHIVED' || project.archivedAt !== null) {
      throw new TaskServiceError(400, 'Cannot create milestone in an archived project', 'PROJECT_ARCHIVED');
    }

    const milestone = await this.milestoneRepository.create({
      projectId,
      title: dto.title,
      description: dto.description ?? null,
      startDate: dto.startDate ?? null,
      dueDate: dto.dueDate ?? null,
      status: dto.status,
      createdById: currentUser.id,
    });

    return toMilestoneResponse(milestone, { taskCount: 0, completedTaskCount: 0 });
  }

  /**
   * Get milestone by ID with computed completion percentage.
   */
  async getMilestoneById(
    milestoneId: string,
    currentUser: AuthenticatedUser,
  ): Promise<MilestoneResponse> {
    const milestone = await this.milestoneRepository.findById(milestoneId);
    if (!milestone) {
      throw new TaskServiceError(404, 'Milestone not found', 'NOT_FOUND');
    }

    await this.verifyProjectAccess(milestone.projectId, currentUser, false);

    const tasks = await this.taskRepository.findByMilestone(milestoneId);
    const nonCancelled = tasks.filter((t) => t.status !== TaskStatuses.CANCELLED);
    const completedCount = nonCancelled.filter((t) => t.status === TaskStatuses.COMPLETED).length;
    const progress = nonCancelled.length > 0 ? Math.round((completedCount / nonCancelled.length) * 100) : 0;
    const computedStatus = progress === 100 && nonCancelled.length > 0 ? MilestoneStatuses.COMPLETED : milestone.status;

    return toMilestoneResponse(
      { ...milestone, completionPercentage: progress, status: computedStatus },
      { taskCount: nonCancelled.length, completedTaskCount: completedCount },
    );
  }

  /**
   * List milestones for a project.
   */
  async listMilestonesByProject(
    projectId: string,
    currentUser: AuthenticatedUser,
  ): Promise<MilestoneResponse[]> {
    await this.verifyProjectAccess(projectId, currentUser, false);

    const milestones = await this.milestoneRepository.findByProject(projectId);
    const responses: MilestoneResponse[] = [];

    for (const m of milestones) {
      const tasks = await this.taskRepository.findByMilestone(m.id);
      const nonCancelled = tasks.filter((t) => t.status !== TaskStatuses.CANCELLED);
      const completedCount = nonCancelled.filter((t) => t.status === TaskStatuses.COMPLETED).length;
      const progress = nonCancelled.length > 0 ? Math.round((completedCount / nonCancelled.length) * 100) : 0;
      const computedStatus = progress === 100 && nonCancelled.length > 0 ? MilestoneStatuses.COMPLETED : m.status;
      responses.push(
        toMilestoneResponse(
          { ...m, completionPercentage: progress, status: computedStatus },
          { taskCount: nonCancelled.length, completedTaskCount: completedCount },
        ),
      );
    }

    return responses;
  }

  /**
   * Update milestone.
   */
  async updateMilestone(
    milestoneId: string,
    dto: UpdateMilestoneDto,
    currentUser: AuthenticatedUser,
  ): Promise<MilestoneResponse> {
    const milestone = await this.milestoneRepository.findById(milestoneId);
    if (!milestone) {
      throw new TaskServiceError(404, 'Milestone not found', 'NOT_FOUND');
    }

    await this.verifyProjectAccess(milestone.projectId, currentUser, true);

    const effectiveStartDate = dto.startDate !== undefined ? dto.startDate : milestone.startDate;
    const effectiveDueDate = dto.dueDate !== undefined ? dto.dueDate : milestone.dueDate;
    if (effectiveStartDate && effectiveDueDate && new Date(effectiveStartDate) > new Date(effectiveDueDate)) {
      throw new TaskServiceError(400, 'Milestone dueDate cannot be before startDate', 'INVALID_DATES');
    }

    const patch: Partial<Omit<Milestone, 'id' | 'projectId' | 'createdById' | 'createdAt'>> = {};
    if (dto.title !== undefined) patch.title = dto.title;
    if (dto.description !== undefined) patch.description = dto.description;
    if (dto.startDate !== undefined) patch.startDate = dto.startDate;
    if (dto.dueDate !== undefined) patch.dueDate = dto.dueDate;
    if (dto.status !== undefined) patch.status = dto.status;

    const updated = await this.milestoneRepository.update(milestoneId, patch);
    if (!updated) {
      throw new TaskServiceError(404, 'Milestone not found', 'NOT_FOUND');
    }

    const tasks = await this.taskRepository.findByMilestone(milestoneId);
    const completedCount = tasks.filter((t) => t.status === TaskStatuses.COMPLETED).length;
    const progress = tasks.length > 0 ? Math.round((completedCount / tasks.length) * 100) : updated.completionPercentage;

    return toMilestoneResponse(
      { ...updated, completionPercentage: progress },
      { taskCount: tasks.length, completedTaskCount: completedCount },
    );
  }

  /**
   * Delete milestone (soft delete).
   */
  async deleteMilestone(milestoneId: string, currentUser: AuthenticatedUser): Promise<boolean> {
    const milestone = await this.milestoneRepository.findById(milestoneId);
    if (!milestone) {
      throw new TaskServiceError(404, 'Milestone not found', 'NOT_FOUND');
    }

    await this.verifyProjectAccess(milestone.projectId, currentUser, true);

    // Disassociate ALL tasks attached to this milestone (including archived and soft-deleted)
    // to prevent any dangling or inconsistent milestone references
    const tasks = await this.taskRepository.findByMilestone(milestoneId, true);
    for (const t of tasks) {
      await this.taskRepository.update(t.id, { milestoneId: null }, true);
    }

    return await this.milestoneRepository.softDelete(milestoneId);
  }

  // ==========================================
  // TASK OPERATIONS
  // ==========================================

  /**
   * Create task.
   * Access: ADMIN or assigned MENTOR.
   */
  async createTask(dto: CreateTaskDto, currentUser: AuthenticatedUser): Promise<TaskResponse> {
    const project = await this.verifyProjectAccess(dto.projectId, currentUser, true);

    if (project.status === 'ARCHIVED' || project.archivedAt !== null) {
      throw new TaskServiceError(400, 'Cannot create tasks in an archived project', 'PROJECT_ARCHIVED');
    }

    // Validate milestone if provided
    if (dto.milestoneId) {
      const milestone = await this.milestoneRepository.findById(dto.milestoneId);
      if (!milestone) {
        throw new TaskServiceError(404, 'Milestone not found', 'MILESTONE_NOT_FOUND');
      }
      if (milestone.projectId !== dto.projectId) {
        throw new TaskServiceError(400, 'Milestone belongs to a different project', 'CROSS_PROJECT_MILESTONE');
      }
    }

    // Validate parent task if provided
    if (dto.parentTaskId) {
      const parent = await this.taskRepository.findById(dto.parentTaskId);
      if (!parent) {
        throw new TaskServiceError(404, 'Parent task not found', 'PARENT_NOT_FOUND');
      }
      if (parent.projectId !== dto.projectId) {
        throw new TaskServiceError(400, 'Parent task belongs to a different project', 'CROSS_PROJECT_PARENT');
      }
      if (parent.parentTaskId !== null) {
        throw new TaskServiceError(400, 'Subtasks cannot be nested deeper than 1 level', 'NESTED_SUBTASKS_FORBIDDEN');
      }
    }

    // Create task
    const task = await this.taskRepository.create({
      projectId: dto.projectId,
      milestoneId: dto.milestoneId ?? null,
      parentTaskId: dto.parentTaskId ?? null,
      title: dto.title,
      description: dto.description ?? null,
      priority: dto.priority,
      status: TaskStatuses.TODO,
      startDate: dto.startDate ?? null,
      dueDate: dto.dueDate ?? null,
      estimatedHours: dto.estimatedHours ?? null,
      createdById: currentUser.id,
    });

    // Assign initial developers if provided
    const assignees: TaskAssigneeResponse[] = [];
    if (dto.assigneeIds && dto.assigneeIds.length > 0) {
      for (const devId of dto.assigneeIds) {
        const assigned = await this.assignDeveloperInternal(task, devId, currentUser);
        assignees.push(assigned);
      }
    }

    // Add initial dependencies if provided
    if (dto.dependsOnTaskIds && dto.dependsOnTaskIds.length > 0) {
      for (const depId of dto.dependsOnTaskIds) {
        await this.addDependency(task.id, depId, currentUser);
      }
    }

    await this.taskRepository.logActivity({
      taskId: task.id,
      actorId: currentUser.id,
      action: 'CREATED',
      field: null,
      oldValue: null,
      newValue: null,
      notes: 'Task created',
    });

    return toTaskResponse(task, { assignees, dependencies: dto.dependsOnTaskIds ?? [] });
  }

  /**
   * Create subtask under an existing parent task.
   */
  async createSubtask(
    parentTaskId: string,
    dto: CreateSubtaskDto,
    currentUser: AuthenticatedUser,
  ): Promise<TaskResponse> {
    const parent = await this.taskRepository.findById(parentTaskId);
    if (!parent) {
      throw new TaskServiceError(404, 'Parent task not found', 'PARENT_NOT_FOUND');
    }

    if (parent.archivedAt !== null) {
      throw new TaskServiceError(400, 'Cannot create subtasks under an archived task', 'TASK_ARCHIVED');
    }
    if (parent.status === TaskStatuses.CANCELLED) {
      throw new TaskServiceError(400, 'Cannot create subtasks under a cancelled task', 'TASK_CANCELLED');
    }

    return await this.createTask(
      {
        projectId: parent.projectId,
        milestoneId: parent.milestoneId,
        parentTaskId: parent.id,
        title: dto.title,
        description: dto.description,
        priority: dto.priority,
        startDate: dto.startDate,
        dueDate: dto.dueDate,
        estimatedHours: dto.estimatedHours,
        assigneeIds: dto.assigneeIds,
      },
      currentUser,
    );
  }

  /**
   * Get task by ID with assignees, subtask counts, and dependencies.
   */
  async getTaskById(taskId: string, currentUser: AuthenticatedUser): Promise<TaskResponse> {
    const task = await this.taskRepository.findById(taskId);
    if (!task) {
      throw new TaskServiceError(404, 'Task not found', 'NOT_FOUND');
    }

    await this.verifyTaskReadAccess(task, currentUser);

    return await this.buildTaskResponse(task);
  }

  /**
   * List tasks with filtering, search, pagination, and scoping.
   */
  async listTasks(
    query: ListTasksQueryDto,
    currentUser: AuthenticatedUser,
  ): Promise<PaginatedResult<TaskResponse>> {
    if ((currentUser.role as string) === "CANDIDATE") {
      return { data: [], total: 0, page: query.page, limit: query.limit, totalPages: 0 };
    }

    let scope: { projectIds?: string[]; assignedTaskIds?: string[] } | undefined;

    if (currentUser.role === Roles.ADMIN) {
      scope = undefined;
    } else if (currentUser.role === Roles.MENTOR) {
      const teamIds = currentUser.assignments?.teamIds ? Array.from(currentUser.assignments.teamIds) : [];
      if (teamIds.length === 0) {
        return { data: [], total: 0, page: query.page, limit: query.limit, totalPages: 0 };
      }
      // Get all projects for mentor teams
      const projects = await this.projectRepository.findMany({ limit: 500 }, { teamIds });
      scope = { projectIds: projects.data.map((p) => p.id) };
    } else if (currentUser.role === Roles.DEVELOPER) {
      // Developer can see tasks assigned to them OR in projects they belong to
      const devTasks = await this.taskRepository.findAssignmentsByUser(currentUser.id, true);
      const assignedTaskIds = devTasks.map((a) => a.taskId);
      const projectIds = currentUser.assignments?.projectIds ? Array.from(currentUser.assignments.projectIds) : [];

      scope = {
        projectIds,
        assignedTaskIds,
      };
    }

    const result = await this.taskRepository.findMany(
      {
        search: query.search,
        projectId: query.projectId,
        milestoneId: query.milestoneId,
        parentTaskId: query.parentTaskId,
        assigneeId: query.assigneeId,
        status: query.status,
        priority: query.priority,
        sortBy: query.sortBy,
        sortOrder: query.sortOrder,
        page: query.page,
        limit: query.limit,
      },
      scope,
    );

    const data: TaskResponse[] = [];
    for (const t of result.data) {
      data.push(await this.buildTaskResponse(t));
    }

    return {
      data,
      total: result.total,
      page: result.page,
      limit: result.limit,
      totalPages: result.totalPages,
    };
  }

  /**
   * Update task metadata (title, description, milestone, priority, dates).
   * Access: ADMIN or assigned MENTOR.
   */
  async updateTask(
    taskId: string,
    dto: UpdateTaskDto,
    currentUser: AuthenticatedUser,
  ): Promise<TaskResponse> {
    const task = await this.taskRepository.findById(taskId);
    if (!task) {
      throw new TaskServiceError(404, 'Task not found', 'NOT_FOUND');
    }

    if (task.archivedAt !== null) {
      throw new TaskServiceError(400, 'Cannot update metadata of an archived task', 'TASK_ARCHIVED');
    }
    if (task.status === TaskStatuses.CANCELLED) {
      throw new TaskServiceError(400, 'Cannot update metadata of a cancelled task', 'TASK_CANCELLED');
    }

    await this.verifyProjectAccess(task.projectId, currentUser, true);

    const effectiveStartDate = dto.startDate !== undefined ? dto.startDate : task.startDate;
    const effectiveDueDate = dto.dueDate !== undefined ? dto.dueDate : task.dueDate;
    if (effectiveStartDate && effectiveDueDate && new Date(effectiveStartDate) > new Date(effectiveDueDate)) {
      throw new TaskServiceError(400, 'Task dueDate cannot be before startDate', 'INVALID_DATES');
    }

    if (dto.milestoneId) {
      const milestone = await this.milestoneRepository.findById(dto.milestoneId);
      if (!milestone) {
        throw new TaskServiceError(404, 'Milestone not found', 'MILESTONE_NOT_FOUND');
      }
      if (milestone.projectId !== task.projectId) {
        throw new TaskServiceError(400, 'Milestone belongs to different project', 'CROSS_PROJECT_MILESTONE');
      }
    }

    const patch: Partial<Omit<Task, 'id' | 'projectId' | 'createdById' | 'createdAt'>> = {};
    if (dto.title !== undefined) patch.title = dto.title;
    if (dto.description !== undefined) patch.description = dto.description;
    if (dto.milestoneId !== undefined) patch.milestoneId = dto.milestoneId;
    if (dto.priority !== undefined) patch.priority = dto.priority;
    if (dto.startDate !== undefined) patch.startDate = dto.startDate;
    if (dto.dueDate !== undefined) patch.dueDate = dto.dueDate;
    if (dto.estimatedHours !== undefined) patch.estimatedHours = dto.estimatedHours;

    const updated = await this.taskRepository.update(taskId, patch);
    if (!updated) {
      throw new TaskServiceError(404, 'Task not found', 'NOT_FOUND');
    }

    await this.taskRepository.logActivity({
      taskId,
      actorId: currentUser.id,
      action: 'UPDATED',
      field: 'metadata',
      oldValue: null,
      newValue: null,
      notes: 'Task details updated',
    });

    return await this.buildTaskResponse(updated);
  }

  /**
   * Update task status.
   * Access:
   * - ADMIN or assigned MENTOR: Any status transition.
   * - Assigned DEVELOPER: Can update TODO -> IN_PROGRESS, IN_PROGRESS -> IN_REVIEW / BLOCKED.
   *   Cannot self-approve or mark COMPLETED if review workflow is active.
   */
  async updateTaskStatus(
    taskId: string,
    dto: UpdateTaskStatusDto,
    currentUser: AuthenticatedUser,
  ): Promise<TaskResponse> {
    const task = await this.taskRepository.findById(taskId);
    if (!task) {
      throw new TaskServiceError(404, 'Task not found', 'NOT_FOUND');
    }

    if (task.archivedAt !== null) {
      throw new TaskServiceError(400, 'Cannot update status of an archived task', 'TASK_ARCHIVED');
    }
    if (task.status === TaskStatuses.CANCELLED && dto.status !== TaskStatuses.CANCELLED) {
      throw new TaskServiceError(400, 'Cannot transition status from CANCELLED', 'TASK_CANCELLED');
    }

    const isAssigned = (await this.taskRepository.findActiveAssignment(taskId, currentUser.id)) !== null;

    if (currentUser.role === Roles.DEVELOPER) {
      if (!isAssigned) {
        throw new TaskServiceError(403, 'Developers can only update status of assigned tasks', 'FORBIDDEN');
      }

      // Developers cannot directly transition to COMPLETED (must go through review and approval)
      if (dto.status === TaskStatuses.COMPLETED) {
        throw new TaskServiceError(
          403,
          'Developers cannot self-approve or mark tasks COMPLETED directly; submit work for review',
          'APPROVAL_REQUIRED',
        );
      }
    } else {
      // Admin or Mentor: must have project management access
      await this.verifyProjectAccess(task.projectId, currentUser, true);
    }

    // Business rule: If transitioning to COMPLETED, verify all dependencies are COMPLETED
    if (dto.status === TaskStatuses.COMPLETED) {
      const dependencies = await this.taskRepository.getDependencies(taskId);
      for (const dep of dependencies) {
        const depTask = await this.taskRepository.findById(dep.dependsOnTaskId);
        if (depTask && depTask.status !== TaskStatuses.COMPLETED) {
          throw new TaskServiceError(
            400,
            `Cannot complete task: prerequisite task '${depTask.title}' (${depTask.id}) is not completed yet`,
            'DEPENDENCY_NOT_MET',
          );
        }
      }
    }

    const oldStatus = task.status;
    const completedAt = dto.status === TaskStatuses.COMPLETED ? new Date() : null;

    const updated = await this.taskRepository.update(taskId, {
      status: dto.status,
      completedAt,
    });

    if (!updated) {
      throw new TaskServiceError(404, 'Task not found', 'NOT_FOUND');
    }

    // Auto update milestone progress if associated
    if (updated.milestoneId) {
      await this.recalculateMilestoneProgress(updated.milestoneId);
    }

    const isPrivilegedCompletion =
      dto.status === TaskStatuses.COMPLETED &&
      (currentUser.role === Roles.ADMIN || currentUser.role === Roles.MENTOR);

    await this.taskRepository.logActivity({
      taskId,
      actorId: currentUser.id,
      action: isPrivilegedCompletion ? 'ADMINISTRATIVE_COMPLETED' : 'STATUS_CHANGED',
      field: 'status',
      oldValue: oldStatus,
      newValue: dto.status,
      notes: isPrivilegedCompletion
        ? (dto.notes ? `Administrative bypass completion: ${dto.notes}` : 'Administrative bypass completion without submission review')
        : (dto.notes ?? null),
    });

    return await this.buildTaskResponse(updated);
  }

  /**
   * Archive task.
   * Access: ADMIN only (consistent with TASKS_ARCHIVE permission mapping in role-permissions.ts).
   */
  async archiveTask(taskId: string, currentUser: AuthenticatedUser): Promise<TaskResponse> {
    if (currentUser.role !== Roles.ADMIN) {
      throw new TaskServiceError(403, 'Only Admins can archive tasks', 'FORBIDDEN');
    }

    const task = await this.taskRepository.findById(taskId);
    if (!task) {
      throw new TaskServiceError(404, 'Task not found', 'NOT_FOUND');
    }

    if (task.archivedAt !== null) {
      return await this.buildTaskResponse(task);
    }

    await this.verifyProjectAccess(task.projectId, currentUser, true);

    const updated = await this.taskRepository.update(taskId, {
      archivedAt: new Date(),
    });

    if (!updated) {
      throw new TaskServiceError(404, 'Task not found', 'NOT_FOUND');
    }

    if (task.milestoneId) {
      await this.recalculateMilestoneProgress(task.milestoneId);
    }

    await this.taskRepository.logActivity({
      taskId,
      actorId: currentUser.id,
      action: 'ARCHIVED',
      field: 'archivedAt',
      oldValue: null,
      newValue: new Date().toISOString(),
      notes: 'Task archived',
    });

    return await this.buildTaskResponse(updated);
  }

  /**
   * Soft delete task.
   */
  async deleteTask(taskId: string, currentUser: AuthenticatedUser): Promise<boolean> {
    const task = await this.taskRepository.findById(taskId);
    if (!task) {
      throw new TaskServiceError(404, 'Task not found', 'NOT_FOUND');
    }

    await this.verifyProjectAccess(task.projectId, currentUser, true);

    // Prevent broken relationships: verify if active subtasks exist
    const activeSubtasks = await this.taskRepository.findSubtasks(taskId);
    if (activeSubtasks.length > 0) {
      throw new TaskServiceError(
        400,
        `Cannot delete task with ${activeSubtasks.length} active subtask(s). Delete or reassign subtasks first.`,
        'HAS_ACTIVE_SUBTASKS',
      );
    }

    // Prevent broken relationships: verify if other tasks depend on this task
    const dependents = await this.taskRepository.getDependents(taskId);
    if (dependents.length > 0) {
      throw new TaskServiceError(
        400,
        `Cannot delete task that is a prerequisite for ${dependents.length} other task(s). Remove dependencies first.`,
        'HAS_DEPENDENTS',
      );
    }

    // Clean up outgoing dependencies where this task depends on other tasks
    const dependencies = await this.taskRepository.getDependencies(taskId);
    for (const dep of dependencies) {
      await this.taskRepository.removeDependency(taskId, dep.dependsOnTaskId);
    }

    const success = await this.taskRepository.softDelete(taskId);

    if (success && task.milestoneId) {
      await this.recalculateMilestoneProgress(task.milestoneId);
    }

    return success;
  }

  // ==========================================
  // ASSIGNMENTS
  // ==========================================

  /**
   * Assign developers to task.
   * Access: ADMIN or assigned MENTOR.
   */
  async assignTaskUsers(
    taskId: string,
    dto: AssignTaskUsersDto,
    currentUser: AuthenticatedUser,
  ): Promise<TaskAssigneeResponse[]> {
    const task = await this.taskRepository.findById(taskId);
    if (!task) {
      throw new TaskServiceError(404, 'Task not found', 'NOT_FOUND');
    }

    if (task.archivedAt !== null) {
      throw new TaskServiceError(400, 'Cannot update metadata of an archived task', 'TASK_ARCHIVED');
    }
    if (task.status === TaskStatuses.CANCELLED) {
      throw new TaskServiceError(400, 'Cannot update metadata of a cancelled task', 'TASK_CANCELLED');
    }

    const project = await this.verifyProjectAccess(task.projectId, currentUser, true);
    if (project.status === 'ARCHIVED' || project.archivedAt !== null) {
      throw new TaskServiceError(400, 'Cannot assign tasks in an archived project', 'PROJECT_ARCHIVED');
    }

    const responses: TaskAssigneeResponse[] = [];
    for (const devId of dto.developerIds) {
      const assigned = await this.assignDeveloperInternal(task, devId, currentUser);
      responses.push(assigned);
    }

    return responses;
  }

  /**
   * Unassign developer from task (preserves assignment history).
   */
  async unassignTaskUser(
    taskId: string,
    developerId: string,
    currentUser: AuthenticatedUser,
  ): Promise<TaskAssigneeResponse> {
    const task = await this.taskRepository.findById(taskId);
    if (!task) {
      throw new TaskServiceError(404, 'Task not found', 'NOT_FOUND');
    }

    if (task.archivedAt !== null) {
      throw new TaskServiceError(400, 'Cannot update metadata of an archived task', 'TASK_ARCHIVED');
    }
    if (task.status === TaskStatuses.CANCELLED) {
      throw new TaskServiceError(400, 'Cannot update metadata of a cancelled task', 'TASK_CANCELLED');
    }

    await this.verifyProjectAccess(task.projectId, currentUser, true);

    const existing = await this.taskRepository.findActiveAssignment(taskId, developerId);
    if (!existing) {
      throw new TaskServiceError(404, 'Active assignment not found for this user', 'ASSIGNMENT_NOT_FOUND');
    }

    const ended = await this.taskRepository.endAssignment(taskId, developerId);
    if (!ended) {
      throw new TaskServiceError(500, 'Failed to end assignment', 'INTERNAL_ERROR');
    }

    const user = await this.userRepository.findById(developerId);

    await this.taskRepository.logActivity({
      taskId,
      actorId: currentUser.id,
      action: 'UNASSIGNED',
      field: 'assignee',
      oldValue: developerId,
      newValue: null,
      notes: `User ${user?.email ?? developerId} unassigned`,
    });

    return {
      assignmentId: ended.id,
      userId: developerId,
      email: user?.email ?? '',
      firstName: user?.firstName ?? '',
      lastName: user?.lastName ?? null,
      displayName: user?.displayName ?? null,
      assignedAt: ended.assignedAt.toISOString(),
      unassignedAt: ended.unassignedAt ? ended.unassignedAt.toISOString() : null,
      isActive: false,
      assignedById: ended.assignedById,
    };
  }

  // ==========================================
  // DEPENDENCIES & CIRCULAR CHECKS
  // ==========================================

  /**
   * Add dependency: taskId depends on dependsOnTaskId.
   */
  async addDependency(
    taskId: string,
    dependsOnTaskId: string,
    currentUser: AuthenticatedUser,
  ): Promise<void> {
    if (taskId === dependsOnTaskId) {
      throw new TaskServiceError(400, 'A task cannot depend on itself', 'SELF_DEPENDENCY');
    }

    const task = await this.taskRepository.findById(taskId);
    if (!task) {
      throw new TaskServiceError(404, 'Task not found', 'NOT_FOUND');
    }

    const depTask = await this.taskRepository.findById(dependsOnTaskId);
    if (!depTask) {
      throw new TaskServiceError(404, 'Dependency prerequisite task not found', 'DEPENDENCY_NOT_FOUND');
    }

    if (task.archivedAt !== null || depTask.archivedAt !== null) {
      throw new TaskServiceError(400, 'Cannot create dependency with archived tasks', 'TASK_ARCHIVED');
    }
    if (task.status === TaskStatuses.CANCELLED || depTask.status === TaskStatuses.CANCELLED) {
      throw new TaskServiceError(400, 'Cannot create dependency with cancelled tasks', 'TASK_CANCELLED');
    }

    if (task.projectId !== depTask.projectId) {
      throw new TaskServiceError(400, 'Cross-project task dependencies are not permitted', 'CROSS_PROJECT_DEPENDENCY');
    }

    await this.verifyProjectAccess(task.projectId, currentUser, true);

    // Check duplicate
    const existingDeps = await this.taskRepository.getDependencies(taskId);
    if (existingDeps.some((d) => d.dependsOnTaskId === dependsOnTaskId)) {
      return; // Already exists
    }

    // Circular dependency check: does dependsOnTaskId already transitively depend on taskId?
    const hasCycle = await this.detectCycle(dependsOnTaskId, taskId);
    if (hasCycle) {
      throw new TaskServiceError(
        400,
        `Adding this dependency would create a circular dependency between tasks ${taskId} and ${dependsOnTaskId}`,
        'CIRCULAR_DEPENDENCY',
      );
    }

    await this.taskRepository.addDependency(taskId, dependsOnTaskId, currentUser.id);

    await this.taskRepository.logActivity({
      taskId,
      actorId: currentUser.id,
      action: 'DEPENDENCY_ADDED',
      field: 'dependency',
      oldValue: null,
      newValue: dependsOnTaskId,
      notes: `Prerequisite dependency added: ${depTask.title}`,
    });
  }

  /**
   * Remove dependency.
   */
  async removeDependency(
    taskId: string,
    dependsOnTaskId: string,
    currentUser: AuthenticatedUser,
  ): Promise<boolean> {
    const task = await this.taskRepository.findById(taskId);
    if (!task) {
      throw new TaskServiceError(404, 'Task not found', 'NOT_FOUND');
    }

    if (task.archivedAt !== null) {
      throw new TaskServiceError(400, 'Cannot update metadata of an archived task', 'TASK_ARCHIVED');
    }
    if (task.status === TaskStatuses.CANCELLED) {
      throw new TaskServiceError(400, 'Cannot update metadata of a cancelled task', 'TASK_CANCELLED');
    }

    await this.verifyProjectAccess(task.projectId, currentUser, true);
    return await this.taskRepository.removeDependency(taskId, dependsOnTaskId);
  }

  // ==========================================
  // SUBMISSIONS, REVIEWS & APPROVAL WORKFLOW
  // ==========================================

  /**
   * Submit work on task.
   * Access: Assigned DEVELOPER.
   */
  async submitTaskWork(
    taskId: string,
    dto: SubmitTaskWorkDto,
    currentUser: AuthenticatedUser,
  ): Promise<TaskSubmission> {
    const task = await this.taskRepository.findById(taskId);
    if (!task) {
      throw new TaskServiceError(404, 'Task not found', 'NOT_FOUND');
    }

    if (task.archivedAt !== null) {
      throw new TaskServiceError(400, 'Cannot submit work for an archived task', 'TASK_ARCHIVED');
    }
    if (task.status === TaskStatuses.CANCELLED) {
      throw new TaskServiceError(400, 'Cannot submit work for a cancelled task', 'TASK_CANCELLED');
    }

    // Only one pending submission allowed at a time (prevent spamming submissions while IN_REVIEW)
    if (task.status === TaskStatuses.IN_REVIEW) {
      const latestSub = await this.taskRepository.findLatestSubmission(taskId);
      if (latestSub) {
        const reviews = await this.taskRepository.findReviewsBySubmission(latestSub.id);
        if (reviews.length === 0) {
          throw new TaskServiceError(
            400,
            'Task already has a pending submission under review. Await review before submitting new work.',
            'PENDING_SUBMISSION_EXISTS',
          );
        }
      }
    }

    const isAssigned = (await this.taskRepository.findActiveAssignment(taskId, currentUser.id)) !== null;
    if (!isAssigned && currentUser.role === Roles.DEVELOPER) {
      throw new TaskServiceError(403, 'Only assigned developers can submit work for this task', 'FORBIDDEN');
    }

    const submission = await this.taskRepository.createSubmission({
      taskId,
      submittedById: currentUser.id,
      comment: dto.comment ?? null,
      fileReference: dto.fileReference ?? null,
    });

    // Auto-transition task status to IN_REVIEW
    await this.taskRepository.update(taskId, { status: TaskStatuses.IN_REVIEW });

    await this.taskRepository.logActivity({
      taskId,
      actorId: currentUser.id,
      action: 'WORK_SUBMITTED',
      field: 'submission',
      oldValue: null,
      newValue: submission.id,
      notes: 'Developer submitted work for review',
    });

    return submission;
  }

  /**
   * Review submission.
   * Access: ADMIN or assigned MENTOR.
   */
  async reviewTaskSubmission(
    taskId: string,
    dto: ReviewTaskSubmissionDto,
    currentUser: AuthenticatedUser,
  ): Promise<TaskReview> {
    const task = await this.taskRepository.findById(taskId);
    if (!task) {
      throw new TaskServiceError(404, 'Task not found', 'NOT_FOUND');
    }

    if (task.archivedAt !== null) {
      throw new TaskServiceError(400, 'Cannot review an archived task', 'TASK_ARCHIVED');
    }
    if (task.status === TaskStatuses.CANCELLED) {
      throw new TaskServiceError(400, 'Cannot review a cancelled task', 'TASK_CANCELLED');
    }

    // Verify reviewer is authorized leader (Admin or assigned Mentor)
    await this.verifyProjectAccess(task.projectId, currentUser, true);

    // Prevent self-review (caller cannot be an assigned developer on the task being reviewed)
    const activeAssignments = await this.taskRepository.findAssignmentsByTask(taskId, true);
    if (activeAssignments.some((a) => a.userId === currentUser.id)) {
      throw new TaskServiceError(403, 'Reviewers cannot review their own assigned task work', 'SELF_REVIEW_FORBIDDEN');
    }

    // Verify submission if submissionId is provided or find latest submission
    let submission: TaskSubmission | null = null;
    if (dto.submissionId) {
      submission = await this.taskRepository.findSubmissionById(dto.submissionId);
      if (!submission) {
        throw new TaskServiceError(404, 'Submission not found', 'SUBMISSION_NOT_FOUND');
      }
      if (submission.taskId !== taskId) {
        throw new TaskServiceError(400, 'Submission does not belong to this task', 'SUBMISSION_MISMATCH');
      }
      // Prevent reviewing an outdated submission when a newer submission exists
      const latestSub = await this.taskRepository.findLatestSubmission(taskId);
      if (latestSub && latestSub.id !== submission.id) {
        throw new TaskServiceError(400, 'Cannot review an outdated submission; newer submission exists', 'OUTDATED_SUBMISSION');
      }
    } else {
      submission = await this.taskRepository.findLatestSubmission(taskId);
    }

    if (!submission) {
      throw new TaskServiceError(400, 'Cannot review a task without any submitted work', 'NO_SUBMISSION_EXISTS');
    }

    // Prevent self-review on submission level: reviewer cannot be the creator of this submission
    if (submission.submittedById === currentUser.id) {
      throw new TaskServiceError(403, 'Reviewers cannot review their own submitted work', 'SELF_REVIEW_FORBIDDEN');
    }

    // Prevent duplicate reviews of an already-finalized submission
    const existingReviews = await this.taskRepository.findReviewsBySubmission(submission.id);
    if (existingReviews.length > 0) {
      throw new TaskServiceError(400, 'This submission has already been reviewed and finalized', 'SUBMISSION_ALREADY_REVIEWED');
    }

    // Check prerequisite dependencies if approving
    if (dto.decision === ReviewDecisions.APPROVED) {
      const dependencies = await this.taskRepository.getDependencies(taskId);
      for (const dep of dependencies) {
        const depTask = await this.taskRepository.findById(dep.dependsOnTaskId);
        if (depTask && depTask.status !== TaskStatuses.COMPLETED) {
          throw new TaskServiceError(
            400,
            `Cannot approve task: prerequisite task '${depTask.title}' (${depTask.id}) is not completed yet`,
            'DEPENDENCY_NOT_MET',
          );
        }
      }
    }

    const review = await this.taskRepository.createReview({
      taskId,
      submissionId: submission ? submission.id : null,
      reviewerId: currentUser.id,
      decision: dto.decision,
      feedback: dto.feedback,
    });

    // Decision-based status transition
    if (dto.decision === ReviewDecisions.APPROVED) {
      await this.taskRepository.update(taskId, {
        status: TaskStatuses.COMPLETED,
        completedAt: new Date(),
      });
      if (task.milestoneId) {
        await this.recalculateMilestoneProgress(task.milestoneId);
      }
    } else if (dto.decision === ReviewDecisions.CHANGES_REQUESTED) {
      await this.taskRepository.update(taskId, {
        status: TaskStatuses.IN_PROGRESS,
      });
    } else if (dto.decision === ReviewDecisions.REJECTED) {
      await this.taskRepository.update(taskId, {
        status: TaskStatuses.BLOCKED,
      });
    }

    await this.taskRepository.logActivity({
      taskId,
      actorId: currentUser.id,
      action: 'REVIEWED',
      field: 'review',
      oldValue: null,
      newValue: dto.decision,
      notes: `Decision: ${dto.decision}. Feedback: ${dto.feedback}`,
    });

    return review;
  }

  // ==========================================
  // COMMENTS & ACTIVITY HISTORY
  // ==========================================

  async addComment(
    taskId: string,
    dto: AddTaskCommentDto,
    currentUser: AuthenticatedUser,
  ): Promise<TaskComment> {
    const task = await this.taskRepository.findById(taskId);
    if (!task) {
      throw new TaskServiceError(404, 'Task not found', 'NOT_FOUND');
    }

    if (task.archivedAt !== null) {
      throw new TaskServiceError(400, 'Cannot add comment to an archived task', 'TASK_ARCHIVED');
    }
    if (task.status === TaskStatuses.CANCELLED) {
      throw new TaskServiceError(400, 'Cannot add comment to a cancelled task', 'TASK_CANCELLED');
    }

    await this.verifyTaskReadAccess(task, currentUser);

    const comment = await this.taskRepository.createComment({
      taskId,
      authorId: currentUser.id,
      content: dto.content,
    });

    await this.taskRepository.logActivity({
      taskId,
      actorId: currentUser.id,
      action: 'COMMENT_ADDED',
      field: 'comment',
      oldValue: null,
      newValue: comment.id,
      notes: 'New comment posted',
    });

    return comment;
  }

  async getComments(taskId: string, currentUser: AuthenticatedUser): Promise<TaskComment[]> {
    const task = await this.taskRepository.findById(taskId);
    if (!task) {
      throw new TaskServiceError(404, 'Task not found', 'NOT_FOUND');
    }

    await this.verifyTaskReadAccess(task, currentUser);
    return await this.taskRepository.findCommentsByTask(taskId);
  }

  async getActivityHistory(taskId: string, currentUser: AuthenticatedUser): Promise<TaskActivity[]> {
    const task = await this.taskRepository.findById(taskId);
    if (!task) {
      throw new TaskServiceError(404, 'Task not found', 'NOT_FOUND');
    }

    await this.verifyTaskReadAccess(task, currentUser);
    return await this.taskRepository.findActivityByTask(taskId);
  }

  // ==========================================
  // INTERNAL HELPERS
  // ==========================================

  private async assignDeveloperInternal(
    task: Task,
    developerId: string,
    currentUser: AuthenticatedUser,
  ): Promise<TaskAssigneeResponse> {
    // 1. User validation
    const user = await this.userRepository.findById(developerId);
    if (!user) {
      throw new TaskServiceError(404, `User '${developerId}' not found`, 'USER_NOT_FOUND');
    }
    if (user.role !== Roles.DEVELOPER) {
      throw new TaskServiceError(400, 'Only users with role DEVELOPER can be assigned to tasks', 'INVALID_ROLE');
    }
    if (user.accountStatus !== 'ACTIVE') {
      throw new TaskServiceError(400, 'Only ACTIVE developers can be assigned to tasks', 'USER_NOT_ACTIVE');
    }

    // 2. Project membership validation
    const projectMember = await this.projectRepository.findActiveMember(task.projectId, developerId);
    if (!projectMember) {
      throw new TaskServiceError(
        400,
        `Developer '${developerId}' is not an active member of project '${task.projectId}'`,
        'DEVELOPER_NOT_IN_PROJECT',
      );
    }

    // 3. Duplicate check
    const existing = await this.taskRepository.findActiveAssignment(task.id, developerId);
    if (existing) {
      throw new TaskServiceError(409, 'Developer is already assigned to this task', 'ALREADY_ASSIGNED');
    }

    const assignment = await this.taskRepository.createAssignment(task.id, developerId, currentUser.id);

    await this.taskRepository.logActivity({
      taskId: task.id,
      actorId: currentUser.id,
      action: 'ASSIGNED',
      field: 'assignee',
      oldValue: null,
      newValue: developerId,
      notes: `Assigned to ${user.email}`,
    });

    return {
      assignmentId: assignment.id,
      userId: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      displayName: user.displayName,
      assignedAt: assignment.assignedAt.toISOString(),
      unassignedAt: null,
      isActive: true,
      assignedById: assignment.assignedById,
    };
  }

  /**
   * BFS / DFS Cycle Detector for Task Dependencies
   */
  private async detectCycle(startTaskId: string, targetTaskId: string): Promise<boolean> {
    const visited = new Set<string>();
    const queue = [startTaskId];

    while (queue.length > 0) {
      const current = queue.shift()!;
      if (current === targetTaskId) {
        return true;
      }

      if (!visited.has(current)) {
        visited.add(current);
        const deps = await this.taskRepository.getDependencies(current);
        for (const d of deps) {
          queue.push(d.dependsOnTaskId);
        }
      }
    }

    return false;
  }

  /**
   * Recalculate milestone completion percentage based on associated tasks.
   * Business rules:
   * 1. Archived or soft-deleted tasks are excluded.
   * 2. CANCELLED tasks are excluded from both denominator and numerator (denominator = active non-cancelled tasks).
   * 3. If zero active non-cancelled tasks exist, percentage is 0.
   * 4. Milestone completion is reversible: if percentage drops below 100%, status returns to ACTIVE.
   */
  private async recalculateMilestoneProgress(milestoneId: string): Promise<void> {
    const tasks = await this.taskRepository.findByMilestone(milestoneId);
    const milestone = await this.milestoneRepository.findById(milestoneId);
    if (!milestone) return;

    // Filter out CANCELLED tasks from active denominator
    const nonCancelledTasks = tasks.filter((t) => t.status !== TaskStatuses.CANCELLED);

    if (nonCancelledTasks.length === 0) {
      await this.milestoneRepository.update(milestoneId, {
        completionPercentage: 0,
        status: milestone.status === MilestoneStatuses.COMPLETED ? MilestoneStatuses.ACTIVE : milestone.status,
      });
      return;
    }

    const completed = nonCancelledTasks.filter((t) => t.status === TaskStatuses.COMPLETED).length;
    const percentage = Math.round((completed / nonCancelledTasks.length) * 100);

    const patch: Partial<Milestone> = { completionPercentage: percentage };
    if (percentage === 100) {
      patch.status = MilestoneStatuses.COMPLETED;
    } else if (milestone.status === MilestoneStatuses.COMPLETED) {
      // Milestone was previously completed, but task completion dropped
      patch.status = MilestoneStatuses.ACTIVE;
    }

    await this.milestoneRepository.update(milestoneId, patch);
  }

  /**
   * Builds populated TaskResponse DTO.
   */
  private async buildTaskResponse(task: Task): Promise<TaskResponse> {
    const activeAssignments = await this.taskRepository.findAssignmentsByTask(task.id, true);
    const assignees: TaskAssigneeResponse[] = [];

    for (const a of activeAssignments) {
      const u = await this.userRepository.findById(a.userId);
      if (u) {
        assignees.push({
          assignmentId: a.id,
          userId: u.id,
          email: u.email,
          firstName: u.firstName,
          lastName: u.lastName,
          displayName: u.displayName,
          assignedAt: a.assignedAt.toISOString(),
          unassignedAt: null,
          isActive: true,
          assignedById: a.assignedById,
        });
      }
    }

    const subtasks = await this.taskRepository.findSubtasks(task.id);
    const completedSubtasks = subtasks.filter((s) => s.status === TaskStatuses.COMPLETED).length;

    const deps = await this.taskRepository.getDependencies(task.id);
    const dependencyIds = deps.map((d) => d.dependsOnTaskId);

    return toTaskResponse(task, {
      assignees,
      subtaskCount: subtasks.length,
      completedSubtaskCount: completedSubtasks,
      dependencies: dependencyIds,
    });
  }

  /**
   * Verifies access to project for project management / supervision (Admin or assigned Mentor).
   */
  private async verifyProjectAccess(
    projectId: string,
    user: AuthenticatedUser,
    requireLeader: boolean,
  ): Promise<import('../../projects/domain/project.types.js').Project> {
    const project = await this.projectRepository.findById(projectId);
    if (!project) {
      throw new TaskServiceError(404, 'Project not found', 'PROJECT_NOT_FOUND');
    }

    if (user.role === Roles.ADMIN) {
      return project;
    }

    if (user.role === Roles.MENTOR) {
      const isTeamAssigned = user.assignments?.teamIds?.has(project.teamId) ?? false;
      if (!isTeamAssigned) {
        throw new TaskServiceError(403, 'Mentor is not assigned to the team owning this project', 'FORBIDDEN');
      }
      return project;
    }

    if (user.role === Roles.DEVELOPER) {
      if (requireLeader) {
        throw new TaskServiceError(403, 'Developers do not have management authority on this project', 'FORBIDDEN');
      }

      const isTeamMember = user.assignments?.teamIds?.has(project.teamId) ?? false;
      const isProjectMember =
        (user.assignments?.projectIds?.has(project.id) ?? false) ||
        (await this.projectRepository.findActiveMember(project.id, user.id)) !== null;

      if (!isTeamMember || !isProjectMember) {
        throw new TaskServiceError(403, 'Developer does not belong to this project', 'FORBIDDEN');
      }
      return project;
    }

    throw new TaskServiceError(403, 'Candidates cannot access internal projects', 'FORBIDDEN');
  }

  /**
   * Verifies task read access (Admin, assigned Mentor, or project/task Developer).
   */
  private async verifyTaskReadAccess(task: Task, user: AuthenticatedUser): Promise<void> {
    if (user.role === Roles.ADMIN) return;

    if (user.role === Roles.MENTOR) {
      const project = await this.projectRepository.findById(task.projectId);
      if (!project || !(user.assignments?.teamIds?.has(project.teamId) ?? false)) {
        throw new TaskServiceError(403, 'Mentor is not assigned to the parent team of this task', 'FORBIDDEN');
      }
      return;
    }

    if (user.role === Roles.DEVELOPER) {
      const project = await this.projectRepository.findById(task.projectId);
      const isTeamMember = project ? (user.assignments?.teamIds?.has(project.teamId) ?? false) : false;
      const isAssigned = (await this.taskRepository.findActiveAssignment(task.id, user.id)) !== null;
      const isProjectMember =
        (user.assignments?.projectIds?.has(task.projectId) ?? false) ||
        (await this.projectRepository.findActiveMember(task.projectId, user.id)) !== null;

      if (!isTeamMember || (!isAssigned && !isProjectMember)) {
        throw new TaskServiceError(403, 'Developer does not have access to this task', 'FORBIDDEN');
      }
      return;
    }

    throw new TaskServiceError(403, 'Candidates cannot access internal tasks', 'FORBIDDEN');
  }
}

