// Enable JSON serialization for BigInt values returned by database queries
(BigInt.prototype as any).toJSON = function () {
  return Number(this);
};

import app from './app.js';
import { env } from './config/env.js';
import { logger } from './config/logger.js';

const server = app.listen(env.PORT, () => {
  const line = '═'.repeat(60);
  console.log(`\n\x1b[36m╔${line}╗\x1b[0m`);
  console.log(`\x1b[36m║\x1b[0m  \x1b[1m\x1b[32mCOLLABORATORS PLATFORM API ENGINE\x1b[0m                     \x1b[36m║\x1b[0m`);
  console.log(`\x1b[36m╠${line}╣\x1b[0m`);
  console.log(`\x1b[36m║\x1b[0m  🚀  \x1b[1mServer\x1b[0m        : \x1b[34mhttp://localhost:${env.PORT}\x1b[0m              \x1b[36m║\x1b[0m`);
  console.log(`\x1b[36m║\x1b[0m  📖  \x1b[1mSwagger Docs\x1b[0m  : \x1b[33mhttp://localhost:${env.PORT}/doc\x1b[0m          \x1b[36m║\x1b[0m`);
  console.log(`\x1b[36m║\x1b[0m  ⚡  \x1b[1mOpenAPI Spec\x1b[0m  : \x1b[35mhttp://localhost:${env.PORT}/doc.json\x1b[0m     \x1b[36m║\x1b[0m`);
  console.log(`\x1b[36m║\x1b[0m  🏥  \x1b[1mHealth Check\x1b[0m  : \x1b[32mhttp://localhost:${env.PORT}/api/v1/health\x1b[0m \x1b[36m║\x1b[0m`);
  console.log(`\x1b[36m║\x1b[0m  🛡️   \x1b[1mSecurity\x1b[0m      : \x1b[36mRate Limiting, Helmet, RBAC Active\x1b[0m \x1b[36m║\x1b[0m`);
  console.log(`\x1b[36m╚${line}╝\x1b[0m\n`);

  logger.info(
    {
      port: env.PORT,
      environment: env.NODE_ENV,
      documentationUrl: `http://localhost:${env.PORT}/doc`,
    },
    'Collaborators API started',
  );
});

server.on('error', (error) => {
  logger.fatal({ err: error }, 'Failed to start server');
  process.exit(1);
});

const shutdown = (signal: string) => {
  logger.info({ signal }, 'Shutting down server');

  server.close((error) => {
    if (error) {
      logger.error({ err: error }, 'Server shutdown failed');
      process.exit(1);
    }

    logger.info('Server shut down successfully');
    process.exit(0);
  });
};

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
