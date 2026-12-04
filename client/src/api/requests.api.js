import { apiClient } from './client';

export const requestsApi = {
  createRequest: (payload) => apiClient.post('/requests', payload).then((r) => r.data),
  getMyRequests: () => apiClient.get('/requests/mine').then((r) => r.data),
  getIncomingRequests: () => apiClient.get('/requests/incoming').then((r) => r.data),
  respondRequest: (id, payload) =>
    apiClient.patch(`/requests/${id}/respond`, payload).then((r) => r.data),
  cancelRequest: (id) => apiClient.patch(`/requests/${id}/cancel`).then((r) => r.data),
  confirmHandover: (id) =>
    apiClient.patch(`/requests/${id}/confirm-handover`).then((r) => r.data),
  getDonationHistory: () => apiClient.get('/donations/history').then((r) => r.data),
  submitReview: (donationId, payload) =>
    apiClient.post(`/donations/${donationId}/reviews`, payload).then((r) => r.data),
};
