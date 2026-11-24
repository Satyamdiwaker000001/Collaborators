import { InMemoryAssessmentRepository } from './repositories/in-memory-assessment.repository.js';
import { AssessmentService } from './services/assessment.service.js';
import { AssessmentController } from './controllers/assessment.controller.js';
import { createAssessmentRouter } from './routes/assessment.routes.js';

export * from './domain/assessment.types.js';
export * from './dto/assessment.schemas.js';
export * from './repositories/assessment-repository.interface.js';
export * from './repositories/in-memory-assessment.repository.js';
export * from './services/assessment.service.js';
export * from './controllers/assessment.controller.js';
export * from './routes/assessment.routes.js';

export const defaultAssessmentRepository = new InMemoryAssessmentRepository();
export const defaultAssessmentService = new AssessmentService(defaultAssessmentRepository);
export const defaultAssessmentController = new AssessmentController(defaultAssessmentService);
export const defaultAssessmentRouter = createAssessmentRouter(defaultAssessmentController);

