import { Router } from 'express';
import * as adminController from '../../controllers/admin.controller.js';
import { requireAdmin, requireAuth } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import {
  createCategorySchema,
  createLocationSchema,
  createSubjectSchema,
  moderateBookSchema,
  resolveReportSchema,
  updateUserStatusSchema,
  verifyNgoDecisionSchema,
} from '../../validators/safety.validator.js';

const router = Router();

router.use(requireAuth, requireAdmin);

router.get('/analytics', adminController.getAnalytics);

router.get('/ngo-verifications', adminController.getNgoVerifications);
router.patch(
  '/ngo-verifications/:id',
  validate({ body: verifyNgoDecisionSchema }),
  adminController.decideNgoVerification
);

router.get('/books', adminController.getBooks);
router.patch(
  '/books/:id/moderate',
  validate({ body: moderateBookSchema }),
  adminController.moderateBook
);

router.get('/users', adminController.getUsers);
router.patch(
  '/users/:id/status',
  validate({ body: updateUserStatusSchema }),
  adminController.updateUserStatus
);

router.get('/reports', adminController.getReports);
router.patch(
  '/reports/:id/resolve',
  validate({ body: resolveReportSchema }),
  adminController.resolveReport
);

router.post('/categories', validate({ body: createCategorySchema }), adminController.addCategory);
router.post('/subjects', validate({ body: createSubjectSchema }), adminController.addSubject);
router.post('/locations', validate({ body: createLocationSchema }), adminController.addLocation);

router.get('/audit-logs', adminController.getAuditLogs);

export default router;
