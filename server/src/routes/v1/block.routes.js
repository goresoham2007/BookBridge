import { Router } from 'express';
import * as safetyController from '../../controllers/safety.controller.js';
import { requireAuth } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { blockUserSchema } from '../../validators/safety.validator.js';

const router = Router();

router.use(requireAuth);
router.get('/', safetyController.getBlocks);
router.post('/:userId', validate({ body: blockUserSchema }), safetyController.addBlock);
router.delete('/:userId', safetyController.removeBlock);

export default router;
