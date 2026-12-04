import { Router } from 'express';
import * as chatController from '../../controllers/chat.controller.js';
import { requireAuth } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { avatarUpload } from '../../middleware/upload.js';
import { sanitizeBody } from '../../middleware/sanitize.js';
import {
  aiChatSchema,
  sendMessageSchema,
  startConversationSchema,
} from '../../validators/chat.validator.js';

const router = Router();

router.use(requireAuth);

router.post('/ai', validate({ body: aiChatSchema }), chatController.postAiMessage);
router.get('/conversations', chatController.getConversations);
router.post(
  '/conversations',
  validate({ body: startConversationSchema }),
  chatController.createConversation
);
router.post('/support', chatController.getSupportConversation);
router.get('/conversations/:id/messages', chatController.getMessages);
router.post(
  '/conversations/:id/messages',
  avatarUpload.single('image'),
  sanitizeBody,
  validate({ body: sendMessageSchema }),
  chatController.postMessage
);

export default router;
