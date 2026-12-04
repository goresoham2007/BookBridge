import { Router } from 'express';
import * as bookController from '../../controllers/book.controller.js';
import { optionalAuth, requireAuth, requireRole } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { bookImagesUpload } from '../../middleware/upload.js';
import { sanitizeBody } from '../../middleware/sanitize.js';
import {
  createBookSchema,
  lookupBookQuerySchema,
  searchBooksQuerySchema,
  updateBookSchema,
  updateBookStatusSchema,
} from '../../validators/book.validator.js';

const router = Router();

router.get('/', optionalAuth, validate({ query: searchBooksQuerySchema }), bookController.listBooks);
router.get('/home', bookController.getHome);
router.get('/lookup', validate({ query: lookupBookQuerySchema }), bookController.lookupIsbnOrTitle);
router.get('/mine', requireAuth, requireRole('DONOR'), bookController.getMyDonations);

router.post(
  '/',
  requireAuth,
  requireRole('DONOR'),
  bookImagesUpload.array('photos', 5),
  sanitizeBody,
  validate({ body: createBookSchema }),
  bookController.createBook
);

router.get('/:idOrSlug', optionalAuth, bookController.getBook);

router.patch(
  '/:id',
  requireAuth,
  requireRole('DONOR'),
  bookImagesUpload.array('photos', 5),
  sanitizeBody,
  validate({ body: updateBookSchema }),
  bookController.updateBook
);

router.patch(
  '/:id/status',
  requireAuth,
  requireRole('DONOR'),
  validate({ body: updateBookStatusSchema }),
  bookController.updateBookStatus
);

router.delete('/:id', requireAuth, requireRole('DONOR'), bookController.deleteBook);

export default router;
