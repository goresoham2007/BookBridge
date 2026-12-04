import { AppError } from './AppError.js';

export const ALLOWED_BOOK_TRANSITIONS = {
  PENDING_VERIFICATION: ['AVAILABLE', 'REJECTED', 'CANCELLED'],
  AVAILABLE: ['REQUESTED', 'PAUSED', 'CANCELLED', 'EXPIRED'],
  PAUSED: ['AVAILABLE', 'CANCELLED'],
  REQUESTED: ['APPROVED', 'AVAILABLE', 'CANCELLED', 'EXPIRED'],
  APPROVED: ['HANDED_OVER', 'AVAILABLE', 'CANCELLED'],
  HANDED_OVER: ['COMPLETED'],
  COMPLETED: [],
  REJECTED: ['PENDING_VERIFICATION', 'CANCELLED'],
  CANCELLED: [],
  EXPIRED: ['AVAILABLE', 'CANCELLED'],
};

export function assertBookTransition(fromStatus, toStatus) {
  if (fromStatus === toStatus) return;
  const allowed = ALLOWED_BOOK_TRANSITIONS[fromStatus] || [];
  if (!allowed.includes(toStatus)) {
    throw new AppError(
      `Invalid listing status transition from ${fromStatus} to ${toStatus}`,
      400,
      'INVALID_STATUS_TRANSITION'
    );
  }
}
