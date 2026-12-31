import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import { pinoHttp } from 'pino-http';

import { env } from './config/env.js';
import { logger } from './config/logger.js';

import { createHealthRouter } from './modules/health/health.routes.js';
import { createDocsRouter } from './infrastructure/docs/swagger.config.js';
import { createRateLimitMiddleware } from './common/security/rate-limit.middleware.js';
import { ddosProtectionMiddleware } from './common/security/ddos-protection.middleware.js';
import { RateLimitConfig } from './infrastructure/rate-limiter/rate-limit.config.js';
import { defaultUserRouter, defaultAuthRouter } from './modules/users/index.js';
import { defaultPersonalFilesRouter } from './modules/users/routes/personal-files.routes.js';
import { defaultTeamRouter } from './modules/teams/index.js';
import { defaultTeamChangeRequestRouter } from './modules/teams/routes/team-change-request.routes.js';
import { defaultProjectRouter } from './modules/projects/index.js';
import { defaultTaskRouter, defaultProjectMilestonesRouter } from './modules/tasks/index.js';
import { defaultAssessmentRouter } from './modules/assessments/index.js';
import { defaultCandidateExamRouter } from './modules/assessments/routes/candidate-exam.routes.js';
import { defaultRecruitmentRouter } from './modules/recruitment/routes/recruitment.routes.js';
import { defaultInvigilationRouter } from './modules/invigilation/routes/invigilation.routes.js';
import { defaultProvisioningRouter } from './modules/provisioning/routes/provisioning.routes.js';
import { defaultNotificationRouter } from './modules/notifications/routes/notification.routes.js';
import { defaultNoticeRouter } from './modules/notifications/routes/notice.routes.js';
import { defaultPublicRecruitmentRouter } from './modules/recruitment/routes/public-recruitment.routes.js';
import { defaultPublicMembersRouter } from './modules/users/routes/public-members.routes.js';
import { defaultAuthMiddleware } from './common/auth/auth.middleware.js';
import { notFoundHandler } from './middleware/not-found.middleware.js';
import { errorHandler } from './middleware/error.middleware.js';

const app = express();

const allowedOrigins = env.CORS_ORIGIN
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

app.disable('x-powered-by');
app.set('trust proxy', 1);

app.use(
  helmet({
    contentSecurityPolicy: false,
    frameguard: { action: 'deny' },
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
    hsts: env.NODE_ENV === 'production' ? { maxAge: 31536000, includeSubDomains: true } : false,
  }),
);

// Security transport headers & anti-caching for sensitive auth/portal routes
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Permissions-Policy', 'camera=(self), microphone=(self), geolocation=()');
  const reqId = req.headers['x-request-id'];
  if (typeof reqId === 'string' && reqId.length <= 64) {
    res.setHeader('X-Request-Id', reqId);
  }
  if (
    req.path.startsWith('/api/v1/auth') ||
    req.path.startsWith('/api/v1/assessments/portal')
  ) {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    res.setHeader('Pragma', 'no-cache');
  }
  next();
});

app.use(
  cors({
    origin: allowedOrigins,
    credentials: true,
    allowedHeaders: [
      'Content-Type',
      'Authorization',
      'x-candidate-session',
      'x-request-id',
      'x-requested-with',
    ],
  }),
);

app.use(express.json({ limit: '5mb' }));
app.use(express.urlencoded({ extended: true, limit: '5mb' }));

app.use(
  pinoHttp({
    logger,
    autoLogging: {
      ignore: (req) => {
        // Suppress noisy JSON log lines for static swagger assets
        return (
          req.url?.startsWith('/doc') ||
          req.url?.startsWith('/api-docs') ||
          req.url?.includes('swagger-ui')
        );
      },
    },
  }),
);

// Anti-DDoS / DoS burst shield & global API rate limiting
app.use(ddosProtectionMiddleware);
app.use(
  createRateLimitMiddleware(
    'api',
    RateLimitConfig.generalApi.limit,
    RateLimitConfig.generalApi.windowSeconds,
  ),
);

// Global authentication middleware to verify Bearer JWT and populate req.user principal
app.use(defaultAuthMiddleware);

app.get('/', (_req, res) => {
  return res.redirect('/doc');
});

// Swagger / OpenAPI Interactive Documentation
app.use(createDocsRouter());

app.use('/api/v1', createHealthRouter());
app.use('/api/v1/auth', defaultAuthRouter);
app.use('/api/v1/users', defaultUserRouter);
app.use('/api/v1/personal-files', defaultPersonalFilesRouter);
app.use('/api/v1/team-change-requests', defaultTeamChangeRequestRouter);
app.use('/api/v1/teams', defaultTeamRouter);
app.use('/api/v1/projects', defaultProjectRouter);
app.use('/api/v1/projects/:projectId/milestones', defaultProjectMilestonesRouter);
app.use('/api/v1/tasks', defaultTaskRouter);
app.use('/api/v1/assessments', defaultAssessmentRouter);
app.use('/api/v1/candidate-exam', defaultCandidateExamRouter);
app.use('/api/v1/recruitment', defaultRecruitmentRouter);
app.use('/api/v1/invigilation', defaultInvigilationRouter);
app.use('/api/v1/provisioning', defaultProvisioningRouter);
app.use('/api/v1/notifications', defaultNotificationRouter);
app.use('/api/v1/notices', defaultNoticeRouter);
app.use('/api/v1/public/recruitment', defaultPublicRecruitmentRouter);
app.use('/api/v1/public/members', defaultPublicMembersRouter);

app.use(notFoundHandler);
app.use(errorHandler);

export { app };
export default app;
