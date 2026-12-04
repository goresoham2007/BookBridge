import { Router } from 'express';
import * as requestController from '../../controllers/request.controller.js';
import { requireAuth } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { createReviewSchema } from '../../validators/request.validator.js';

const router = Router();

router.use(requireAuth);
router.get('/history', requestController.listHistory);
router.post('/:id/reviews', validate({ body: createReviewSchema }), requestController.createReview);

export default router;
