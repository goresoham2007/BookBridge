import { logger } from '../config/logger.js';
import { env } from '../config/env.js';

export function errorHandler(err, _req, res, _next) {
  let statusCode = err.statusCode || 500;
  let code = err.code || 'INTERNAL_SERVER_ERROR';
  let message = err.message || 'An unexpected error occurred';
  const details = err.details;

  if (err.name === 'MulterError') {
    statusCode = 400;
    code = 'UPLOAD_ERROR';
    message = err.code === 'LIMIT_FILE_SIZE' ? 'Uploaded file exceeds maximum allowed size' : err.message;
  } else if (err.code === 'P2002') {
    statusCode = 409;
    code = 'CONFLICT';
    message = 'A record with this unique value already exists';
  } else if (err.code === 'P2025') {
    statusCode = 404;
    code = 'NOT_FOUND';
    message = 'Requested record was not found';
  }

  if (statusCode >= 500) {
    logger.error({ err, statusCode }, message);
  } else {
    logger.warn({ code, statusCode }, message);
  }

  res.status(statusCode).json({
    success: false,
    error: {
      code,
      message: env.NODE_ENV === 'production' && statusCode === 500 ? 'An unexpected error occurred' : message,
      ...(details ? { details } : {}),
    },
  });
}
