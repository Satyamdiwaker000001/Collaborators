import type { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import {
  AssignProjectMemberSchema,
  CreateProjectSchema,
  ListProjectsQuerySchema,
  UpdateProjectSchema,
} from '../dto/project.schemas.js';
import { ProjectService, ProjectServiceError } from '../services/project.service.js';

function getParam(req: Request, key: string): string {
  const value = req.params[key];
  if (Array.isArray(value)) {
    return value[0] ?? '';
  }
  return value ?? '';
}

export class ProjectController {
  constructor(private readonly projectService: ProjectService) {}

  createProject = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const parsed = CreateProjectSchema.parse(req.body);
      const user = req.user!;
      const project = await this.projectService.createProject(parsed, user);
      res.status(201).json({
        success: true,
        data: project,
      });
    } catch (err) {
      this.handleError(err, res, next);
    }
  };

  getProjectById = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const projectId = getParam(req, 'projectId');
      const user = req.user!;
      const project = await this.projectService.getProjectById(projectId, user);
      res.status(200).json({
        success: true,
        data: project,
      });
    } catch (err) {
      this.handleError(err, res, next);
    }
  };

  listProjects = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const query = ListProjectsQuerySchema.parse(req.query);
      const user = req.user!;
      const result = await this.projectService.listProjects(query, user);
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

  getMyProjects = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const user = req.user!;
      const projects = await this.projectService.getMyProjects(user);
      res.status(200).json({
        success: true,
        data: projects,
      });
    } catch (err) {
      this.handleError(err, res, next);
    }
  };

  updateProject = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const projectId = getParam(req, 'projectId');
      const parsed = UpdateProjectSchema.parse(req.body);
      const user = req.user!;
      const project = await this.projectService.updateProject(projectId, parsed, user);
      res.status(200).json({
        success: true,
        data: project,
      });
    } catch (err) {
      this.handleError(err, res, next);
    }
  };

  archiveProject = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const projectId = getParam(req, 'projectId');
      const user = req.user!;
      const project = await this.projectService.archiveProject(projectId, user);
      res.status(200).json({
        success: true,
        data: project,
      });
    } catch (err) {
      this.handleError(err, res, next);
    }
  };

  deleteProject = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const projectId = getParam(req, 'projectId');
      const user = req.user!;
      await this.projectService.deleteProject(projectId, user);
      res.status(204).send();
    } catch (err) {
      this.handleError(err, res, next);
    }
  };

  assignMember = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const projectId = getParam(req, 'projectId');
      const parsed = AssignProjectMemberSchema.parse(req.body);
      const user = req.user!;
      const member = await this.projectService.assignMember(projectId, parsed, user);
      res.status(201).json({
        success: true,
        data: member,
      });
    } catch (err) {
      this.handleError(err, res, next);
    }
  };

  removeMember = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const projectId = getParam(req, 'projectId');
      const userId = getParam(req, 'userId');
      const user = req.user!;
      const member = await this.projectService.removeMember(projectId, userId, user);
      res.status(200).json({
        success: true,
        data: member,
      });
    } catch (err) {
      this.handleError(err, res, next);
    }
  };

  getMemberHistory = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const projectId = getParam(req, 'projectId');
      const user = req.user!;
      const history = await this.projectService.getProjectMemberHistory(projectId, user);
      res.status(200).json({
        success: true,
        data: history,
      });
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

    if (err instanceof ProjectServiceError) {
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

