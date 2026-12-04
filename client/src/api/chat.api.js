import { apiClient } from './client';

export const chatApi = {
  askAi: (payload) => apiClient.post('/chat/ai', payload).then((r) => r.data),
  getConversations: () => apiClient.get('/chat/conversations').then((r) => r.data),
  createConversation: (payload) =>
    apiClient.post('/chat/conversations', payload).then((r) => r.data),
  getSupportConversation: () => apiClient.post('/chat/support').then((r) => r.data),
  getMessages: (conversationId) =>
    apiClient.get(`/chat/conversations/${conversationId}/messages`).then((r) => r.data),
  sendMessage: (conversationId, { content, suggestedBookId, imageFile }) => {
    if (imageFile) {
      const form = new FormData();
      if (content) form.append('content', content);
      form.append('image', imageFile);
      return apiClient
        .post(`/chat/conversations/${conversationId}/messages`, form, {
          headers: { 'Content-Type': 'multipart/form-data' },
        })
        .then((r) => r.data);
    }
    return apiClient
      .post(`/chat/conversations/${conversationId}/messages`, {
        content,
        suggestedBookId,
      })
      .then((r) => r.data);
  },
};

export const notificationsApi = {
  list: (params) => apiClient.get('/notifications', { params }).then((r) => r.data),
  markRead: (id) => apiClient.patch(`/notifications/${id}/read`).then((r) => r.data),
  markAllRead: () => apiClient.patch('/notifications/read-all').then((r) => r.data),
};
