import { Router } from 'express';
import { createHealthRouter } from './health.routes.js';
import { createAuthRouter } from './auth.routes.js';
import { createUserRouter } from './user.routes.js';
import { createCompanyRouter } from './company.routes.js';
import { createContactRouter } from './contact.routes.js';
import { createLeadRouter } from './lead.routes.js';
import { createApiRateLimiter } from '../middleware/rateLimit.middleware.js';

export function createRootRouter({
  env,
  getDbState,
  apiLimiterOptions,
  authLimiterOptions,
  onSessionsRevoked,
} = {}) {
  const router = Router();

  router.use('/health', createHealthRouter({ getDbState }));
  router.use('/api', createApiRateLimiter(apiLimiterOptions));
  router.use('/api/auth', createAuthRouter({ env, authLimiterOptions, onSessionsRevoked }));
  router.use('/api/users', createUserRouter({ env, onSessionsRevoked }));
  router.use('/api/companies', createCompanyRouter({ env }));
  router.use('/api/contacts', createContactRouter({ env }));
  router.use('/api/leads', createLeadRouter({ env }));

  return router;
}
