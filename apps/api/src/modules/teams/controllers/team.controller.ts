import type { Request, Response, NextFunction } from 'express';
import type { TeamService } from '../services/team.service.js';
import {
  CreateTeamSchema,
  UpdateTeamSchema,
  AssignMentorSchema,
  AddTeamMemberSchema,
  ListTeamsQuerySchema,
} from '../dto/team.schemas.js';
import { AppError } from '../../../utils/app-error.js';

export class TeamController {
  constructor(private readonly teamService: TeamService) {}

  public listTeams = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.user) {
        throw new AppError(401, 'Authentication required');
      }

      const parsedQuery = ListTeamsQuerySchema.safeParse(req.query);
      if (!parsedQuery.success) {
        throw new AppError(400, `Invalid query parameters: ${parsedQuery.error.message}`);
      }

      const result = await this.teamService.listTeams(parsedQuery.data, req.user);

      res.status(200).json({
        success: true,
        data: result.data,
        meta: result.meta,
      });
    } catch (error) {
      next(error);
    }
  };

  public getTeamById = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.user) {
        throw new AppError(401, 'Authentication required');
      }

      const teamId = Array.isArray(req.params.teamId) ? req.params.teamId[0] : req.params.teamId;
      if (!teamId) {
        throw new AppError(400, 'Team ID is required');
      }

      const team = await this.teamService.getTeamById(teamId, req.user);

      res.status(200).json({
        success: true,
        data: team,
      });
    } catch (error) {
      next(error);
    }
  };

  public createTeam = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.user) {
        throw new AppError(401, 'Authentication required');
      }

      const parsed = CreateTeamSchema.safeParse(req.body);
      if (!parsed.success) {
        throw new AppError(400, `Validation failed: ${parsed.error.message}`);
      }

      const team = await this.teamService.createTeam(parsed.data, req.user);

      res.status(201).json({
        success: true,
        data: team,
      });
    } catch (error) {
      next(error);
    }
  };

  public updateTeam = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.user) {
        throw new AppError(401, 'Authentication required');
      }

      const teamId = Array.isArray(req.params.teamId) ? req.params.teamId[0] : req.params.teamId;
      if (!teamId) {
        throw new AppError(400, 'Team ID is required');
      }

      const parsed = UpdateTeamSchema.safeParse(req.body);
      if (!parsed.success) {
        throw new AppError(400, `Validation failed: ${parsed.error.message}`);
      }

      const updated = await this.teamService.updateTeam(teamId, parsed.data, req.user);

      res.status(200).json({
        success: true,
        data: updated,
      });
    } catch (error) {
      next(error);
    }
  };

  public archiveTeam = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.user) {
        throw new AppError(401, 'Authentication required');
      }

      const teamId = Array.isArray(req.params.teamId) ? req.params.teamId[0] : req.params.teamId;
      if (!teamId) {
        throw new AppError(400, 'Team ID is required');
      }

      const archived = await this.teamService.archiveTeam(teamId, req.user);

      res.status(200).json({
        success: true,
        data: archived,
      });
    } catch (error) {
      next(error);
    }
  };

  public deleteTeam = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.user) {
        throw new AppError(401, 'Authentication required');
      }

      const teamId = Array.isArray(req.params.teamId) ? req.params.teamId[0] : req.params.teamId;
      if (!teamId) {
        throw new AppError(400, 'Team ID is required');
      }

      await this.teamService.deleteTeam(teamId, req.user);

      res.status(200).json({
        success: true,
        message: 'Team deleted successfully',
      });
    } catch (error) {
      next(error);
    }
  };

  public assignMentor = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.user) {
        throw new AppError(401, 'Authentication required');
      }

      const teamId = Array.isArray(req.params.teamId) ? req.params.teamId[0] : req.params.teamId;
      if (!teamId) {
        throw new AppError(400, 'Team ID is required');
      }

      const parsed = AssignMentorSchema.safeParse(req.body);
      if (!parsed.success) {
        throw new AppError(400, `Validation failed: ${parsed.error.message}`);
      }

      const assignment = await this.teamService.assignMentor(teamId, parsed.data, req.user);

      res.status(201).json({
        success: true,
        data: assignment,
      });
    } catch (error) {
      next(error);
    }
  };

  public removeMentor = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.user) {
        throw new AppError(401, 'Authentication required');
      }

      const teamId = Array.isArray(req.params.teamId) ? req.params.teamId[0] : req.params.teamId;
      const mentorId = Array.isArray(req.params.mentorId) ? req.params.mentorId[0] : req.params.mentorId;
      if (!teamId || !mentorId) {
        throw new AppError(400, 'Team ID and Mentor ID are required');
      }

      await this.teamService.removeMentor(teamId, mentorId, req.user);

      res.status(200).json({
        success: true,
        message: 'Mentor assignment ended successfully',
      });
    } catch (error) {
      next(error);
    }
  };

  public addMember = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.user) {
        throw new AppError(401, 'Authentication required');
      }

      const teamId = Array.isArray(req.params.teamId) ? req.params.teamId[0] : req.params.teamId;
      if (!teamId) {
        throw new AppError(400, 'Team ID is required');
      }

      const parsed = AddTeamMemberSchema.safeParse(req.body);
      if (!parsed.success) {
        throw new AppError(400, `Validation failed: ${parsed.error.message}`);
      }

      const member = await this.teamService.addMember(teamId, parsed.data, req.user);

      res.status(201).json({
        success: true,
        data: member,
      });
    } catch (error) {
      next(error);
    }
  };

  public removeMember = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.user) {
        throw new AppError(401, 'Authentication required');
      }

      const teamId = Array.isArray(req.params.teamId) ? req.params.teamId[0] : req.params.teamId;
      const userId = Array.isArray(req.params.userId) ? req.params.userId[0] : req.params.userId;
      if (!teamId || !userId) {
        throw new AppError(400, 'Team ID and User ID are required');
      }

      await this.teamService.removeMember(teamId, userId, req.user);

      res.status(200).json({
        success: true,
        message: 'Team membership ended successfully',
      });
    } catch (error) {
      next(error);
    }
  };

  public getMembershipHistory = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      if (!req.user) {
        throw new AppError(401, 'Authentication required');
      }

      const teamId = Array.isArray(req.params.teamId) ? req.params.teamId[0] : req.params.teamId;
      if (!teamId) {
        throw new AppError(400, 'Team ID is required');
      }

      const history = await this.teamService.getMembershipHistory(teamId, req.user);

      res.status(200).json({
        success: true,
        data: history,
      });
    } catch (error) {
      next(error);
    }
  };

  public getMyTeams = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.user) {
        throw new AppError(401, 'Authentication required');
      }

      const teams = await this.teamService.getDeveloperTeams(req.user.id, req.user);

      res.status(200).json({
        success: true,
        data: teams,
      });
    } catch (error) {
      next(error);
    }
  };
}

