import asyncHandler from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';
import {
  changeOwnPassword,
  getCurrentUser,
  loginUser,
  logoutAllSessions,
  logoutCurrentSession,
  registerUser,
  updateOwnProfile,
} from '../services/auth.service.js';

export function createAuthController({ env, onSessionsRevoked } = {}) {
  return {
    register: asyncHandler(async (req, res) => {
      const result = await registerUser(req.validatedBody, {
        userAgent: req.headers['user-agent'],
        env,
      });
      return sendSuccess(res, result, 201);
    }),

    login: asyncHandler(async (req, res) => {
      const result = await loginUser(req.validatedBody, {
        userAgent: req.headers['user-agent'],
        env,
      });
      return sendSuccess(res, result, 200);
    }),

    logout: asyncHandler(async (req, res) => {
      const result = await logoutCurrentSession({
        userId: req.user._id,
        sessionId: req.user.sessionId,
        onSessionsRevoked,
      });
      return sendSuccess(res, result, 200);
    }),

    logoutAll: asyncHandler(async (req, res) => {
      const result = await logoutAllSessions({
        userId: req.user._id,
        onSessionsRevoked,
      });
      return sendSuccess(res, result, 200);
    }),

    me: asyncHandler(async (req, res) => {
      const user = await getCurrentUser(req.user._id);
      return sendSuccess(res, { user }, 200);
    }),

    updateProfile: asyncHandler(async (req, res) => {
      const user = await updateOwnProfile(req.user._id, req.validatedBody);
      return sendSuccess(res, { user }, 200);
    }),

    changePassword: asyncHandler(async (req, res) => {
      const result = await changeOwnPassword(req.user._id, req.validatedBody, {
        env,
        onSessionsRevoked,
      });
      return sendSuccess(res, result, 200);
    }),
  };
}
