import { defaultProjectRepository } from '../projects/index.js';
import { defaultUserRepository } from '../users/index.js';
import { TaskController } from './controllers/task.controller.js';
import {
  InMemoryMilestoneRepository,
  InMemoryTaskRepository,
} from './repositories/in-memory-task.repository.js';
import { createTaskRouter } from './routes/task.routes.js';
import { TaskService } from './services/task.service.js';

export * from './domain/task.types.js';
export * from './dto/task.schemas.js';
export * from './repositories/task-repository.interface.js';
export * from './repositories/in-memory-task.repository.js';
export * from './services/task.service.js';
export * from './controllers/task.controller.js';
export * from './routes/task.routes.js';

// Default singleton wiring for development and standard mounting
export const defaultMilestoneRepository = new InMemoryMilestoneRepository();
export const defaultTaskRepository = new InMemoryTaskRepository();
export const defaultTaskService = new TaskService(
  defaultMilestoneRepository,
  defaultTaskRepository,
  defaultProjectRepository,
  defaultUserRepository,
);
export const defaultTaskController = new TaskController(defaultTaskService);

const routers = createTaskRouter(
  defaultTaskController,
  defaultTaskRepository,
  defaultProjectRepository,
  defaultMilestoneRepository,
);

export const defaultTaskRouter = routers.taskRouter;
export const defaultProjectMilestonesRouter = routers.projectMilestonesRouter;

