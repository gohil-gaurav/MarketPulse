import { Router } from 'express';
import { createHealthRouter } from './health.routes.js';
import { createAuthRouter } from './auth.routes.js';
import { createUserRouter } from './user.routes.js';
import { createCompanyRouter } from './company.routes.js';
import { createContactRouter } from './contact.routes.js';
import { createLeadRouter } from './lead.routes.js';
import { createActivityRouter } from './activity.routes.js';
import { createCampaignRouter } from './campaign.routes.js';
import { createAnalyticsRouter } from './analytics.routes.js';
import { createTaskRouter } from './task.routes.js';
import { createNotificationRouter } from './notification.routes.js';
import { createApiRateLimiter } from '../middleware/rateLimit.middleware.js';

export function createRootRouter({
  env,
  getDbState,
  apiLimiterOptions,
  authLimiterOptions,
  publicTrackingLimiterOptions,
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
  router.use('/api/activities', createActivityRouter({ env, publicTrackingLimiterOptions }));
  router.use('/api/campaigns', createCampaignRouter({ env }));
  router.use('/api/analytics', createAnalyticsRouter({ env }));
  router.use('/api/tasks', createTaskRouter({ env }));
  router.use('/api/notifications', createNotificationRouter({ env }));

  return router;
}
