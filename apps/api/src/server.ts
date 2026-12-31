// Enable JSON serialization for BigInt values returned by database queries
(BigInt.prototype as any).toJSON = function () {
  return Number(this);
};

import app from './app.js';
import { env } from './config/env.js';
import { logger } from './config/logger.js';

const server = app.listen(env.PORT, () => {
  logger.info({ port: env.PORT }, 'API server started');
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
