import { Router } from 'express';
import * as requestController from '../../controllers/request.controller.js';
import { requireAuth, requireRole } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { verifyCaptcha } from '../../middleware/captcha.js';
import { requestCreateLimiter } from '../../middleware/rateLimiters.js';
import { createRequestSchema, respondRequestSchema } from '../../validators/request.validator.js';

const router = Router();

router.use(requireAuth);

router.post(
  '/',
  requireRole('RECEIVER'),
  requestCreateLimiter,
  verifyCaptcha,
  validate({ body: createRequestSchema }),
  requestController.createRequest
);

router.get('/mine', requestController.getMyRequests);
router.get('/incoming', requestController.getIncomingRequests);

router.patch(
  '/:id/respond',
  requireRole('DONOR'),
  validate({ body: respondRequestSchema }),
  requestController.respondRequest
);

router.patch('/:id/cancel', requestController.cancelRequest);
router.patch('/:id/confirm-handover', requestController.confirmHandover);

export default router;
