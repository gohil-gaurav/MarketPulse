import { Router } from 'express';
import {
  addLeadNoteController,
  assignLeadController,
  convertEnquiryToLeadController,
  createLeadController,
  deleteLeadController,
  getLeadByIdController,
  listLeadsController,
  listLeadsKanbanController,
  updateLeadController,
} from '../controllers/lead.controller.js';
import { createAuthMiddleware } from '../middleware/auth.middleware.js';
import { requireRoles } from '../middleware/rbac.middleware.js';
import { validateObjectIdParam, validateRequest } from '../middleware/validate.middleware.js';
import {
  addLeadNoteBodySchema,
  assignLeadBodySchema,
  convertEnquiryToLeadBodySchema,
  createLeadBodySchema,
  listLeadsKanbanQuerySchema,
  listLeadsQuerySchema,
  updateLeadBodySchema,
} from '../validators/lead.validator.js';

export function createLeadRouter({ env } = {}) {
  const router = Router();
  const authenticate = createAuthMiddleware({ env });

  router.use(authenticate);

  router.post(
    '/from-enquiry/:activityId',
    requireRoles('Admin', 'Sales Manager', 'Sales Representative'),
    validateObjectIdParam('activityId'),
    validateRequest({ body: convertEnquiryToLeadBodySchema }),
    convertEnquiryToLeadController,
  );

  router.get(
    '/',
    requireRoles('Admin', 'Sales Manager', 'Sales Representative'),
    validateRequest({ query: listLeadsQuerySchema }),
    listLeadsController,
  );

  router.get(
    '/kanban',
    requireRoles('Admin', 'Sales Manager', 'Sales Representative'),
    validateRequest({ query: listLeadsKanbanQuerySchema }),
    listLeadsKanbanController,
  );

  router.post(
    '/',
    requireRoles('Admin', 'Sales Manager', 'Sales Representative'),
    validateRequest({ body: createLeadBodySchema }),
    createLeadController,
  );

  router.post(
    '/from-enquiry/:activityId',
    requireRoles('Admin', 'Sales Manager', 'Sales Representative'),
    validateObjectIdParam('activityId'),
    validateRequest({ body: convertEnquiryToLeadBodySchema }),
    convertEnquiryToLeadController,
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
