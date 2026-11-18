import type { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import {
  AddTaskCommentSchema,
  AddTaskDependencySchema,
  AssignTaskUsersSchema,
  CreateMilestoneSchema,
  CreateSubtaskSchema,
  CreateTaskSchema,
  ListTasksQuerySchema,
  ReviewTaskSubmissionSchema,
  SubmitTaskWorkSchema,
  UpdateMilestoneSchema,
  UpdateTaskSchema,
  UpdateTaskStatusSchema,
} from '../dto/task.schemas.js';
import { TaskService, TaskServiceError } from '../services/task.service.js';

function getParam(req: Request, key: string): string {
  const value = req.params[key];
  if (Array.isArray(value)) {
    return value[0] ?? '';
  }
  return value ?? '';
}

export class TaskController {
  constructor(private readonly taskService: TaskService) {}

  // ==========================================
  // MILESTONE HANDLERS
  // ==========================================

  createMilestone = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const projectId = getParam(req, 'projectId');
      const parsed = CreateMilestoneSchema.parse(req.body);
      const user = req.user!;
      const milestone = await this.taskService.createMilestone(projectId, parsed, user);
      res.status(201).json({ success: true, data: milestone });
    } catch (err) {
      this.handleError(err, res, next);
    }
  };

  getMilestoneById = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const milestoneId = getParam(req, 'milestoneId');
      const user = req.user!;
      const milestone = await this.taskService.getMilestoneById(milestoneId, user);
      res.status(200).json({ success: true, data: milestone });
    } catch (err) {
      this.handleError(err, res, next);
    }
  };

  listMilestonesByProject = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const projectId = getParam(req, 'projectId');
      const user = req.user!;
      const milestones = await this.taskService.listMilestonesByProject(projectId, user);
      res.status(200).json({ success: true, data: milestones });
    } catch (err) {
      this.handleError(err, res, next);
    }
  };

  updateMilestone = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const milestoneId = getParam(req, 'milestoneId');
      const parsed = UpdateMilestoneSchema.parse(req.body);
      const user = req.user!;
      const milestone = await this.taskService.updateMilestone(milestoneId, parsed, user);
      res.status(200).json({ success: true, data: milestone });
    } catch (err) {
      this.handleError(err, res, next);
    }
  };

  deleteMilestone = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const milestoneId = getParam(req, 'milestoneId');
      const user = req.user!;
      await this.taskService.deleteMilestone(milestoneId, user);
      res.status(204).send();
    } catch (err) {
      this.handleError(err, res, next);
    }
  };

  // ==========================================
  // TASK HANDLERS
  // ==========================================

  createTask = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const parsed = CreateTaskSchema.parse(req.body);
      const user = req.user!;
      const task = await this.taskService.createTask(parsed, user);
      res.status(201).json({ success: true, data: task });
    } catch (err) {
      this.handleError(err, res, next);
    }
  };

  createSubtask = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const taskId = getParam(req, 'taskId');
      const parsed = CreateSubtaskSchema.parse(req.body);
      const user = req.user!;
      const subtask = await this.taskService.createSubtask(taskId, parsed, user);
      res.status(201).json({ success: true, data: subtask });
    } catch (err) {
      this.handleError(err, res, next);
    }
  };

  getTaskById = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const taskId = getParam(req, 'taskId');
      const user = req.user!;
      const task = await this.taskService.getTaskById(taskId, user);
      res.status(200).json({ success: true, data: task });
    } catch (err) {
      this.handleError(err, res, next);
    }
  };

  listTasks = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const query = ListTasksQuerySchema.parse(req.query);
      const user = req.user!;
      const result = await this.taskService.listTasks(query, user);
      res.status(200).json({
        success: true,
        data: result.data,
        pagination: {
          total: result.total,
          page: result.page,
          limit: result.limit,
          totalPages: result.totalPages,
        },
      });
    } catch (err) {
      this.handleError(err, res, next);
    }
  };

  updateTask = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const taskId = getParam(req, 'taskId');
      const parsed = UpdateTaskSchema.parse(req.body);
      const user = req.user!;
      const task = await this.taskService.updateTask(taskId, parsed, user);
      res.status(200).json({ success: true, data: task });
    } catch (err) {
      this.handleError(err, res, next);
    }
  };

  updateTaskStatus = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const taskId = getParam(req, 'taskId');
      const parsed = UpdateTaskStatusSchema.parse(req.body);
      const user = req.user!;
      const task = await this.taskService.updateTaskStatus(taskId, parsed, user);
      res.status(200).json({ success: true, data: task });
    } catch (err) {
      this.handleError(err, res, next);
    }
  };

  archiveTask = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const taskId = getParam(req, 'taskId');
      const user = req.user!;
      const task = await this.taskService.archiveTask(taskId, user);
      res.status(200).json({ success: true, data: task });
    } catch (err) {
      this.handleError(err, res, next);
    }
  };

  deleteTask = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const taskId = getParam(req, 'taskId');
      const user = req.user!;
      await this.taskService.deleteTask(taskId, user);
      res.status(204).send();
    } catch (err) {
      this.handleError(err, res, next);
    }
  };

  assignUsers = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const taskId = getParam(req, 'taskId');
      const parsed = AssignTaskUsersSchema.parse(req.body);
      const user = req.user!;
      const assignees = await this.taskService.assignTaskUsers(taskId, parsed, user);
      res.status(201).json({ success: true, data: assignees });
    } catch (err) {
      this.handleError(err, res, next);
    }
  };

  unassignUser = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const taskId = getParam(req, 'taskId');
      const developerId = getParam(req, 'developerId');
      const user = req.user!;
      const result = await this.taskService.unassignTaskUser(taskId, developerId, user);
      res.status(200).json({ success: true, data: result });
    } catch (err) {
      this.handleError(err, res, next);
    }
  };

  addDependency = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const taskId = getParam(req, 'taskId');
      const parsed = AddTaskDependencySchema.parse(req.body);
      const user = req.user!;
      await this.taskService.addDependency(taskId, parsed.dependsOnTaskId, user);
      res.status(201).json({ success: true, message: 'Dependency added successfully' });
    } catch (err) {
      this.handleError(err, res, next);
    }
  };

  removeDependency = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const taskId = getParam(req, 'taskId');
      const dependsOnTaskId = getParam(req, 'dependsOnTaskId');
      const user = req.user!;
      await this.taskService.removeDependency(taskId, dependsOnTaskId, user);
      res.status(204).send();
    } catch (err) {
      this.handleError(err, res, next);
    }
  };

  submitWork = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const taskId = getParam(req, 'taskId');
      const parsed = SubmitTaskWorkSchema.parse(req.body);
      const user = req.user!;
      const submission = await this.taskService.submitTaskWork(taskId, parsed, user);
      res.status(201).json({ success: true, data: submission });
    } catch (err) {
      this.handleError(err, res, next);
    }
  };

  reviewSubmission = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const taskId = getParam(req, 'taskId');
      const parsed = ReviewTaskSubmissionSchema.parse(req.body);
      const user = req.user!;
      const review = await this.taskService.reviewTaskSubmission(taskId, parsed, user);
      res.status(201).json({ success: true, data: review });
    } catch (err) {
      this.handleError(err, res, next);
    }
  };

  addComment = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const taskId = getParam(req, 'taskId');
      const parsed = AddTaskCommentSchema.parse(req.body);
      const user = req.user!;
      const comment = await this.taskService.addComment(taskId, parsed, user);
      res.status(201).json({ success: true, data: comment });
    } catch (err) {
      this.handleError(err, res, next);
    }
  };

  getComments = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const taskId = getParam(req, 'taskId');
      const user = req.user!;
      const comments = await this.taskService.getComments(taskId, user);
      res.status(200).json({ success: true, data: comments });
    } catch (err) {
      this.handleError(err, res, next);
    }
  };

  getActivityHistory = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const taskId = getParam(req, 'taskId');
      const user = req.user!;
      const history = await this.taskService.getActivityHistory(taskId, user);
      res.status(200).json({ success: true, data: history });
    } catch (err) {
      this.handleError(err, res, next);
    }
  };

  private handleError(err: unknown, res: Response, next: NextFunction): void {
    if (err instanceof ZodError) {
      res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid request payload',
          details: err.issues.map((issue) => ({
            field: issue.path.join('.'),
            message: issue.message,
          })),
        },
      });
      return;
    }

    if (err instanceof TaskServiceError) {
      res.status(err.status).json({
        success: false,
        error: {
          code: err.code,
          message: err.message,
        },
      });
      return;
    }

    next(err);
  }
}

