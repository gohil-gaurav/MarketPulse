import {
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '../services/notification.service.js';
import asyncHandler from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';

export const listNotificationsController = asyncHandler(async (req, res) => {
  const { notifications, meta } = await listNotifications({
    actor: req.user,
    query: req.validatedQuery || req.query,
  });
  return sendSuccess(res, { notifications }, 200, meta);
});

export const markNotificationReadController = asyncHandler(async (req, res) => {
  const notification = await markNotificationRead({
    actor: req.user,
    notificationId: req.params.id,
  });
  return sendSuccess(res, { notification }, 200);
});

export const markAllNotificationsReadController = asyncHandler(async (req, res) => {
  const result = await markAllNotificationsRead({ actor: req.user });
  return sendSuccess(res, result, 200);
});
