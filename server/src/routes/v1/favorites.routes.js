import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.js';
import { makeSavedHandlers } from '../../controllers/saved.controller.js';

const router = Router();
const handlers = makeSavedHandlers('favorite');

router.use(requireAuth);
router.get('/', handlers.list);
router.post('/:bookId', handlers.add);
router.delete('/:bookId', handlers.remove);

export default router;
