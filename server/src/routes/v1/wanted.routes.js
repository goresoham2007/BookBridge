import { Router } from 'express';
import * as wantedController from '../../controllers/wanted.controller.js';
import { requireAuth, requireRole } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import {
  createWantedSchema,
  respondWantedSchema,
  updateWantedStatusSchema,
} from '../../validators/wanted.validator.js';

const router = Router();

router.get('/', wantedController.getWantedPosts);
router.post('/', requireAuth, validate({ body: createWantedSchema }), wantedController.createWanted);
router.post(
  '/:id/respond',
  requireAuth,
  requireRole('DONOR'),
  validate({ body: respondWantedSchema }),
  wantedController.respondWanted
);
router.patch(
  '/:id/status',
  requireAuth,
  validate({ body: updateWantedStatusSchema }),
  wantedController.updateWantedStatus
);

export default router;
