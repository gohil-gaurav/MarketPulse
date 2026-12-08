import apiClient from '@/services/api';

export async function listActivities(params = {}, config = {}) {
  const response = await apiClient.get('/activities', { params, ...config });
  return {
    activities: response.data.data.activities,
    meta: response.data.meta,
  };
}

export async function convertEnquiryToLead(activityId, payload) {
  const response = await apiClient.post(`/leads/from-enquiry/${activityId}`, payload);
  return response.data.data.lead;
}
