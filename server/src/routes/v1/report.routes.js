import { Router } from 'express';
import * as safetyController from '../../controllers/safety.controller.js';
import { requireAuth } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { createReportSchema } from '../../validators/safety.validator.js';

const router = Router();

router.use(requireAuth);
router.post('/', validate({ body: createReportSchema }), safetyController.submitReport);

export default router;
