import { asyncHandler } from '../utils/asyncHandler.js';
import {
  blockUser,
  createReport,
  listBlockedUsers,
  unblockUser,
} from '../services/safety.service.js';

export const submitReport = asyncHandler(async (req, res) => {
  const report = await createReport(req.user.id, req.body);
  res.status(201).json({
    success: true,
    message: 'Report submitted for moderator review',
    data: { report },
  });
});

export const getBlocks = asyncHandler(async (req, res) => {
  const blocks = await listBlockedUsers(req.user.id);
  res.status(200).json({ success: true, data: { blocks } });
});

export const addBlock = asyncHandler(async (req, res) => {
  const block = await blockUser(req.user.id, req.params.userId, req.body?.reason);
  res.status(201).json({
    success: true,
    message: 'User blocked',
    data: { block },
  });
});

export const removeBlock = asyncHandler(async (req, res) => {
  await unblockUser(req.user.id, req.params.userId);
  res.status(200).json({ success: true, message: 'User unblocked' });
});
