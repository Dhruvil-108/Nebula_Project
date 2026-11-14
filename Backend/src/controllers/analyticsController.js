const analyticsService = require('../services/analyticsService');
const analyticsExportService = require('../services/analyticsExportService');
const aiPythonClient = require('../services/aiPythonClient');
const Organization = require('../models/Organization');
const { ROLES } = require('../config/roles');

/**
 * Normalize and validate scope according to user RBAC
 */
const resolveScope = (req) => {
  let { scope = 'tenant', companyId = null, userId = null, startDate, endDate } = req.query;
  const userRole = req.user.role;

  // Non-admins cannot view entire tenant scope
  const isTenantAdmin = [ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.AUDITOR].includes(userRole);

  if (!isTenantAdmin && scope === 'tenant') {
    // Managers can view company scope; employees are locked to user scope
    if (userRole === ROLES.MANAGER) {
      scope = 'company';
    } else {
      scope = 'user';
      userId = String(req.user._id);
    }
  }

  // Employees are strictly restricted to their own userId
  if ([ROLES.EMPLOYEE, ROLES.INTERN].includes(userRole)) {
    scope = 'user';
    userId = String(req.user._id);
  }

  return { scope, companyId, userId, startDate, endDate };
};

// 1. GET /api/v1/analytics/overview
exports.getOverview = async (req, res) => {
  try {
    const params = resolveScope(req);
    const data = await analyticsService.getExecutiveOverview(req.organizationId, params);
    return res.json({ success: true, scope: params.scope, data });
  } catch (err) {
    console.error('[analyticsController.getOverview] Error:', err);
    return res.status(500).json({ success: false, error: err.message || 'Failed to retrieve executive overview.' });
  }
};

// 2. GET /api/v1/analytics/recruitment
exports.getRecruitment = async (req, res) => {
  try {
    const params = resolveScope(req);
    const data = await analyticsService.getRecruitmentAnalytics(req.organizationId, params);
    return res.json({ success: true, scope: params.scope, data });
  } catch (err) {
    console.error('[analyticsController.getRecruitment] Error:', err);
    return res.status(500).json({ success: false, error: err.message || 'Failed to retrieve recruitment analytics.' });
  }
};

// 3. GET /api/v1/analytics/crm
exports.getCrm = async (req, res) => {
  try {
    const params = resolveScope(req);
    const data = await analyticsService.getCrmAnalytics(req.organizationId, params);
    return res.json({ success: true, scope: params.scope, data });
  } catch (err) {
    console.error('[analyticsController.getCrm] Error:', err);
    return res.status(500).json({ success: false, error: err.message || 'Failed to retrieve CRM analytics.' });
  }
};

// 4. GET /api/v1/analytics/expenses
exports.getExpenses = async (req, res) => {
  try {
    const params = resolveScope(req);
    const data = await analyticsService.getExpensesAnalytics(req.organizationId, params);
    return res.json({ success: true, scope: params.scope, data });
  } catch (err) {
    console.error('[analyticsController.getExpenses] Error:', err);
    return res.status(500).json({ success: false, error: err.message || 'Failed to retrieve expenses analytics.' });
  }
};

// 5. GET /api/v1/analytics/inventory
exports.getInventory = async (req, res) => {
  try {
    const params = resolveScope(req);
    const data = await analyticsService.getInventoryAnalytics(req.organizationId, params);
    return res.json({ success: true, scope: params.scope, data });
  } catch (err) {
    console.error('[analyticsController.getInventory] Error:', err);
    return res.status(500).json({ success: false, error: err.message || 'Failed to retrieve inventory analytics.' });
  }
};

// 6. GET /api/v1/analytics/hrms
exports.getHrms = async (req, res) => {
  try {
    const params = resolveScope(req);
    const data = await analyticsService.getHrmsAnalytics(req.organizationId, params);
    return res.json({ success: true, scope: params.scope, data });
  } catch (err) {
    console.error('[analyticsController.getHrms] Error:', err);
    return res.status(500).json({ success: false, error: err.message || 'Failed to retrieve HRMS analytics.' });
  }
};

// 7. GET /api/v1/analytics/ai
exports.getAiUsage = async (req, res) => {
  try {
    const params = resolveScope(req);
    const data = await analyticsService.getAiUsageAnalytics(req.organizationId, params);
    return res.json({ success: true, scope: params.scope, data });
  } catch (err) {
    console.error('[analyticsController.getAiUsage] Error:', err);
    return res.status(500).json({ success: false, error: err.message || 'Failed to retrieve AI usage analytics.' });
  }
};

// 8. POST /api/v1/analytics/ai-summary
exports.getAiExecutiveSummary = async (req, res) => {
  try {
    const params = resolveScope(req);
    const overviewData = await analyticsService.getExecutiveOverview(req.organizationId, params);

    // Call Python microservice
    let aiResponse;
    try {
      aiResponse = await aiPythonClient.call('/v1/analytics/executive-summary', {
        tenant: {
          organizationId: req.organizationId,
          userId: req.user._id,
          roles: [req.user.role],
        },
        payload: {
          metrics: overviewData.kpis,
          scope: params.scope,
        },
      });
    } catch (aiErr) {
      console.warn('[analyticsController.getAiExecutiveSummary] AI call failed, using deterministic fallback:', aiErr.message);
      aiResponse = {
        data: {
          title: 'Executive Performance Digest (Deterministic Baseline)',
          summary: `Current monthly run rate is $${(overviewData.kpis.monthlyRunRate || 0).toLocaleString()} against total operating spend of $${(overviewData.kpis.totalOperatingSpend || 0).toLocaleString()}. Enterprise health index stands at ${overviewData.kpis.enterpriseHealthScore}/100.`,
          keyWins: [
            `Active workforce of ${overviewData.kpis.activeHeadcount} employees maintained.`,
            `Open sales pipeline holding $${(overviewData.kpis.openPipelineValue || 0).toLocaleString()} in potential deal value.`,
          ],
          risks: [
            overviewData.kpis.totalOperatingSpend > overviewData.kpis.monthlyRunRate
              ? 'Operating burn currently exceeds invoiced monthly collections.'
              : 'Monitor pipeline conversion velocity to maintain healthy cash flow.',
          ],
          recommendations: [
            'Accelerate high-probability deals in closing stages.',
            'Maintain strict budget adherence across departmental expense claims.',
          ],
        },
        meta: { isFallback: true },
      };
    }

    return res.json({
      success: true,
      data: aiResponse.data,
      meta: aiResponse.meta,
    });
  } catch (err) {
    console.error('[analyticsController.getAiExecutiveSummary] Error:', err);
    return res.status(500).json({ success: false, error: err.message || 'Failed to generate AI executive summary.' });
  }
};

// 9. GET /api/v1/analytics/export/csv
exports.exportCsv = async (req, res) => {
  try {
    const { module: moduleName = 'overview' } = req.query;
    const params = resolveScope(req);

    let moduleData;
    switch (moduleName) {
      case 'crm':
        moduleData = await analyticsService.getCrmAnalytics(req.organizationId, params);
        break;
      case 'recruitment':
        moduleData = await analyticsService.getRecruitmentAnalytics(req.organizationId, params);
        break;
      case 'expenses':
        moduleData = await analyticsService.getExpensesAnalytics(req.organizationId, params);
        break;
      case 'inventory':
        moduleData = await analyticsService.getInventoryAnalytics(req.organizationId, params);
        break;
      case 'hrms':
        moduleData = await analyticsService.getHrmsAnalytics(req.organizationId, params);
        break;
      case 'ai':
        moduleData = await analyticsService.getAiUsageAnalytics(req.organizationId, params);
        break;
      default:
        moduleData = await analyticsService.getExecutiveOverview(req.organizationId, params);
        break;
    }

    const csvContent = analyticsExportService.generateCsv(moduleName, moduleData);

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="nebula_analytics_${moduleName}_${Date.now()}.csv"`
    );
    return res.status(200).send(csvContent);
  } catch (err) {
    console.error('[analyticsController.exportCsv] Error:', err);
    return res.status(500).json({ success: false, error: err.message || 'Failed to export CSV.' });
  }
};

// 10. GET /api/v1/analytics/export/pdf
exports.exportPdf = async (req, res) => {
  try {
    const params = resolveScope(req);
    const org = await Organization.findById(req.organizationId).select('name').lean();
    const overviewData = await analyticsService.getExecutiveOverview(req.organizationId, params);

    const pdfBuffer = await analyticsExportService.generatePdf({
      organizationName: org?.name || 'Nebula Enterprise Hub',
      title: `Executive Performance Summary (${params.scope.toUpperCase()} SCOPE)`,
      data: overviewData,
    });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="nebula_analytics_report_${Date.now()}.pdf"`
    );
    return res.status(200).send(pdfBuffer);
  } catch (err) {
    console.error('[analyticsController.exportPdf] Error:', err);
    return res.status(500).json({ success: false, error: err.message || 'Failed to export PDF.' });
  }
};
