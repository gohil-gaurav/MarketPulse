import asyncHandler from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';
import { getDashboardAnalytics } from '../services/analytics.service.js';

export const getDashboardAnalyticsController = asyncHandler(async (req, res) => {
  const { data, meta } = await getDashboardAnalytics({
    actor: req.user,
    query: req.validatedQuery || req.query,
  });
  sendSuccess(res, data, 200, meta);
});
