import { InMemoryUserRepository } from './repositories/in-memory-user.repository.js';
import { UserService } from './services/user.service.js';
import { UserController } from './controllers/user.controller.js';
import { createUserRouter } from './routes/user.routes.js';
import type { IUserRepository } from './repositories/user-repository.interface.js';

export * from './domain/user.types.js';
export * from './dto/user.schemas.js';
export * from './repositories/user-repository.interface.js';
export * from './repositories/in-memory-user.repository.js';
export * from './services/user.service.js';
export * from './controllers/user.controller.js';
export * from './routes/user.routes.js';

/**
 * Default User Module Container with in-memory adapter.
 */
export const defaultUserRepository: IUserRepository = new InMemoryUserRepository();
export const defaultUserService = new UserService(defaultUserRepository);
export const defaultUserController = new UserController(defaultUserService);
export const defaultUserRouter = createUserRouter(defaultUserController);

