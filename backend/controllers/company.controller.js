import asyncHandler from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';
import {
  archiveCompany,
  assignCompany,
  createCompany,
  getCompanyById,
  getCompanyIntent,
  listCompanies,
  updateCompany,
} from '../services/company.service.js';

export const listCompaniesController = asyncHandler(async (req, res) => {
  const result = await listCompanies({
    actor: req.user,
    query: req.validatedQuery,
  });
  return sendSuccess(res, { companies: result.companies }, 200, result.meta);
});

export const createCompanyController = asyncHandler(async (req, res) => {
  const result = await createCompany({
    actor: req.user,
    payload: req.validatedBody,
  });
  return sendSuccess(res, result, 201);
});

export const getCompanyByIdController = asyncHandler(async (req, res) => {
  const result = await getCompanyById({
    actor: req.user,
    companyId: req.params.id,
  });
  return sendSuccess(res, result);
});

export const getCompanyIntentController = asyncHandler(async (req, res) => {
  const result = await getCompanyIntent({
    actor: req.user,
    companyId: req.params.id,
  });
  return sendSuccess(res, result);
});

export const updateCompanyController = asyncHandler(async (req, res) => {
  const result = await updateCompany({
    actor: req.user,
    companyId: req.params.id,
    payload: req.validatedBody,
  });
  return sendSuccess(res, result);
});

export const assignCompanyController = asyncHandler(async (req, res) => {
  const result = await assignCompany({
    actor: req.user,
    companyId: req.params.id,
    assignedTo: req.validatedBody.assignedTo,
  });
  return sendSuccess(res, result);
});

export const archiveCompanyController = asyncHandler(async (req, res) => {
  const result = await archiveCompany({
    actor: req.user,
    companyId: req.params.id,
  });
  return sendSuccess(res, result);
});
