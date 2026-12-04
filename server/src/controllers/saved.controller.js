import { asyncHandler } from '../utils/asyncHandler.js';
import { addSavedBook, listSavedBooks, removeSavedBook } from '../services/saved.service.js';

export function makeSavedHandlers(kind) {
  const label = kind === 'favorite' ? 'Favorites' : 'Wishlist';
  return {
    list: asyncHandler(async (req, res) => {
      const books = await listSavedBooks(kind, req.user.id);
      res.status(200).json({ success: true, data: { books } });
    }),
    add: asyncHandler(async (req, res) => {
      await addSavedBook(kind, req.user.id, req.params.bookId);
      res.status(201).json({ success: true, message: `Added to ${label}` });
    }),
    remove: asyncHandler(async (req, res) => {
      await removeSavedBook(kind, req.user.id, req.params.bookId);
      res.status(200).json({ success: true, message: `Removed from ${label}` });
    }),
  };
}
