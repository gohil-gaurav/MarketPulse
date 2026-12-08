import cors from 'cors';
import AppError from '../utils/AppError.js';

export function createCorsOptions(allowedOrigins = []) {
  const allowlist = new Set(allowedOrigins);

  return {
    origin(origin, callback) {
      // Allow non-browser / same-origin / server-to-server requests with no Origin header
      if (!origin) {
        return callback(null, true);
      }

      if (allowlist.has(origin)) {
        return callback(null, true);
      }

      return callback(
        new AppError('Origin is not permitted by CORS policy.', 403, 'CORS_ORIGIN_FORBIDDEN'),
      );
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  };
}

export function createCorsMiddleware(allowedOrigins = []) {
  return cors(createCorsOptions(allowedOrigins));
}
