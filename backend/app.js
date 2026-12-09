import express from 'express';
import { createCorsMiddleware } from './config/cors.js';
import { applySecurityMiddleware } from './middleware/security.middleware.js';
import { createRootRouter } from './routes/index.js';
import notFoundMiddleware from './middleware/notFound.middleware.js';
import { createErrorMiddleware } from './middleware/error.middleware.js';

export function createApp({
  env,
  getDbState,
  apiLimiterOptions,
  authLimiterOptions,
  publicTrackingLimiterOptions,
  onSessionsRevoked,
} = {}) {
  const app = express();
  const corsOrigins = env?.corsOrigins ?? ['http://localhost:5173', 'http://localhost:5174'];
  const isProduction = Boolean(env?.isProduction);

  if (isProduction) {
    app.set('trust proxy', 1);
  }

  applySecurityMiddleware(app);
  app.use(createCorsMiddleware(corsOrigins));

  app.use(
    '/',
    createRootRouter({
      env,
      getDbState,
      apiLimiterOptions,
      authLimiterOptions,
      publicTrackingLimiterOptions,
      onSessionsRevoked,
    }),
  );

  app.use(notFoundMiddleware);
  app.use(createErrorMiddleware({ isProduction }));

  return app;
}

export default createApp;
