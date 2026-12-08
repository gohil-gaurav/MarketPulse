import asyncHandler from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';
import {
  createDemoSession,
  ingestActivity,
  linkVisitorToDemoCompany,
  listActivities,
  listDemoCompanies,
} from '../services/activity.service.js';

export function createDemoSessionController({ env }) {
  return asyncHandler(async (req, res) => {
    const data = createDemoSession({ env });
    sendSuccess(res, data, 201);
  });
}

export const listDemoCompaniesController = asyncHandler(async (req, res) => {
  const data = await listDemoCompanies();
  sendSuccess(res, data, 200);
});

export function createActivityController({ env }) {
  return asyncHandler(async (req, res) => {
    const result = await ingestActivity({
      payload: req.validatedBody || req.body,
      env,
    });
    const statusCode = result.pendingRecovery ? 202 : result.duplicate ? 200 : 201;
    sendSuccess(res, result, statusCode);
  });
}

export function linkVisitorController({ env }) {
  return asyncHandler(async (req, res) => {
    const data = await linkVisitorToDemoCompany({
      payload: req.validatedBody || req.body,
      env,
    });
    sendSuccess(res, data, 200);
  });
}

export const listActivitiesController = asyncHandler(async (req, res) => {
  const { activities, meta } = await listActivities({
    actor: req.user,
    query: req.validatedQuery || req.query,
  });
  sendSuccess(res, { activities }, 200, meta);
});
