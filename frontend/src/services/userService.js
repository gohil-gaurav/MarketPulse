import apiClient from '@/services/api';

export async function listUsers(params = {}) {
  const response = await apiClient.get('/users', { params });
  return {
    users: response.data.data.users,
    meta: response.data.meta,
  };
}

export async function getUserById(id) {
  const response = await apiClient.get(`/users/${id}`);
  return response.data.data.user;
}

export async function createUser(payload) {
  const response = await apiClient.post('/users', payload);
  return response.data.data.user;
}

export async function updateUser(id, payload) {
  const response = await apiClient.put(`/users/${id}`, payload);
  return response.data.data.user;
}

export async function deleteUser(id) {
  const response = await apiClient.delete(`/users/${id}`);
  return response.data.data;
}

export async function listTeamReps(params = {}) {
  const response = await apiClient.get('/users/team-reps', { params });
  return response.data.data.reps;
}

export async function getSystemSettings() {
  const response = await apiClient.get('/users/settings');
  return response.data.data;
}

export async function updateSystemSettings(payload) {
  const response = await apiClient.put('/users/settings', payload);
  return response.data.data;
}
