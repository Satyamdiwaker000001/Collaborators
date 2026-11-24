import { defaultTaskRouter, defaultProjectMilestonesRouter } from './routes/task.routes.js';
import { postgresTaskRepository } from './repositories/postgres-task.repository.js';

export {
  defaultTaskRouter,
  defaultProjectMilestonesRouter,
  postgresTaskRepository,
};
