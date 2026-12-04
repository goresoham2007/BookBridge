import { Router } from 'express';
import * as userController from '../../controllers/user.controller.js';
import { requireAuth } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { avatarUpload, documentUpload } from '../../middleware/upload.js';
import { sanitizeBody } from '../../middleware/sanitize.js';
import {
  deleteAccountSchema,
  ngoVerificationSchema,
  updateProfileSchema,
} from '../../validators/user.validator.js';

const router = Router();

router.get('/me', requireAuth, userController.getMeProfile);
router.patch('/me', requireAuth, validate({ body: updateProfileSchema }), userController.updateProfile);
router.post('/me/avatar', requireAuth, avatarUpload.single('avatar'), userController.uploadAvatar);
router.delete('/me', requireAuth, validate({ body: deleteAccountSchema }), userController.deleteAccount);

router.get('/me/ngo-verifications', requireAuth, userController.listMyNgoVerifications);
router.post(
  '/me/ngo-verifications',
  requireAuth,
  documentUpload.single('document'),
  sanitizeBody,
  validate({ body: ngoVerificationSchema }),
  userController.createNgoVerification
);

router.get('/:id/profile', userController.getUserPublicProfile);

export default router;
