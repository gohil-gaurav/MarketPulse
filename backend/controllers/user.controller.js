import asyncHandler from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';
import {
  createUserByAdmin,
  deleteUserByAdmin,
  getSystemSettings,
  getUserById,
  listTeamReps,
  listUsers,
  updateSystemSettings,
  updateUserByAdmin,
} from '../services/user.service.js';

export function createUserController({ env, onSessionsRevoked } = {}) {
  return {
    listUsers: asyncHandler(async (req, res) => {
      const { users, meta } = await listUsers(req.validatedQuery);
      return sendSuccess(res, { users }, 200, meta);
    }),

    getUser: asyncHandler(async (req, res) => {
      const user = await getUserById(req.params.id);
      return sendSuccess(res, { user }, 200);
    }),

    createUser: asyncHandler(async (req, res) => {
      const user = await createUserByAdmin(req.validatedBody, { env });
      return sendSuccess(res, { user }, 201);
    }),

    updateUser: asyncHandler(async (req, res) => {
      const user = await updateUserByAdmin(req.params.id, req.validatedBody, {
        actorId: req.user._id,
        onSessionsRevoked,
      });
      return sendSuccess(res, { user }, 200);
    }),

    deleteUser: asyncHandler(async (req, res) => {
      const result = await deleteUserByAdmin(req.params.id, {
        actorId: req.user._id,
        onSessionsRevoked,
      });
      return sendSuccess(res, result, 200);
    }),

    listTeamReps: asyncHandler(async (req, res) => {
      const reps = await listTeamReps(req.user, req.validatedQuery);
      return sendSuccess(res, { reps }, 200);
    }),

    getSettings: asyncHandler(async (_req, res) => {
      const settings = await getSystemSettings();
      return sendSuccess(res, settings, 200);
    }),

    updateSettings: asyncHandler(async (req, res) => {
      const settings = await updateSystemSettings(req.validatedBody, {
        actorId: req.user._id,
      });
      return sendSuccess(res, settings, 200);
    }),
  };
}
