import apiClient from '@/services/api';

export async function listCompanies(params = {}, config = {}) {
  const response = await apiClient.get('/companies', { params, ...config });
  return {
    companies: response.data.data.companies,
    meta: response.data.meta,
  };
}

export async function getCompanyById(id, config = {}) {
  const response = await apiClient.get(`/companies/${id}`, config);
  return response.data.data;
}

export async function getCompanyIntent(id, config = {}) {
  const response = await apiClient.get(`/companies/${id}/intent`, config);
  return response.data.data;
}

export async function createCompany(payload) {
  const response = await apiClient.post('/companies', payload);
  return response.data.data.company;
}

export async function updateCompany(id, payload) {
  const response = await apiClient.put(`/companies/${id}`, payload);
  return response.data.data.company;
}

export async function assignCompany(id, assignedTo) {
  const response = await apiClient.patch(`/companies/${id}/assign`, { assignedTo });
  return response.data.data.company;
}

export async function archiveCompany(id) {
  const response = await apiClient.delete(`/companies/${id}`);
  return response.data.data;
}
