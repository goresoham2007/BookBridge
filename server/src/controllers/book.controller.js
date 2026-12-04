import { asyncHandler } from '../utils/asyncHandler.js';
import { lookupBookMetadata } from '../services/isbn.service.js';
import {
  changeBookStatus,
  createBookListing,
  deleteBookListing,
  getBookDetail,
  getDonorDashboard,
  getHomeFeed,
  searchBooks,
  updateBookListing,
} from '../services/book.service.js';

export const listBooks = asyncHandler(async (req, res) => {
  const data = await searchBooks(req.query, req.user || null);
  res.status(200).json({
    success: true,
    data,
  });
});

export const getHome = asyncHandler(async (req, res) => {
  const data = await getHomeFeed({
    categorySlug: req.query.category,
    sort: req.query.sort,
    limit: req.query.limit,
  });
  res.status(200).json({
    success: true,
    data,
  });
});

export const lookupIsbnOrTitle = asyncHandler(async (req, res) => {
  const results = await lookupBookMetadata(req.query);
  res.status(200).json({
    success: true,
    data: { results },
  });
});

export const getMyDonations = asyncHandler(async (req, res) => {
  const data = await getDonorDashboard(req.user.id, req.query.status);
  res.status(200).json({
    success: true,
    data,
  });
});

export const createBook = asyncHandler(async (req, res) => {
  const book = await createBookListing(req.user.id, req.body, req.files || []);
  res.status(201).json({
    success: true,
    message:
      book.status === 'PENDING_VERIFICATION'
        ? 'Listing submitted and awaiting admin approval'
        : 'Book donation listed successfully!',
    data: { book },
  });
});

export const getBook = asyncHandler(async (req, res) => {
  const book = await getBookDetail(req.params.idOrSlug, req.user || null);
  res.status(200).json({
    success: true,
    data: { book },
  });
});

export const updateBook = asyncHandler(async (req, res) => {
  const book = await updateBookListing(req.params.id, req.user, req.body, req.files || []);
  res.status(200).json({
    success: true,
    message: 'Listing updated successfully',
    data: { book },
  });
});

export const updateBookStatus = asyncHandler(async (req, res) => {
  const book = await changeBookStatus(req.params.id, req.user, req.body.status);
  res.status(200).json({
    success: true,
    message: `Listing status updated to ${book.status}`,
    data: { book },
  });
});

export const deleteBook = asyncHandler(async (req, res) => {
  await deleteBookListing(req.params.id, req.user);
  res.status(200).json({
    success: true,
    message: 'Listing deleted successfully',
  });
});
