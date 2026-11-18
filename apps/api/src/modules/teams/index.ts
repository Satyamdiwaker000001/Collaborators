import { InMemoryTeamRepository } from './repositories/in-memory-team.repository.js';
import { TeamService } from './services/team.service.js';
import { TeamController } from './controllers/team.controller.js';
import { createTeamRouter } from './routes/team.routes.js';
import { defaultUserRepository } from '../users/index.js';
import type { ITeamRepository } from './repositories/team-repository.interface.js';

export * from './domain/team.types.js';
export * from './dto/team.schemas.js';
export * from './repositories/team-repository.interface.js';
export * from './repositories/in-memory-team.repository.js';
export * from './services/team.service.js';
export * from './controllers/team.controller.js';
export * from './routes/team.routes.js';

export const defaultTeamRepository: ITeamRepository = new InMemoryTeamRepository();
export const defaultTeamService = new TeamService(defaultTeamRepository, defaultUserRepository);
export const defaultTeamController = new TeamController(defaultTeamService);
export const defaultTeamRouter = createTeamRouter(defaultTeamController);

