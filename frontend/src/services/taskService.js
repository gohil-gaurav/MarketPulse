import { apiClient } from './api';

export async function listTasks(params = {}, config = {}) {
  const response = await apiClient.get('/tasks', { params, ...config });
  return response.data;
}

export async function getTaskById(id, config = {}) {
  const response = await apiClient.get(`/tasks/${id}`, config);
  return response.data;
}

export async function createTask(payload) {
  const response = await apiClient.post('/tasks', payload);
  return response.data;
}

export async function updateTask(id, payload) {
  const response = await apiClient.put(`/tasks/${id}`, payload);
  return response.data;
}

export async function deleteTask(id) {
  const response = await apiClient.delete(`/tasks/${id}`);
  return response.data;
}
