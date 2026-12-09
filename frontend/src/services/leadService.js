import apiClient from '@/services/api';

export async function listLeads(params = {}, config = {}) {
  const response = await apiClient.get('/leads', { params, ...config });
  return {
    leads: response.data.data.leads,
    meta: response.data.meta,
  };
}

export async function listLeadsKanban(params = {}, config = {}) {
  const response = await apiClient.get('/leads/kanban', { params, ...config });
  return {
    stages: response.data.data.stages,
    meta: response.data.meta,
  };
}

export async function getLeadById(id, config = {}) {
  const response = await apiClient.get(`/leads/${id}`, config);
  return response.data.data.lead;
}

export async function createLead(payload) {
  const response = await apiClient.post('/leads', payload);
  return response.data.data.lead;
}

export async function updateLead(id, payload) {
  const response = await apiClient.put(`/leads/${id}`, payload);
  return response.data.data.lead;
}

export async function assignLead(id, assignedTo) {
  const response = await apiClient.patch(`/leads/${id}/assign`, { assignedTo });
  return response.data.data.lead;
}

export async function addLeadNote(id, text) {
  const response = await apiClient.post(`/leads/${id}/notes`, { text });
  return response.data.data.lead;
}

export async function deleteLead(id) {
  const response = await apiClient.delete(`/leads/${id}`);
  return response.data.data;
}
