import { logger } from '../utils/logger.js';
import { sendError } from '../utils/response.js';

export function createErrorMiddleware({ isProduction = false } = {}) {
  return function errorMiddleware(err, req, res, _next) {
    let statusCode = err?.statusCode || 500;
    let code = err?.errorCode || 'INTERNAL_SERVER_ERROR';
    let message = err?.message || 'An unexpected error occurred.';
    let details = Array.isArray(err?.details) ? err.details : [];

    // Malformed JSON payload from express.json()
    if (err?.type === 'entity.parse.failed' || (err instanceof SyntaxError && err.status === 400)) {
      statusCode = 400;
      code = 'VALIDATION_ERROR';
      message = 'Malformed JSON request body.';
      details = [];
    } else if (err?.type === 'entity.too.large') {
      statusCode = 413;
      code = 'PAYLOAD_TOO_LARGE';
      message = 'Request payload exceeds the allowed size limit.';
      details = [];
    } else if (err?.name === 'ValidationError' && err?.errors) {
      statusCode = 400;
      code = 'VALIDATION_ERROR';
      message = 'Database validation failed.';
      details = Object.values(err.errors).map((e) => ({
        field: e.path,
        message: e.message,
      }));
    } else if (err?.name === 'CastError') {
      statusCode = 400;
      code = 'INVALID_OBJECT_ID';
      message = `Invalid identifier format for field "${err.path}".`;
      details = [];
    } else if (err?.code === 11000) {
      statusCode = 409;
      code = 'DUPLICATE_KEY';
      const duplicateFields = err.keyPattern ? Object.keys(err.keyPattern) : [];
      message = duplicateFields.length
        ? `Duplicate value for unique field(s): ${duplicateFields.join(', ')}.`
        : 'Duplicate value violates a unique constraint.';
      details = duplicateFields.map((field) => ({ field }));
    }

    if (statusCode >= 500) {
      logger.error('Unhandled server error', {
        method: req.method,
        path: req.originalUrl,
        statusCode,
        error: err,
      });
      if (isProduction) {
        message = 'Internal server error.';
        details = [];
      }
    } else {
      logger.warn('Operational request error', {
        method: req.method,
        path: req.originalUrl,
        statusCode,
        code,
      });
    }

    return sendError(res, {
      statusCode,
      code,
      message,
      details,
    });
  };
}
