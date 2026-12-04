import { apiClient } from './client';

export const safetyApi = {
  createReport: (payload) => apiClient.post('/reports', payload).then((r) => r.data),
  getBlocks: () => apiClient.get('/blocks').then((r) => r.data),
  blockUser: (userId, reason) =>
    apiClient.post(`/blocks/${userId}`, { reason }).then((r) => r.data),
  unblockUser: (userId) => apiClient.delete(`/blocks/${userId}`).then((r) => r.data),
};

export const adminApi = {
  getAnalytics: () => apiClient.get('/admin/analytics').then((r) => r.data),
  getNgoVerifications: (status) =>
    apiClient.get('/admin/ngo-verifications', { params: status ? { status } : {} }).then((r) => r.data),
  decideNgoVerification: (id, payload) =>
    apiClient.patch(`/admin/ngo-verifications/${id}`, payload).then((r) => r.data),
  getBooks: (status) =>
    apiClient.get('/admin/books', { params: status ? { status } : {} }).then((r) => r.data),
  moderateBook: (id, payload) =>
    apiClient.patch(`/admin/books/${id}/moderate`, payload).then((r) => r.data),
  getUsers: (params) => apiClient.get('/admin/users', { params }).then((r) => r.data),
  updateUserStatus: (id, payload) =>
    apiClient.patch(`/admin/users/${id}/status`, payload).then((r) => r.data),
  getReports: (status) =>
    apiClient.get('/admin/reports', { params: status ? { status } : {} }).then((r) => r.data),
  resolveReport: (id, payload) =>
    apiClient.patch(`/admin/reports/${id}/resolve`, payload).then((r) => r.data),
  createCategory: (payload) => apiClient.post('/admin/categories', payload).then((r) => r.data),
  createSubject: (payload) => apiClient.post('/admin/subjects', payload).then((r) => r.data),
  createLocation: (payload) => apiClient.post('/admin/locations', payload).then((r) => r.data),
  getAuditLogs: () => apiClient.get('/admin/audit-logs').then((r) => r.data),
};
