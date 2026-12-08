import { Router } from 'express';
import { createHealthRouter } from './health.routes.js';
import { createApiRateLimiter } from '../middleware/rateLimit.middleware.js';

export function createRootRouter({ getDbState, apiLimiterOptions } = {}) {
  const router = Router();

  router.use('/health', createHealthRouter({ getDbState }));
  router.use('/api', createApiRateLimiter(apiLimiterOptions));

  return router;
}
