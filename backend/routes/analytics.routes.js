import { Router } from 'express';
import { USER_ROLES } from '../config/constants.js';
import { createAuthMiddleware } from '../middleware/auth.middleware.js';
import { requireRoles } from '../middleware/rbac.middleware.js';
import { validateRequest } from '../middleware/validate.middleware.js';
import { dashboardQuerySchema } from '../validators/analytics.validator.js';
import { getDashboardAnalyticsController } from '../controllers/analytics.controller.js';

export function createAnalyticsRouter({ env }) {
  const router = Router();
  const requireAuth = createAuthMiddleware({ env });

  router.use(requireAuth);

  router.get(
    '/dashboard',
    requireRoles(...USER_ROLES),
    validateRequest({ query: dashboardQuerySchema }),
    getDashboardAnalyticsController,
  );

  return router;
}
