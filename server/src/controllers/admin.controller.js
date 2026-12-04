import { asyncHandler } from '../utils/asyncHandler.js';
import * as adminService from '../services/admin.service.js';

export const getAnalytics = asyncHandler(async (_req, res) => {
  const data = await adminService.getAdminAnalytics();
  res.status(200).json({ success: true, data });
});

export const getNgoVerifications = asyncHandler(async (req, res) => {
  const verifications = await adminService.listNgoVerifications(req.query.status);
  res.status(200).json({ success: true, data: { verifications } });
});

export const decideNgoVerification = asyncHandler(async (req, res) => {
  const verification = await adminService.reviewNgoVerification(
    req.params.id,
    req.user.id,
    req.body,
    req.app.get('io'),
    req
  );
  res.status(200).json({
    success: true,
    message: `NGO verification ${req.body.status.toLowerCase()}`,
    data: { verification },
  });
});

export const getBooks = asyncHandler(async (req, res) => {
  const books = await adminService.listAdminBooks(req.query.status);
  res.status(200).json({ success: true, data: { books } });
});

export const moderateBook = asyncHandler(async (req, res) => {
  const book = await adminService.moderateBook(
    req.params.id,
    req.user.id,
    req.body,
    req.app.get('io'),
    req
  );
  res.status(200).json({
    success: true,
    message: `Book listing set to ${book.status}`,
    data: { book },
  });
});

export const getUsers = asyncHandler(async (req, res) => {
  const users = await adminService.listAdminUsers(req.query);
  res.status(200).json({ success: true, data: { users } });
});

export const updateUserStatus = asyncHandler(async (req, res) => {
  const user = await adminService.updateAdminUserStatus(
    req.params.id,
    req.user.id,
    req.body,
    req.app.get('io'),
    req
  );
  res.status(200).json({
    success: true,
    message: `User status updated to ${user.status}`,
    data: { user },
  });
});

export const getReports = asyncHandler(async (req, res) => {
  const reports = await adminService.listAdminReports(req.query.status);
  res.status(200).json({ success: true, data: { reports } });
});

export const resolveReport = asyncHandler(async (req, res) => {
  const report = await adminService.resolveAdminReport(
    req.params.id,
    req.user.id,
    req.body,
    req.app.get('io'),
    req
  );
  res.status(200).json({
    success: true,
    message: `Report marked as ${report.status}`,
    data: { report },
  });
});

export const addCategory = asyncHandler(async (req, res) => {
  const category = await adminService.createCategory(req.user.id, req.body, req);
  res.status(201).json({ success: true, data: { category } });
});

export const addSubject = asyncHandler(async (req, res) => {
  const subject = await adminService.createSubject(req.user.id, req.body, req);
  res.status(201).json({ success: true, data: { subject } });
});

export const addLocation = asyncHandler(async (req, res) => {
  const location = await adminService.createLocation(req.user.id, req.body, req);
  res.status(201).json({ success: true, data: { location } });
});

export const getAuditLogs = asyncHandler(async (req, res) => {
  const logs = await adminService.listAuditLogs(req.query.limit);
  res.status(200).json({ success: true, data: { logs } });
});
