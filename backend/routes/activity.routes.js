import { Router } from 'express';
import {
  createActivityController,
  createDemoSessionController,
  linkVisitorController,
  listActivitiesController,
  listDemoCompaniesController,
} from '../controllers/activity.controller.js';
import { createAuthMiddleware } from '../middleware/auth.middleware.js';
import { createPublicTrackingRateLimiter } from '../middleware/rateLimit.middleware.js';
import { requireRoles } from '../middleware/rbac.middleware.js';
import { validateRequest } from '../middleware/validate.middleware.js';
import {
  createActivityBodySchema,
  demoSessionBodySchema,
  linkVisitorBodySchema,
  listActivitiesQuerySchema,
} from '../validators/activity.validator.js';

export function createActivityRouter({ env, publicTrackingLimiterOptions } = {}) {
  const router = Router();
  const publicLimiter = createPublicTrackingRateLimiter(publicTrackingLimiterOptions);
  const authenticate = createAuthMiddleware({ env });

  // Pipeline 2: Public Demo & Activity Ingestion Endpoints (No Staff JWT)
  router.post(
    '/demo-session',
    publicLimiter,
    validateRequest({ body: demoSessionBodySchema }),
    createDemoSessionController({ env }),
  );

  router.get('/demo-companies', publicLimiter, listDemoCompaniesController);

  router.post(
    '/link-visitor',
    publicLimiter,
    validateRequest({ body: linkVisitorBodySchema }),
    linkVisitorController({ env }),
  );

  router.post(
    '/',
    publicLimiter,
    validateRequest({ body: createActivityBodySchema }),
    createActivityController({ env }),
  );

  // Pipeline 3: Protected Staff Activity Retrieval (Admin, Sales Manager, Sales Rep)
  router.get(
    '/',
    authenticate,
    requireRoles('Admin', 'Sales Manager', 'Sales Representative'),
    validateRequest({ query: listActivitiesQuerySchema }),
    listActivitiesController,
  );

  return router;
}
