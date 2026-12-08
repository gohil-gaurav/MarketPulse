import { Router } from 'express';
import {
  archiveCompanyController,
  assignCompanyController,
  createCompanyController,
  getCompanyByIdController,
  getCompanyIntentController,
  listCompaniesController,
  updateCompanyController,
} from '../controllers/company.controller.js';
import { createAuthMiddleware } from '../middleware/auth.middleware.js';
import { requireRoles } from '../middleware/rbac.middleware.js';
import { validateObjectIdParam, validateRequest } from '../middleware/validate.middleware.js';
import {
  assignCompanyBodySchema,
  createCompanyBodySchema,
  listCompaniesQuerySchema,
  updateCompanyBodySchema,
} from '../validators/company.validator.js';

export function createCompanyRouter({ env } = {}) {
  const router = Router();
  const authenticate = createAuthMiddleware({ env });

  router.use(authenticate);

  router.get(
    '/',
    requireRoles('Admin', 'Sales Manager', 'Sales Representative', 'Marketing Manager'),
    validateRequest({ query: listCompaniesQuerySchema }),
    listCompaniesController,
  );

  router.post(
    '/',
    requireRoles('Admin', 'Sales Manager'),
    validateRequest({ body: createCompanyBodySchema }),
    createCompanyController,
  );

  router.get(
    '/:id',
    requireRoles('Admin', 'Sales Manager', 'Sales Representative'),
    validateObjectIdParam('id'),
    getCompanyByIdController,
  );

  router.get(
    '/:id/intent',
    requireRoles('Admin', 'Sales Manager', 'Sales Representative'),
    validateObjectIdParam('id'),
    getCompanyIntentController,
  );

  router.put(
    '/:id',
    requireRoles('Admin', 'Sales Manager'),
    validateObjectIdParam('id'),
    validateRequest({ body: updateCompanyBodySchema }),
    updateCompanyController,
  );

  router.patch(
    '/:id/assign',
    requireRoles('Admin', 'Sales Manager'),
    validateObjectIdParam('id'),
    validateRequest({ body: assignCompanyBodySchema }),
    assignCompanyController,
  );

  router.delete(
    '/:id',
    requireRoles('Admin'),
    validateObjectIdParam('id'),
    archiveCompanyController,
  );

  return router;
}
