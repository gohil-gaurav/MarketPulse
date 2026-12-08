import apiClient from '@/services/api';

export async function registerUser(payload) {
  const response = await apiClient.post('/auth/register', payload);
  return response.data.data;
}

export async function loginUser(payload) {
  const response = await apiClient.post('/auth/login', payload);
  return response.data.data;
}

export async function logoutCurrentSession() {
  const response = await apiClient.post('/auth/logout', {}, { skipAuthRedirect: true });
  return response.data.data;
}

export async function logoutAllSessions() {
  const response = await apiClient.post('/auth/logout-all', {}, { skipAuthRedirect: true });
  return response.data.data;
}

export async function fetchCurrentUser() {
  const response = await apiClient.get('/auth/me', { skipAuthRedirect: true });
  return response.data.data.user;
}

export async function updateOwnProfile(payload) {
  const response = await apiClient.put('/auth/profile', payload);
  return response.data.data.user;
}

export async function changeOwnPassword(payload) {
  const response = await apiClient.put('/auth/password', payload);
  return response.data.data;
}
