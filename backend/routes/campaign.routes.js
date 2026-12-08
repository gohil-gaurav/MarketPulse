import { Router } from 'express';
import {
  addCampaignAccountsController,
  createCampaignController,
  deleteCampaignController,
  getCampaignByIdController,
  listCampaignsController,
  removeCampaignAccountController,
  targetCompaniesController,
  updateCampaignController,
} from '../controllers/campaign.controller.js';
import { createAuthMiddleware } from '../middleware/auth.middleware.js';
import { requireRoles } from '../middleware/rbac.middleware.js';
import { validateObjectIdParam, validateRequest } from '../middleware/validate.middleware.js';
import {
  addCampaignAccountsBodySchema,
  createCampaignBodySchema,
  listCampaignsQuerySchema,
  targetCompaniesQuerySchema,
  updateCampaignBodySchema,
} from '../validators/campaign.validator.js';

export function createCampaignRouter({ env } = {}) {
  const router = Router();
  const authenticate = createAuthMiddleware({ env });
  const allowCampaignRoles = requireRoles('Admin', 'Marketing Manager');

  router.use(authenticate, allowCampaignRoles);

  router.get(
    '/target-companies',
    validateRequest({ query: targetCompaniesQuerySchema }),
    targetCompaniesController,
  );

  router.get(
    '/',
    validateRequest({ query: listCampaignsQuerySchema }),
    listCampaignsController,
  );

  router.post(
    '/',
    validateRequest({ body: createCampaignBodySchema }),
    createCampaignController,
  );

  router.get(
    '/:id',
    validateObjectIdParam('id'),
    getCampaignByIdController,
  );

  router.put(
    '/:id',
    validateObjectIdParam('id'),
    validateRequest({ body: updateCampaignBodySchema }),
    updateCampaignController,
  );

  router.delete(
    '/:id',
    validateObjectIdParam('id'),
    deleteCampaignController,
  );

  router.post(
    '/:id/accounts',
    validateObjectIdParam('id'),
    validateRequest({ body: addCampaignAccountsBodySchema }),
    addCampaignAccountsController,
  );

  router.delete(
    '/:id/accounts/:companyId',
    validateObjectIdParam('id'),
    validateObjectIdParam('companyId'),
    removeCampaignAccountController,
  );

  return router;
}
