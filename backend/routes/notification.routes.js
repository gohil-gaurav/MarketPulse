import { Router } from 'express';
import {
  listNotificationsController,
  markAllNotificationsReadController,
  markNotificationReadController,
} from '../controllers/notification.controller.js';
import { createAuthMiddleware } from '../middleware/auth.middleware.js';
import { validateObjectIdParam, validateRequest } from '../middleware/validate.middleware.js';
import { listNotificationsQuerySchema } from '../validators/notification.validator.js';

export function createNotificationRouter({ env } = {}) {
  const router = Router();
  const authenticate = createAuthMiddleware({ env });

  router.use(authenticate);

  router.get(
    '/',
    validateRequest({ query: listNotificationsQuerySchema }),
    listNotificationsController,
  );

  router.patch('/read-all', markAllNotificationsReadController);

  router.patch(
    '/:id/read',
    validateObjectIdParam('id'),
    markNotificationReadController,
  );

  return router;
}
