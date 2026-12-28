import { Router } from 'express';
import { authenticateToken, authorizeRoles } from '../../middleware/auth.js';
import { asyncHandler } from '../../middleware/errorHandler.js';
import { sendSuccess } from '../../utils/apiResponse.js';
import * as service from '../../services/farmerServicesService.js';

const router = Router();

// Public verified Government Scheme directory
router.get(
  '/schemes',
  asyncHandler(async (req, res) => {
    const schemes = await service.listGovernmentSchemes({
      category: req.query.category || undefined,
      level: req.query.level || undefined,
    });
    return sendSuccess(res, { data: { schemes, disclaimer: 'Always verify current eligibility and deadlines on the linked official portal.' } });
  })
);

// Expenses ledger (farmer / admin)
router.get(
  '/expenses',
  authenticateToken,
  authorizeRoles('farmer', 'admin'),
  asyncHandler(async (req, res) => {
    const expenses = await service.listExpenses(req.user.id, {
      from: req.query.from,
      to: req.query.to,
    });
    return sendSuccess(res, { data: { expenses } });
  })
);

router.post(
  '/expenses',
  authenticateToken,
  authorizeRoles('farmer'),
  asyncHandler(async (req, res) => {
    const expense = await service.createExpense(req.user.id, req.body);
    return sendSuccess(res, { status: 201, data: { expense } });
  })
);

router.delete(
  '/expenses/:id',
  authenticateToken,
  authorizeRoles('farmer'),
  asyncHandler(async (req, res) => {
    const result = await service.deleteExpense(req.user.id, Number(req.params.id));
    return sendSuccess(res, { data: result });
  })
);

// Harvests
router.get(
  '/harvests',
  authenticateToken,
  authorizeRoles('farmer', 'admin'),
  asyncHandler(async (req, res) => {
    const harvests = await service.listHarvests(req.user.id);
    return sendSuccess(res, { data: { harvests } });
  })
);

router.post(
  '/harvests',
  authenticateToken,
  authorizeRoles('farmer'),
  asyncHandler(async (req, res) => {
    const harvest = await service.createHarvest(req.user.id, req.body);
    return sendSuccess(res, { status: 201, data: { harvest } });
  })
);

router.delete(
  '/harvests/:id',
  authenticateToken,
  authorizeRoles('farmer'),
  asyncHandler(async (req, res) => {
    const result = await service.deleteHarvest(req.user.id, Number(req.params.id));
    return sendSuccess(res, { data: result });
  })
);

// Income entries
router.get(
  '/incomes',
  authenticateToken,
  authorizeRoles('farmer', 'admin'),
  asyncHandler(async (req, res) => {
    const incomes = await service.listIncomes(req.user.id, {
      from: req.query.from,
      to: req.query.to,
    });
    return sendSuccess(res, { data: { incomes } });
  })
);

router.post(
  '/incomes',
  authenticateToken,
  authorizeRoles('farmer'),
  asyncHandler(async (req, res) => {
    const income = await service.createIncome(req.user.id, req.body);
    return sendSuccess(res, { status: 201, data: { income } });
  })
);

router.delete(
  '/incomes/:id',
  authenticateToken,
  authorizeRoles('farmer'),
  asyncHandler(async (req, res) => {
    const result = await service.deleteIncome(req.user.id, Number(req.params.id));
    return sendSuccess(res, { data: result });
  })
);

// Profit & Loss Report
router.get(
  '/reports/profit-loss',
  authenticateToken,
  authorizeRoles('farmer', 'admin'),
  asyncHandler(async (req, res) => {
    const report = await service.getProfitLossReport(req.user.id, {
      from: req.query.from,
      to: req.query.to,
    });
    return sendSuccess(res, { data: report });
  })
);

// Conflict-safe Offline Sync
router.post(
  '/sync',
  authenticateToken,
  authorizeRoles('farmer'),
  asyncHandler(async (req, res) => {
    const result = await service.syncOfflineChanges(req.user.id, req.body || {});
    return sendSuccess(res, { data: result });
  })
);

// Notification preferences (including FCM token)
router.get(
  '/notification-preferences',
  authenticateToken,
  asyncHandler(async (req, res) => {
    const preferences = await service.getNotificationPreferences(req.user.id);
    return sendSuccess(res, { data: { preferences } });
  })
);

router.put(
  '/notification-preferences',
  authenticateToken,
  asyncHandler(async (req, res) => {
    const preferences = await service.updateNotificationPreferences(req.user.id, req.body || {});
    return sendSuccess(res, { data: { preferences } });
  })
);

// Agricultural expert consultations
router.get(
  '/consultations',
  authenticateToken,
  authorizeRoles('farmer', 'admin'),
  asyncHandler(async (req, res) => {
    const consultations = await service.listConsultations(req.user);
    return sendSuccess(res, { data: { consultations } });
  })
);

router.post(
  '/consultations',
  authenticateToken,
  authorizeRoles('farmer'),
  asyncHandler(async (req, res) => {
    const consultation = await service.createConsultation(req.user.id, req.body || {});
    return sendSuccess(res, { status: 201, data: { consultation } });
  })
);

router.patch(
  '/consultations/:id/respond',
  authenticateToken,
  authorizeRoles('admin'),
  asyncHandler(async (req, res) => {
    const consultation = await service.respondConsultation(
      req.user.id,
      Number(req.params.id),
      req.body?.expertResponse
    );
    return sendSuccess(res, { data: { consultation } });
  })
);

// Admin Analytics
router.get(
  '/admin/analytics',
  authenticateToken,
  authorizeRoles('admin'),
  asyncHandler(async (_req, res) => {
    const analytics = await service.getAdminAnalytics();
    return sendSuccess(res, { data: analytics });
  })
);

export default router;
