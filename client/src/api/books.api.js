import { apiClient } from './client';

export const booksApi = {
  getHomeFeed: ({ category, sort, limit } = {}) =>
    apiClient.get('/books/home', { params: { category, sort, limit } }).then((r) => r.data),
  searchBooks: (params) => apiClient.get('/books', { params }).then((r) => r.data),
  getCategories: () => apiClient.get('/taxonomy/categories').then((r) => r.data),
  lookupMetadata: ({ isbn, title }) =>
    apiClient.get('/books/lookup', { params: { isbn, title } }).then((r) => r.data),
  getMyDonations: (status) =>
    apiClient.get('/books/mine', { params: status ? { status } : {} }).then((r) => r.data),
  getBookDetail: (idOrSlug) => apiClient.get(`/books/${idOrSlug}`).then((r) => r.data),
  createBook: (formData) =>
    apiClient
      .post('/books', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then((r) => r.data),
  updateBook: (id, formData) =>
    apiClient
      .patch(`/books/${id}`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then((r) => r.data),
  updateBookStatus: (id, status) =>
    apiClient.patch(`/books/${id}/status`, { status }).then((r) => r.data),
  deleteBook: (id) => apiClient.delete(`/books/${id}`).then((r) => r.data),
  getWishlist: () => apiClient.get('/wishlist').then((r) => r.data),
  addToWishlist: (bookId) => apiClient.post(`/wishlist/${bookId}`).then((r) => r.data),
  removeFromWishlist: (bookId) => apiClient.delete(`/wishlist/${bookId}`).then((r) => r.data),
  getFavorites: () => apiClient.get('/favorites').then((r) => r.data),
  addToFavorites: (bookId) => apiClient.post(`/favorites/${bookId}`).then((r) => r.data),
  removeFromFavorites: (bookId) => apiClient.delete(`/favorites/${bookId}`).then((r) => r.data),
};
