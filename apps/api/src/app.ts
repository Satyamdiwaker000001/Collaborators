import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import { pinoHttp } from 'pino-http';

import { env } from './config/env.js';
import { logger } from './config/logger.js';

import healthRouter from './routes/health.routes.js';
import { defaultUserRouter } from './modules/users/index.js';
import { defaultTeamRouter } from './modules/teams/index.js';
import { defaultProjectRouter } from './modules/projects/index.js';
import { defaultTaskRouter, defaultProjectMilestonesRouter } from './modules/tasks/index.js';
import { notFoundHandler } from './middleware/not-found.middleware.js';
import { errorHandler } from './middleware/error.middleware.js';

const app = express();

const allowedOrigins = env.CORS_ORIGIN
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

app.disable('x-powered-by');

app.use(helmet());

app.use(
  cors({
    origin: allowedOrigins,
    credentials: true,
  }),
);

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

app.use(
  pinoHttp({
    logger,
  }),
);

app.get('/', (_req, res) => {
  res.status(200).json({
    success: true,
    message: 'Collaborators API is running',
  });
});

app.use('/api/v1/health', healthRouter);
app.use('/api/v1/users', defaultUserRouter);
app.use('/api/v1/teams', defaultTeamRouter);
app.use('/api/v1/projects', defaultProjectRouter);
app.use('/api/v1/projects/:projectId/milestones', defaultProjectMilestonesRouter);
app.use('/api/v1/tasks', defaultTaskRouter);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
