import { defaultTeamRepository } from '../teams/index.js';
import { defaultUserRepository } from '../users/index.js';
import { ProjectController } from './controllers/project.controller.js';
import { InMemoryProjectRepository } from './repositories/in-memory-project.repository.js';
import { createProjectRouter } from './routes/project.routes.js';
import { ProjectService } from './services/project.service.js';

export * from './domain/project.types.js';
export * from './dto/project.schemas.js';
export * from './repositories/project-repository.interface.js';
export * from './repositories/in-memory-project.repository.js';
export * from './services/project.service.js';
export * from './controllers/project.controller.js';
export * from './routes/project.routes.js';

// Default singleton wiring for development and standard mounting
export const defaultProjectRepository = new InMemoryProjectRepository();
export const defaultProjectService = new ProjectService(
  defaultProjectRepository,
  defaultTeamRepository,
  defaultUserRepository,
);
export const defaultProjectController = new ProjectController(defaultProjectService);
export const defaultProjectRouter = createProjectRouter(
  defaultProjectController,
  defaultProjectRepository,
);

