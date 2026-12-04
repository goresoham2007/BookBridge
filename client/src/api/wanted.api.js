import { apiClient } from './client';

export const wantedApi = {
  list: (params) => apiClient.get('/wanted', { params }).then((r) => r.data),
  create: (payload) => apiClient.post('/wanted', payload).then((r) => r.data),
  respond: (id, payload) => apiClient.post(`/wanted/${id}/respond`, payload).then((r) => r.data),
  updateStatus: (id, payload) =>
    apiClient.patch(`/wanted/${id}/status`, payload).then((r) => r.data),
};
