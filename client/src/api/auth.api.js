import { apiClient } from './client';

export const authApi = {
  getProviders: () => apiClient.get('/auth/providers').then((r) => r.data),
  register: (payload) => apiClient.post('/auth/register', payload).then((r) => r.data),
  login: (payload) => apiClient.post('/auth/login', payload).then((r) => r.data),
  logout: () => apiClient.post('/auth/logout').then((r) => r.data),
  me: () => apiClient.get('/auth/me').then((r) => r.data),
  verifyEmail: (token) => apiClient.post('/auth/verify-email', { token }).then((r) => r.data),
  resendVerification: () => apiClient.post('/auth/resend-verification').then((r) => r.data),
  forgotPassword: (email) => apiClient.post('/auth/forgot-password', { email }).then((r) => r.data),
  resetPassword: (payload) => apiClient.post('/auth/reset-password', payload).then((r) => r.data),
  changePassword: (payload) => apiClient.patch('/auth/change-password', payload).then((r) => r.data),
};

export const userApi = {
  getMe: () => apiClient.get('/users/me').then((r) => r.data),
  updateProfile: (payload) => apiClient.patch('/users/me', payload).then((r) => r.data),
  uploadAvatar: (file) => {
    const form = new FormData();
    form.append('avatar', file);
    return apiClient
      .post('/users/me/avatar', form, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then((r) => r.data);
  },
  submitNgoVerification: (formData) =>
    apiClient
      .post('/users/me/ngo-verifications', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then((r) => r.data),
  listMyNgoVerifications: () => apiClient.get('/users/me/ngo-verifications').then((r) => r.data),
  deleteAccount: (payload) => apiClient.delete('/users/me', { data: payload }).then((r) => r.data),
  getLocations: () => apiClient.get('/taxonomy/locations').then((r) => r.data),
  geocode: (q) => apiClient.get('/taxonomy/geocode', { params: { q } }).then((r) => r.data),
  reverseGeocode: (lat, lng) =>
    apiClient.get('/taxonomy/reverse-geocode', { params: { lat, lng } }).then((r) => r.data),
};
