import asyncHandler from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';
import {
  addCampaignAccounts,
  createCampaign,
  deleteCampaign,
  findTargetCompanies,
  getCampaignById,
  listCampaigns,
  removeCampaignAccount,
  updateCampaign,
} from '../services/campaign.service.js';

export const targetCompaniesController = asyncHandler(async (req, res) => {
  const { companies, meta } = await findTargetCompanies(req.validatedQuery || req.query);
  sendSuccess(res, { companies }, 200, meta);
});

export const listCampaignsController = asyncHandler(async (req, res) => {
  const { campaigns, meta } = await listCampaigns({
    actor: req.user,
    query: req.validatedQuery || req.query,
  });
  sendSuccess(res, { campaigns }, 200, meta);
});

export const createCampaignController = asyncHandler(async (req, res) => {
  const campaign = await createCampaign({
    actor: req.user,
    payload: req.validatedBody || req.body,
  });
  sendSuccess(res, { campaign }, 201);
});

export const getCampaignByIdController = asyncHandler(async (req, res) => {
  const data = await getCampaignById({
    actor: req.user,
    campaignId: req.params.id,
  });
  sendSuccess(res, data, 200);
});

export const updateCampaignController = asyncHandler(async (req, res) => {
  const campaign = await updateCampaign({
    campaignId: req.params.id,
    payload: req.validatedBody || req.body,
  });
  sendSuccess(res, { campaign }, 200);
});

export const deleteCampaignController = asyncHandler(async (req, res) => {
  const result = await deleteCampaign({
    campaignId: req.params.id,
  });
  sendSuccess(res, result, 200);
});

export const addCampaignAccountsController = asyncHandler(async (req, res) => {
  const { companyIds } = req.validatedBody || req.body;
  const result = await addCampaignAccounts({
    actor: req.user,
    campaignId: req.params.id,
    companyIds,
  });
  sendSuccess(res, result, 200);
});

export const removeCampaignAccountController = asyncHandler(async (req, res) => {
  const result = await removeCampaignAccount({
    campaignId: req.params.id,
    companyId: req.params.companyId,
  });
  sendSuccess(res, result, 200);
});
