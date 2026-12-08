import { Router } from 'express';
import {
  createContactController,
  deleteContactController,
  getContactByIdController,
  listContactsController,
  updateContactController,
} from '../controllers/contact.controller.js';
import { createAuthMiddleware } from '../middleware/auth.middleware.js';
import { requireRoles } from '../middleware/rbac.middleware.js';
import { validateObjectIdParam, validateRequest } from '../middleware/validate.middleware.js';
import {
  createContactBodySchema,
  listContactsQuerySchema,
  updateContactBodySchema,
} from '../validators/contact.validator.js';

export function createContactRouter({ env } = {}) {
  const router = Router();
  const authenticate = createAuthMiddleware({ env });

  router.use(authenticate);

  router.get(
    '/',
    requireRoles('Admin', 'Sales Manager', 'Sales Representative'),
    validateRequest({ query: listContactsQuerySchema }),
    listContactsController,
  );

  router.post(
    '/',
    requireRoles('Admin', 'Sales Manager', 'Sales Representative'),
    validateRequest({ body: createContactBodySchema }),
    createContactController,
  );

  router.get(
    '/:id',
    requireRoles('Admin', 'Sales Manager', 'Sales Representative'),
    validateObjectIdParam('id'),
    getContactByIdController,
  );

  router.put(
    '/:id',
    requireRoles('Admin', 'Sales Manager', 'Sales Representative'),
    validateObjectIdParam('id'),
    validateRequest({ body: updateContactBodySchema }),
    updateContactController,
  );

  router.delete(
    '/:id',
    requireRoles('Admin', 'Sales Manager'),
    validateObjectIdParam('id'),
    deleteContactController,
  );

  return router;
}
