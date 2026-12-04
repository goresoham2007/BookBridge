import { asyncHandler } from '../utils/asyncHandler.js';
import { clearAuthCookies } from '../services/auth.service.js';
import {
  deleteMyAccount,
  getMyNgoVerifications,
  getMyProfile,
  getPublicProfile,
  submitNgoVerification,
  updateMyProfile,
  uploadProfileAvatar,
} from '../services/user.service.js';

export const getMeProfile = asyncHandler(async (req, res) => {
  const user = await getMyProfile(req.user.id);
  res.status(200).json({ success: true, data: { user } });
});

export const getUserPublicProfile = asyncHandler(async (req, res) => {
  const profile = await getPublicProfile(req.params.id);
  res.status(200).json({ success: true, data: { profile } });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const user = await updateMyProfile(req.user.id, req.body);
  res.status(200).json({
    success: true,
    message: 'Profile updated successfully',
    data: { user },
  });
});

export const uploadAvatar = asyncHandler(async (req, res) => {
  const profile = await uploadProfileAvatar(req.user.id, req.file);
  res.status(200).json({
    success: true,
    message: 'Profile photo updated',
    data: { profile },
  });
});

export const createNgoVerification = asyncHandler(async (req, res) => {
  const verification = await submitNgoVerification(req.user.id, req.body, req.file);
  res.status(201).json({
    success: true,
    message: 'Verification document submitted for admin review',
    data: { verification },
  });
});

export const listMyNgoVerifications = asyncHandler(async (req, res) => {
  const verifications = await getMyNgoVerifications(req.user.id);
  res.status(200).json({
    success: true,
    data: { verifications },
  });
});

export const deleteAccount = asyncHandler(async (req, res) => {
  await deleteMyAccount(req.user.id, req.body);
  clearAuthCookies(res);
  res.status(200).json({
    success: true,
    message: 'Your account has been deleted',
  });
});
