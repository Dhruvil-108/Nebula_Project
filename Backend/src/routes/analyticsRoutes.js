const express = require('express');
const router = express.Router();
const analyticsController = require('../controllers/analyticsController');
const { requireAuth } = require('../middleware/auth');
const { requireModuleAccess } = require('../middleware/moduleAccess');

// All analytics routes require authentication and analytics module access
router.use(requireAuth);
router.use(requireModuleAccess('analytics', 'view'));

// Module Analytical Queries
router.get('/overview', analyticsController.getOverview);
router.get('/recruitment', analyticsController.getRecruitment);
router.get('/crm', analyticsController.getCrm);
router.get('/expenses', analyticsController.getExpenses);
router.get('/inventory', analyticsController.getInventory);
router.get('/hrms', analyticsController.getHrms);
router.get('/ai', analyticsController.getAiUsage);

// AI-Powered Analytics
router.post('/ai-summary', analyticsController.getAiExecutiveSummary);

// Export Endpoints
router.get('/export/csv', analyticsController.exportCsv);
router.get('/export/pdf', analyticsController.exportPdf);

module.exports = router;
