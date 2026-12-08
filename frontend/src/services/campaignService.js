import apiClient from '@/services/api';

export async function listCampaigns(params = {}, config = {}) {
  const response = await apiClient.get('/campaigns', { params, ...config });
  return {
    campaigns: response.data.data.campaigns,
    meta: response.data.meta,
  };
}

export async function findTargetCompanies(params = {}, config = {}) {
  const response = await apiClient.get('/campaigns/target-companies', { params, ...config });
  return {
    companies: response.data.data.companies,
    meta: response.data.meta || { page: 1, limit: 50, total: response.data.data.companies.length, totalPages: 1 },
  };
}

export async function createCampaign(payload) {
  const response = await apiClient.post('/campaigns', payload);
  return response.data.data.campaign;
}

export async function getCampaignById(id, config = {}) {
  const response = await apiClient.get(`/campaigns/${id}`, config);
  return response.data.data;
}

export async function updateCampaign(id, payload) {
  const response = await apiClient.put(`/campaigns/${id}`, payload);
  return response.data.data.campaign;
}

export async function deleteCampaign(id) {
  const response = await apiClient.delete(`/campaigns/${id}`);
  return response.data.data;
}

export async function addCampaignAccounts(id, companyIds) {
  const response = await apiClient.post(`/campaigns/${id}/accounts`, { companyIds });
  return response.data.data;
}

export async function removeCampaignAccount(id, companyId) {
  const response = await apiClient.delete(`/campaigns/${id}/accounts/${companyId}`);
  return response.data.data;
}
