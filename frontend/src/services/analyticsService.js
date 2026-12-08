import apiClient from '@/services/api';

export async function getDashboardAnalytics(params = {}, config = {}) {
  const response = await apiClient.get('/analytics/dashboard', { params, ...config });
  return {
    data: response.data.data,
    meta: response.data.meta,
  };
}
