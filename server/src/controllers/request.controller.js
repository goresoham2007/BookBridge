import { asyncHandler } from '../utils/asyncHandler.js';
import {
  cancelBookRequest,
  confirmBookHandover,
  createBookRequest,
  createDonationReview,
  getDonationHistory,
  listIncomingRequests,
  listSentRequests,
  respondToBookRequest,
} from '../services/request.service.js';

export const createRequest = asyncHandler(async (req, res) => {
  const requestRecord = await createBookRequest(req.user.id, req.body, req.app.get('io'));
  res.status(201).json({
    success: true,
    message: 'Request sent to the donor',
    data: { request: requestRecord },
  });
});

export const getMyRequests = asyncHandler(async (req, res) => {
  const requests = await listSentRequests(req.user.id);
  res.status(200).json({ success: true, data: { requests } });
});

export const getIncomingRequests = asyncHandler(async (req, res) => {
  const requests = await listIncomingRequests(req.user.id);
  res.status(200).json({ success: true, data: { requests } });
});

export const respondRequest = asyncHandler(async (req, res) => {
  const requestRecord = await respondToBookRequest(
    req.params.id,
    req.user.id,
    req.body,
    req.app.get('io')
  );
  res.status(200).json({
    success: true,
    message: req.body.action === 'APPROVE' ? 'Request approved' : 'Request declined',
    data: { request: requestRecord },
  });
});

export const cancelRequest = asyncHandler(async (req, res) => {
  const requestRecord = await cancelBookRequest(req.params.id, req.user.id, req.app.get('io'));
  res.status(200).json({
    success: true,
    message: 'Request cancelled',
    data: { request: requestRecord },
  });
});

export const confirmHandover = asyncHandler(async (req, res) => {
  const requestRecord = await confirmBookHandover(req.params.id, req.user.id, req.app.get('io'));
  res.status(200).json({
    success: true,
    message:
      requestRecord.status === 'COMPLETED'
        ? 'Donation completed! Thank you for sharing.'
        : 'Handover confirmed on your side',
    data: { request: requestRecord },
  });
});

export const listHistory = asyncHandler(async (req, res) => {
  const donations = await getDonationHistory(req.user.id);
  res.status(200).json({ success: true, data: { donations } });
});

export const createReview = asyncHandler(async (req, res) => {
  const review = await createDonationReview(req.params.id, req.user.id, req.body);
  res.status(201).json({
    success: true,
    message: 'Review submitted',
    data: { review },
  });
});
