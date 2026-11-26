const express = require('express');
const router = express.Router();

const {
  getOverview,
  getUsers,
  updateUserStatus,
  updateUserRole,
  getAuditLogs,
} = require('../controllers/adminController');
const { requireAuth } = require('../middleware/auth');
const { requireRole } = require('../middleware/rbac');
const { ROLES } = require('../config/roles');

// The Admin Panel is exclusively for super_admin and admin
router.use(requireAuth, requireRole(ROLES.SUPER_ADMIN, ROLES.ADMIN));

// Overview — payload is shaped by the viewer's role inside the controller
router.get('/overview', getOverview);

// Accounts
router.get('/users', getUsers);
router.patch('/users/:id/status', updateUserStatus);
// Role management is a super_admin exclusive power
router.patch('/users/:id/role', requireRole(ROLES.SUPER_ADMIN), updateUserRole);

// Audit trail — super_admin exclusive
router.get('/audit-logs', requireRole(ROLES.SUPER_ADMIN), getAuditLogs);

// ── Global Currency Migration Engine (Super Admin Exclusive) ──
const adminCurrencyController = require('../controllers/adminCurrencyController');
router.get('/currency/live-rate', requireRole(ROLES.SUPER_ADMIN), adminCurrencyController.getLiveRate);
router.get('/currency/supported', requireRole(ROLES.SUPER_ADMIN), adminCurrencyController.getSupportedCurrencies);
router.post('/currency/refresh-cache', requireRole(ROLES.SUPER_ADMIN), adminCurrencyController.refreshCache);
router.post('/currency/simulate', requireRole(ROLES.SUPER_ADMIN), adminCurrencyController.simulateConversion);
router.post('/currency/execute', requireRole(ROLES.SUPER_ADMIN), adminCurrencyController.executeConversion);
router.post('/currency/rollback/:batchId', requireRole(ROLES.SUPER_ADMIN), adminCurrencyController.rollbackConversion);
router.get('/currency/history', requireRole(ROLES.SUPER_ADMIN), adminCurrencyController.getMigrationHistory);

module.exports = router;
