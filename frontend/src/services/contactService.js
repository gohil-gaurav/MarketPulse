import apiClient from '@/services/api';

export async function listContacts(params = {}, config = {}) {
  const response = await apiClient.get('/contacts', { params, ...config });
  return {
    contacts: response.data.data.contacts,
    meta: response.data.meta,
  };
}

export async function getContactById(id, config = {}) {
  const response = await apiClient.get(`/contacts/${id}`, config);
  return response.data.data.contact;
}

export async function createContact(payload) {
  const response = await apiClient.post('/contacts', payload);
  return response.data.data.contact;
}

export async function updateContact(id, payload) {
  const response = await apiClient.put(`/contacts/${id}`, payload);
  return response.data.data.contact;
}

export async function deleteContact(id) {
  const response = await apiClient.delete(`/contacts/${id}`);
  return response.data.data;
}
