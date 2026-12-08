import { Router } from 'express';
import {
  createTaskController,
  deleteTaskController,
  getTaskByIdController,
  listTasksController,
  updateTaskController,
} from '../controllers/task.controller.js';
import { createAuthMiddleware } from '../middleware/auth.middleware.js';
import { requireRoles } from '../middleware/rbac.middleware.js';
import { validateObjectIdParam, validateRequest } from '../middleware/validate.middleware.js';
import {
  createTaskSchema,
  listTasksQuerySchema,
  updateTaskSchema,
} from '../validators/task.validator.js';

export function createTaskRouter({ env } = {}) {
  const router = Router();
  const authenticate = createAuthMiddleware({ env });

  router.use(authenticate);

  router.get(
    '/',
    requireRoles('Admin', 'Sales Manager', 'Sales Representative'),
    validateRequest({ query: listTasksQuerySchema }),
    listTasksController,
  );

  router.post(
    '/',
    requireRoles('Admin', 'Sales Manager', 'Sales Representative'),
    validateRequest({ body: createTaskSchema }),
    createTaskController,
  );

  router.get(
    '/:id',
    requireRoles('Admin', 'Sales Manager', 'Sales Representative'),
    validateObjectIdParam('id'),
    getTaskByIdController,
  );

  router.put(
    '/:id',
    requireRoles('Admin', 'Sales Manager', 'Sales Representative'),
    validateObjectIdParam('id'),
    validateRequest({ body: updateTaskSchema }),
    updateTaskController,
  );

  router.delete(
    '/:id',
    requireRoles('Admin', 'Sales Manager'),
    validateObjectIdParam('id'),
    deleteTaskController,
  );

  return router;
}
