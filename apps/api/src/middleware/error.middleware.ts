import type { ErrorRequestHandler } from 'express';
import { logger } from '../config/logger.js';
import { AppError } from '../utils/app-error.js';

export const errorHandler: ErrorRequestHandler = (
  error: unknown,
  _req,
  res,
  _next,
) => {
  const statusCode = error instanceof AppError ? error.statusCode : 500;

  const message =
    error instanceof AppError
      ? error.message
      : 'Internal server error';

  if (statusCode >= 500) {
    logger.error({ err: error }, 'Internal server error');
  }

  res.status(statusCode).json({
    success: false,
    error: {
      message,
      ...(process.env.EXPOSE_ERROR_STACKS === 'true' && error instanceof Error
        ? { stack: error.stack }
        : {}),
    },
  });
};
