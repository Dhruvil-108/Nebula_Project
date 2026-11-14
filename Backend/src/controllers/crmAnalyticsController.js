const mongoose = require('mongoose');
const crmAnalyticsService = require('../services/crmAnalyticsService');
const CrmSavedReport = require('../models/CrmSavedReport');
const { scopedFilter } = require('../middleware/tenant');
const { createAuditLog } = require('../utils/audit');

/**
 * GET /api/v1/crm/analytics/overview
 */
const getOverviewAnalytics = async (req, res) => {
  try {
    const filters = req.query;
    const orgId = req.organizationId;

    const [forecast, quota, funnel, winLoss, leaderboard] = await Promise.all([
      crmAnalyticsService.getWeightedForecast(orgId, filters),
      crmAnalyticsService.getQuotaVsAttainment(orgId, filters),
      crmAnalyticsService.getFunnelAndVelocity(orgId, filters),
      crmAnalyticsService.getWinLossAnalysis(orgId, filters),
      crmAnalyticsService.getLeaderboard(orgId, filters),
    ]);

    return res.json({
      success: true,
      data: {
        forecastSummary: forecast.summary,
        forecastTimeline: forecast.timeline,
        quotaSummary: quota.summary,
        funnelSummary: funnel.summary,
        funnelStages: funnel.funnel,
        stageVelocity: funnel.stageVelocity,
        winLossSummary: winLoss.summary,
        byReason: winLoss.byReason.slice(0, 5),
        byCompetitor: winLoss.byCompetitor.slice(0, 5),
        leaderboardTop: leaderboard.slice(0, 5),
      },
    });
  } catch (err) {
    console.error('[crmAnalyticsController.getOverviewAnalytics] Error:', err);
    return res.status(500).json({ error: err.message || 'Failed to fetch analytics overview.' });
  }
};

/**
 * GET /api/v1/crm/analytics/forecast
 */
const getForecast = async (req, res) => {
  try {
    const data = await crmAnalyticsService.getWeightedForecast(req.organizationId, req.query);
    return res.json({ success: true, data });
  } catch (err) {
    console.error('[crmAnalyticsController.getForecast] Error:', err);
    return res.status(500).json({ error: err.message || 'Failed to fetch forecast.' });
  }
};

/**
 * GET /api/v1/crm/analytics/quota
 */
const getQuotaAttainment = async (req, res) => {
  try {
    const data = await crmAnalyticsService.getQuotaVsAttainment(req.organizationId, req.query);
    return res.json({ success: true, data });
  } catch (err) {
    console.error('[crmAnalyticsController.getQuotaAttainment] Error:', err);
    return res.status(500).json({ error: err.message || 'Failed to fetch quota attainment.' });
  }
};

/**
 * GET /api/v1/crm/analytics/funnel-velocity
 */
const getFunnelVelocity = async (req, res) => {
  try {
    const data = await crmAnalyticsService.getFunnelAndVelocity(req.organizationId, req.query);
    return res.json({ success: true, data });
  } catch (err) {
    console.error('[crmAnalyticsController.getFunnelVelocity] Error:', err);
    return res.status(500).json({ error: err.message || 'Failed to fetch funnel velocity.' });
  }
};

/**
 * GET /api/v1/crm/analytics/win-loss
 */
const getWinLoss = async (req, res) => {
  try {
    const data = await crmAnalyticsService.getWinLossAnalysis(req.organizationId, req.query);
    return res.json({ success: true, data });
  } catch (err) {
    console.error('[crmAnalyticsController.getWinLoss] Error:', err);
    return res.status(500).json({ error: err.message || 'Failed to fetch win/loss analytics.' });
  }
};

/**
 * GET /api/v1/crm/analytics/leaderboard
 */
const getLeaderboardData = async (req, res) => {
  try {
    const data = await crmAnalyticsService.getLeaderboard(req.organizationId, req.query);
    return res.json({ success: true, data });
  } catch (err) {
    console.error('[crmAnalyticsController.getLeaderboardData] Error:', err);
    return res.status(500).json({ error: err.message || 'Failed to fetch leaderboard.' });
  }
};

/**
 * GET /api/v1/crm/analytics/digest/preview
 */
const previewDigest = async (req, res) => {
  try {
    const digestData = await crmAnalyticsService.generateWeeklyDigestData(req.organizationId);
    const html = crmAnalyticsService.generateWeeklyDigestHtml(digestData);
    return res.json({ success: true, digestData, html });
  } catch (err) {
    console.error('[crmAnalyticsController.previewDigest] Error:', err);
    return res.status(500).json({ error: err.message || 'Failed to preview weekly digest.' });
  }
};

/**
 * POST /api/v1/crm/analytics/digest/send
 */
const sendDigest = async (req, res) => {
  try {
    const { recipients } = req.body;
    const result = await crmAnalyticsService.sendWeeklyDigest(req.organizationId, recipients);

    createAuditLog({
      organizationId: req.organizationId,
      actor: req.user._id,
      action: 'crm_weekly_digest_sent',
      entity: 'crm_analytics',
      metadata: { recipientsSent: result.recipientsSent },
      ip: req.ip,
    });

    return res.json({
      success: true,
      message: `Weekly digest sent to ${result.recipientsSent} of ${result.totalRecipients} recipients.`,
      result,
    });
  } catch (err) {
    console.error('[crmAnalyticsController.sendDigest] Error:', err);
    return res.status(500).json({ error: err.message || 'Failed to send weekly digest.' });
  }
};

/**
 * GET /api/v1/crm/analytics/export
 */
const exportAnalytics = async (req, res) => {
  try {
    const { type = 'forecast', ...filters } = req.query;
    const { filename, csvContent } = await crmAnalyticsService.exportAnalyticsCsv(
      req.organizationId,
      type,
      filters
    );

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    return res.send(csvContent);
  } catch (err) {
    console.error('[crmAnalyticsController.exportAnalytics] Error:', err);
    return res.status(500).json({ error: err.message || 'Failed to export analytics CSV.' });
  }
};

// ─────────────────────────────────────────────────────────────
// SAVED REPORTS CRUD
// ─────────────────────────────────────────────────────────────

/**
 * GET /api/v1/crm/reports
 */
const getSavedReports = async (req, res) => {
  try {
    const reports = await CrmSavedReport.find(scopedFilter(req))
      .populate('createdBy', 'fullName email')
      .sort({ isFavorite: -1, createdAt: -1 })
      .lean();

    return res.json({ success: true, data: reports });
  } catch (err) {
    console.error('[crmAnalyticsController.getSavedReports] Error:', err);
    return res.status(500).json({ error: 'Failed to retrieve saved reports.' });
  }
};

/**
 * POST /api/v1/crm/reports
 */
const createSavedReport = async (req, res) => {
  try {
    const { name, description, reportType, filters, frequency, recipients, isPublic, isFavorite } = req.body;

    if (!name || !reportType) {
      return res.status(400).json({ error: 'Report name and reportType are required.' });
    }

    const report = await CrmSavedReport.create({
      organizationId: req.organizationId,
      name: name.trim(),
      description: description ? description.trim() : '',
      reportType,
      filters: filters || {},
      frequency: frequency || 'on_demand',
      recipients: Array.isArray(recipients) ? recipients : [],
      isPublic: isPublic !== undefined ? Boolean(isPublic) : true,
      isFavorite: isFavorite !== undefined ? Boolean(isFavorite) : false,
      createdBy: req.user._id,
    });

    createAuditLog({
      organizationId: req.organizationId,
      actor: req.user._id,
      action: 'crm_report_created',
      entity: 'crm_report',
      entityId: report._id,
      metadata: { name: report.name, reportType: report.reportType },
      ip: req.ip,
    });

    return res.status(201).json({ success: true, data: report });
  } catch (err) {
    console.error('[crmAnalyticsController.createSavedReport] Error:', err);
    return res.status(500).json({ error: err.message || 'Failed to create saved report.' });
  }
};

/**
 * GET /api/v1/crm/reports/:id
 */
const getSavedReportById = async (req, res) => {
  try {
    const report = await CrmSavedReport.findOne(
      scopedFilter(req, { _id: req.params.id })
    )
      .populate('createdBy', 'fullName email')
      .lean();

    if (!report) {
      return res.status(404).json({ error: 'Saved report not found.' });
    }

    return res.json({ success: true, data: report });
  } catch (err) {
    console.error('[crmAnalyticsController.getSavedReportById] Error:', err);
    return res.status(500).json({ error: 'Failed to retrieve report.' });
  }
};

/**
 * PATCH /api/v1/crm/reports/:id
 */
const updateSavedReport = async (req, res) => {
  try {
    const patch = req.body;
    const report = await CrmSavedReport.findOneAndUpdate(
      scopedFilter(req, { _id: req.params.id }),
      { $set: patch },
      { new: true, runValidators: true }
    );

    if (!report) {
      return res.status(404).json({ error: 'Saved report not found.' });
    }

    return res.json({ success: true, data: report });
  } catch (err) {
    console.error('[crmAnalyticsController.updateSavedReport] Error:', err);
    return res.status(500).json({ error: err.message || 'Failed to update report.' });
  }
};

/**
 * DELETE /api/v1/crm/reports/:id
 */
const deleteSavedReport = async (req, res) => {
  try {
    const report = await CrmSavedReport.findOneAndDelete(
      scopedFilter(req, { _id: req.params.id })
    );

    if (!report) {
      return res.status(404).json({ error: 'Saved report not found.' });
    }

    createAuditLog({
      organizationId: req.organizationId,
      actor: req.user._id,
      action: 'crm_report_deleted',
      entity: 'crm_report',
      entityId: req.params.id,
      metadata: { name: report.name },
      ip: req.ip,
    });

    return res.json({ success: true, message: 'Saved report deleted successfully.' });
  } catch (err) {
    console.error('[crmAnalyticsController.deleteSavedReport] Error:', err);
    return res.status(500).json({ error: 'Failed to delete report.' });
  }
};

/**
 * POST /api/v1/crm/reports/:id/run
 */
const runSavedReport = async (req, res) => {
  try {
    const report = await CrmSavedReport.findOne(
      scopedFilter(req, { _id: req.params.id })
    );

    if (!report) {
      return res.status(404).json({ error: 'Saved report not found.' });
    }

    report.lastRunAt = new Date();
    await report.save();

    const filters = report.filters || {};
    let result = null;

    switch (report.reportType) {
      case 'forecast':
        result = await crmAnalyticsService.getWeightedForecast(req.organizationId, filters);
        break;
      case 'quota_attainment':
        result = await crmAnalyticsService.getQuotaVsAttainment(req.organizationId, filters);
        break;
      case 'funnel_velocity':
        result = await crmAnalyticsService.getFunnelAndVelocity(req.organizationId, filters);
        break;
      case 'win_loss':
        result = await crmAnalyticsService.getWinLossAnalysis(req.organizationId, filters);
        break;
      case 'leaderboard':
        result = await crmAnalyticsService.getLeaderboard(req.organizationId, filters);
        break;
      case 'deals_custom':
        result = await crmAnalyticsService.getWeightedForecast(req.organizationId, filters);
        break;
      default:
        result = await crmAnalyticsService.getWeightedForecast(req.organizationId, filters);
    }

    return res.json({
      success: true,
      report,
      result,
      executedAt: report.lastRunAt,
    });
  } catch (err) {
    console.error('[crmAnalyticsController.runSavedReport] Error:', err);
    return res.status(500).json({ error: err.message || 'Failed to execute report.' });
  }
};

module.exports = {
  getOverviewAnalytics,
  getForecast,
  getQuotaAttainment,
  getFunnelVelocity,
  getWinLoss,
  getLeaderboardData,
  previewDigest,
  sendDigest,
  exportAnalytics,
  getSavedReports,
  createSavedReport,
  getSavedReportById,
  updateSavedReport,
  deleteSavedReport,
  runSavedReport,
};

