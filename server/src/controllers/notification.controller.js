import { asyncHandler } from '../utils/asyncHandler.js';
import {
  listUserNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '../services/notification.service.js';

export const getNotifications = asyncHandler(async (req, res) => {
  const data = await listUserNotifications(req.user.id, {
    page: req.query.page,
    limit: req.query.limit,
    unreadOnly: req.query.unreadOnly === 'true',
  });
  res.status(200).json({ success: true, data });
});

export const markRead = asyncHandler(async (req, res) => {
  await markNotificationRead(req.params.id, req.user.id);
  res.status(200).json({ success: true, message: 'Notification marked as read' });
});

export const markAllRead = asyncHandler(async (req, res) => {
  const count = await markAllNotificationsRead(req.user.id);
  res.status(200).json({
    success: true,
    message: 'All notifications marked as read',
    data: { updatedCount: count },
  });
});
