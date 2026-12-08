import { apiClient } from './api';

export async function listNotifications(params = {}, config = {}) {
  const response = await apiClient.get('/notifications', { params, ...config });
  return response.data;
}

export async function markNotificationRead(id) {
  const response = await apiClient.patch(`/notifications/${id}/read`);
  return response.data;
}

export async function markAllNotificationsRead() {
  const response = await apiClient.patch('/notifications/read-all');
  return response.data;
}
