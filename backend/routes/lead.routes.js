import { Router } from 'express';
import {
  addLeadNoteController,
  assignLeadController,
  createLeadController,
  deleteLeadController,
  getLeadByIdController,
  listLeadsController,
  updateLeadController,
} from '../controllers/lead.controller.js';
import { createAuthMiddleware } from '../middleware/auth.middleware.js';
import { requireRoles } from '../middleware/rbac.middleware.js';
import { validateObjectIdParam, validateRequest } from '../middleware/validate.middleware.js';
import {
  addLeadNoteBodySchema,
  assignLeadBodySchema,
  createLeadBodySchema,
  listLeadsQuerySchema,
  updateLeadBodySchema,
} from '../validators/lead.validator.js';

export function createLeadRouter({ env } = {}) {
  const router = Router();
  const authenticate = createAuthMiddleware({ env });

  router.use(authenticate);

  router.get(
    '/',
    requireRoles('Admin', 'Sales Manager', 'Sales Representative'),
    validateRequest({ query: listLeadsQuerySchema }),
    listLeadsController,
  );

  router.post(
    '/',
    requireRoles('Admin', 'Sales Manager', 'Sales Representative'),
    validateRequest({ body: createLeadBodySchema }),
    createLeadController,
  );

  router.get(
    '/:id',
    requireRoles('Admin', 'Sales Manager', 'Sales Representative'),
    validateObjectIdParam('id'),
    getLeadByIdController,
  );

  router.put(
    '/:id',
    requireRoles('Admin', 'Sales Manager', 'Sales Representative'),
    validateObjectIdParam('id'),
    validateRequest({ body: updateLeadBodySchema }),
    updateLeadController,
  );

  router.patch(
    '/:id/assign',
    requireRoles('Admin', 'Sales Manager'),
    validateObjectIdParam('id'),
    validateRequest({ body: assignLeadBodySchema }),
    assignLeadController,
  );

  router.post(
    '/:id/notes',
    requireRoles('Admin', 'Sales Manager', 'Sales Representative'),
    validateObjectIdParam('id'),
    validateRequest({ body: addLeadNoteBodySchema }),
    addLeadNoteController,
  );

  router.delete(
    '/:id',
    requireRoles('Admin', 'Sales Manager'),
    validateObjectIdParam('id'),
    deleteLeadController,
  );

  return router;
}
