import { asyncHandler } from '../utils/asyncHandler.js';
import {
  createWantedPost,
  listWantedPosts,
  respondToWantedPost,
  updateWantedPostStatus,
} from '../services/wanted.service.js';

export const getWantedPosts = asyncHandler(async (req, res) => {
  const data = await listWantedPosts(req.query);
  res.status(200).json({ success: true, data });
});

export const createWanted = asyncHandler(async (req, res) => {
  const post = await createWantedPost(req.user.id, req.body);
  res.status(201).json({
    success: true,
    message: 'Wanted book request posted',
    data: { post },
  });
});

export const respondWanted = asyncHandler(async (req, res) => {
  const result = await respondToWantedPost(req.params.id, req.user.id, req.body, req.app.get('io'));
  res.status(200).json({
    success: true,
    message: 'Response sent to student/NGO',
    data: result,
  });
});

export const updateWantedStatus = asyncHandler(async (req, res) => {
  const post = await updateWantedPostStatus(req.params.id, req.user.id, req.body);
  res.status(200).json({
    success: true,
    message: `Wanted post marked as ${post.status}`,
    data: { post },
  });
});
