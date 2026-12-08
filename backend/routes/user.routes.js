import { Router } from 'express';
import { createUserController } from '../controllers/user.controller.js';
import { createAuthMiddleware } from '../middleware/auth.middleware.js';
import { requireAdmin, requireRoles } from '../middleware/rbac.middleware.js';
import { validateObjectIdParam, validateRequest } from '../middleware/validate.middleware.js';
import {
  createUserBodySchema,
  listUsersQuerySchema,
  teamRepsQuerySchema,
  updateSystemSettingsBodySchema,
  updateUserBodySchema,
} from '../validators/user.validator.js';

export function createUserRouter({ env, onSessionsRevoked } = {}) {
  const router = Router();
  const authenticate = createAuthMiddleware({ env });
  const controller = createUserController({ env, onSessionsRevoked });

  router.use(authenticate);

  // Restricted Sales Manager + Admin endpoint (mounted before /:id)
  router.get(
    '/team-reps',
    requireRoles('Admin', 'Sales Manager'),
    validateRequest({ query: teamRepsQuerySchema }),
    controller.listTeamReps,
  );

  // Admin System Settings endpoints (DEC-017 / CL-01, mounted before /:id)
  router.get('/settings', requireAdmin, controller.getSettings);
  router.put(
    '/settings',
    requireAdmin,
    validateRequest({ body: updateSystemSettingsBodySchema }),
    controller.updateSettings,
  );

  // Admin User Directory & CRUD
  router.get(
    '/',
    requireAdmin,
    validateRequest({ query: listUsersQuerySchema }),
    controller.listUsers,
  );
  router.get('/:id', requireAdmin, validateObjectIdParam('id'), controller.getUser);
  router.post(
    '/',
    requireAdmin,
    validateRequest({ body: createUserBodySchema }),
    controller.createUser,
  );
  router.put(
    '/:id',
    requireAdmin,
    validateObjectIdParam('id'),
    validateRequest({ body: updateUserBodySchema }),
    controller.updateUser,
  );
  router.delete('/:id', requireAdmin, validateObjectIdParam('id'), controller.deleteUser);

  return router;
}
