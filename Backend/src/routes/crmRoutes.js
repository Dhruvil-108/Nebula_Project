const express = require('express');
const router = express.Router();

const leadController = require('../controllers/leadController');
const contactController = require('../controllers/contactController');
const companyController = require('../controllers/companyController');
const dealController = require('../controllers/dealController');
const activityController = require('../controllers/activityController');
const quoteController = require('../controllers/quoteController');
const crmSettingsController = require('../controllers/crmSettingsController');
const pipelineController = require('../controllers/pipelineController');
const customFieldController = require('../controllers/customFieldController');
const teamTerritoryController = require('../controllers/teamTerritoryController');
const campaignController = require('../controllers/campaignController');
const webToLeadController = require('../controllers/webToLeadController');
const crmImportController = require('../controllers/crmImportController');
const productPriceBookController = require('../controllers/productPriceBookController');
const orderInvoiceController = require('../controllers/orderInvoiceController');
const crmTargetController = require('../controllers/crmTargetController');
const crmAccount360Controller = require('../controllers/crmAccount360Controller');
const crmTemplateSequenceController = require('../controllers/crmTemplateSequenceController');
const crmWorkflowController = require('../controllers/crmWorkflowController');
const crmTicketController = require('../controllers/crmTicketController');
const crmNotificationController = require('../controllers/crmNotificationController');
const { exportCrmData } = require('../controllers/crmExportController');
const crmAiController = require('../controllers/crmAiController');
const { getCrmSummary } = require('../controllers/crmSummaryController');
const crmAnalyticsController = require('../controllers/crmAnalyticsController');
const { requireAuth } = require('../middleware/auth');
const { requireModuleAccess } = require('../middleware/moduleAccess');

// ── Public Web-to-Lead Endpoint (Unauthenticated + Spam Protection) ──
router.post('/public/web-to-lead/:orgId', webToLeadController.submitWebToLead);

// All subsequent CRM endpoints require authentication
router.use(requireAuth);

router.get(
  '/web-to-lead/token',
  requireModuleAccess('crm', 'manage_settings'),
  webToLeadController.getWebToLeadToken
);

// ── Dashboard / Summary ──
router.get('/summary', requireModuleAccess('crm', 'view'), getCrmSummary);

// ── Phase 6 Analytics Suite ──
router.get('/analytics/overview', requireModuleAccess('crm', 'view'), crmAnalyticsController.getOverviewAnalytics);
router.get('/analytics/forecast', requireModuleAccess('crm', 'view'), crmAnalyticsController.getForecast);
router.get('/analytics/quota', requireModuleAccess('crm', 'view'), crmAnalyticsController.getQuotaAttainment);
router.get('/analytics/funnel-velocity', requireModuleAccess('crm', 'view'), crmAnalyticsController.getFunnelVelocity);
router.get('/analytics/win-loss', requireModuleAccess('crm', 'view'), crmAnalyticsController.getWinLoss);
router.get('/analytics/leaderboard', requireModuleAccess('crm', 'view'), crmAnalyticsController.getLeaderboardData);
router.get('/analytics/digest/preview', requireModuleAccess('crm', 'view'), crmAnalyticsController.previewDigest);
router.post('/analytics/digest/send', requireModuleAccess('crm', 'edit'), crmAnalyticsController.sendDigest);
router.get('/analytics/export', requireModuleAccess('crm', 'export'), crmAnalyticsController.exportAnalytics);

// ── Saved Reports ──
router.get('/reports', requireModuleAccess('crm', 'view'), crmAnalyticsController.getSavedReports);
router.post('/reports', requireModuleAccess('crm', 'create'), crmAnalyticsController.createSavedReport);
router.get('/reports/:id', requireModuleAccess('crm', 'view'), crmAnalyticsController.getSavedReportById);
router.patch('/reports/:id', requireModuleAccess('crm', 'edit'), crmAnalyticsController.updateSavedReport);
router.delete('/reports/:id', requireModuleAccess('crm', 'delete'), crmAnalyticsController.deleteSavedReport);
router.post('/reports/:id/run', requireModuleAccess('crm', 'view'), crmAnalyticsController.runSavedReport);

// ── Data Export & Import ──
router.get('/export', requireModuleAccess('crm', 'export'), exportCrmData);
router.post('/import/preview', requireModuleAccess('crm', 'create'), crmImportController.previewImport);
router.post('/import/execute', requireModuleAccess('crm', 'create'), crmImportController.executeImport);

// ── CRM Settings ──
router.get('/settings', requireModuleAccess('crm', 'view'), crmSettingsController.getCrmSettings);
router.patch('/settings', requireModuleAccess('crm', 'manage_settings'), crmSettingsController.updateCrmSettings);

// ── Configurable Pipelines ──
router.get('/pipelines', requireModuleAccess('crm', 'view'), pipelineController.getPipelines);
router.post('/pipelines', requireModuleAccess('crm', 'manage_settings'), pipelineController.createPipeline);
router.patch('/pipelines/:id', requireModuleAccess('crm', 'manage_settings'), pipelineController.updatePipeline);
router.delete('/pipelines/:id', requireModuleAccess('crm', 'manage_settings'), pipelineController.deletePipeline);

// ── Custom Fields ──
router.get('/custom-fields', requireModuleAccess('crm', 'view'), customFieldController.getCustomFields);
router.post('/custom-fields', requireModuleAccess('crm', 'manage_settings'), customFieldController.createCustomField);
router.patch('/custom-fields/:id', requireModuleAccess('crm', 'manage_settings'), customFieldController.updateCustomField);
router.delete('/custom-fields/:id', requireModuleAccess('crm', 'manage_settings'), customFieldController.deleteCustomField);

// ── Teams, Territories, and Assignment Rules ──
router.get('/teams', requireModuleAccess('crm', 'view'), teamTerritoryController.getTeams);
router.post('/teams', requireModuleAccess('crm', 'manage_settings'), teamTerritoryController.createTeam);
router.patch('/teams/:id', requireModuleAccess('crm', 'manage_settings'), teamTerritoryController.updateTeam);
router.delete('/teams/:id', requireModuleAccess('crm', 'manage_settings'), teamTerritoryController.deleteTeam);

router.get('/territories', requireModuleAccess('crm', 'view'), teamTerritoryController.getTerritories);
router.post('/territories', requireModuleAccess('crm', 'manage_settings'), teamTerritoryController.createTerritory);
router.patch('/territories/:id', requireModuleAccess('crm', 'manage_settings'), teamTerritoryController.updateTerritory);
router.delete('/territories/:id', requireModuleAccess('crm', 'manage_settings'), teamTerritoryController.deleteTerritory);

router.get('/assignment-rules', requireModuleAccess('crm', 'view'), teamTerritoryController.getAssignmentRules);
router.post('/assignment-rules', requireModuleAccess('crm', 'manage_settings'), teamTerritoryController.createAssignmentRule);
router.patch('/assignment-rules/:id', requireModuleAccess('crm', 'manage_settings'), teamTerritoryController.updateAssignmentRule);
router.delete('/assignment-rules/:id', requireModuleAccess('crm', 'manage_settings'), teamTerritoryController.deleteAssignmentRule);

// ── Campaigns ──
router.get('/campaigns', requireModuleAccess('crm', 'view'), campaignController.getCampaigns);
router.post('/campaigns', requireModuleAccess('crm', 'create'), campaignController.createCampaign);
router.patch('/campaigns/:id', requireModuleAccess('crm', 'edit'), campaignController.updateCampaign);
router.delete('/campaigns/:id', requireModuleAccess('crm', 'delete'), campaignController.deleteCampaign);

// ── Products, PriceBooks & Tax Config ──
router.get('/products', requireModuleAccess('crm', 'view'), productPriceBookController.getProducts);
router.post('/products', requireModuleAccess('crm', 'create'), productPriceBookController.createProduct);
router.patch('/products/:id', requireModuleAccess('crm', 'edit'), productPriceBookController.updateProduct);
router.delete('/products/:id', requireModuleAccess('crm', 'delete'), productPriceBookController.deleteProduct);

router.get('/pricebooks', requireModuleAccess('crm', 'view'), productPriceBookController.getPriceBooks);
router.post('/pricebooks', requireModuleAccess('crm', 'create'), productPriceBookController.createPriceBook);
router.patch('/pricebooks/:id', requireModuleAccess('crm', 'edit'), productPriceBookController.updatePriceBook);
router.delete('/pricebooks/:id', requireModuleAccess('crm', 'delete'), productPriceBookController.deletePriceBook);

router.get('/tax-codes', requireModuleAccess('crm', 'view'), productPriceBookController.getTaxCodes);

// ── CRM AI Suite (Phase 7) ──
router.post('/ai/deal-score/:id', requireModuleAccess('crm', 'view'), crmAiController.getDealAiScore);
router.post('/ai/deal-risk/:id', requireModuleAccess('crm', 'view'), crmAiController.getDealAiScore);
router.post('/ai/lead-score/:id', requireModuleAccess('crm', 'view'), crmAiController.getLeadAiScore);
router.post('/ai/lead-enrich/:id', requireModuleAccess('crm', 'view'), crmAiController.getLeadAiEnrichment);
router.post('/ai/next-best-action', requireModuleAccess('crm', 'view'), crmAiController.getNextBestAction);
router.post('/ai/draft-email', requireModuleAccess('crm', 'view'), crmAiController.assistEmail);
router.post('/ai/email-assist', requireModuleAccess('crm', 'view'), crmAiController.assistEmail);
router.post('/ai/meeting-notes', requireModuleAccess('crm', 'view'), crmAiController.extractMeetingNotes);
router.post('/ai/copilot', requireModuleAccess('crm', 'view'), crmAiController.querySalesCopilot);
router.post('/ai/ask-crm', requireModuleAccess('crm', 'view'), crmAiController.askCrmSearch);
router.post('/ai/duplicate-suggestions', requireModuleAccess('crm', 'view'), crmAiController.suggestDuplicates);
router.post('/ai/quote-builder', requireModuleAccess('crm', 'view'), crmAiController.buildQuoteAi);
router.post('/ai/forecast-narrative', requireModuleAccess('crm', 'view'), crmAiController.getForecastNarrative);
router.post('/ai/account-360-summary/:companyId', requireModuleAccess('crm', 'view'), crmAiController.getAccount360Summary);
router.get('/ai/daily-briefing', requireModuleAccess('crm', 'view'), crmAiController.getDailyBriefing);
router.get('/ai/insights', requireModuleAccess('crm', 'view'), crmAiController.getInsights);
router.post('/ai/insights/:id/feedback', requireModuleAccess('crm', 'view'), crmAiController.recordInsightFeedback);

// ── Leads ──
router.get('/leads', requireModuleAccess('crm', 'view'), leadController.getLeads);
router.post('/leads', requireModuleAccess('crm', 'create'), leadController.createLead);
router.get('/leads/:id', requireModuleAccess('crm', 'view'), leadController.getLeadById);
router.patch('/leads/:id', requireModuleAccess('crm', 'edit'), leadController.updateLead);
router.delete('/leads/:id', requireModuleAccess('crm', 'delete'), leadController.deleteLead);
router.post('/leads/:id/restore', requireModuleAccess('crm', 'edit'), leadController.restoreLead);
router.post('/leads/:id/convert', requireModuleAccess('crm', 'edit'), leadController.convertLead);

// ── Contacts ──
router.get('/contacts', requireModuleAccess('crm', 'view'), contactController.getContacts);
router.post('/contacts', requireModuleAccess('crm', 'create'), contactController.createContact);
router.get('/contacts/:id', requireModuleAccess('crm', 'view'), contactController.getContactById);
router.patch('/contacts/:id', requireModuleAccess('crm', 'edit'), contactController.updateContact);
router.delete('/contacts/:id', requireModuleAccess('crm', 'delete'), contactController.deleteContact);

// ── Companies & Account 360 ──
router.get('/companies', requireModuleAccess('crm', 'view'), companyController.getCompanies);
router.post('/companies', requireModuleAccess('crm', 'create'), companyController.createCompany);
router.get('/companies/:id/360', requireModuleAccess('crm', 'view'), crmAccount360Controller.getCompany360);
router.get('/companies/:id', requireModuleAccess('crm', 'view'), companyController.getCompanyById);
router.patch('/companies/:id', requireModuleAccess('crm', 'edit'), companyController.updateCompany);
router.delete('/companies/:id', requireModuleAccess('crm', 'delete'), companyController.deleteCompany);

// ── Deals ──
router.get('/deals/pipeline', requireModuleAccess('crm', 'view'), dealController.getDealPipeline);
router.get('/deals', requireModuleAccess('crm', 'view'), dealController.getDeals);
router.post('/deals', requireModuleAccess('crm', 'create'), dealController.createDeal);
router.get('/deals/:id', requireModuleAccess('crm', 'view'), dealController.getDealById);
router.patch('/deals/:id', requireModuleAccess('crm', 'edit'), dealController.updateDeal);
router.delete('/deals/:id', requireModuleAccess('crm', 'delete'), dealController.deleteDeal);
router.post('/deals/:id/restore', requireModuleAccess('crm', 'edit'), dealController.restoreDeal);

// ── Quotes & CPQ ──
router.get('/quotes/approval-inbox', requireModuleAccess('crm', 'approve'), quoteController.getApprovalInbox);
router.get('/quotes', requireModuleAccess('crm', 'view'), quoteController.getQuotes);
router.post('/quotes', requireModuleAccess('crm', 'create'), quoteController.createQuote);
router.get('/quotes/:id/pdf', requireModuleAccess('crm', 'view'), quoteController.exportQuotePdf);
router.post('/quotes/:id/version', requireModuleAccess('crm', 'create'), quoteController.createNewVersion);
router.post('/quotes/:id/send', requireModuleAccess('crm', 'edit'), quoteController.sendQuoteEmail);
router.post('/quotes/:id/e-sign', requireModuleAccess('crm', 'edit'), quoteController.eSignQuote);
router.post('/quotes/:id/create-sales-order', requireModuleAccess('crm', 'create'), quoteController.createSalesOrderFromQuote);
router.get('/quotes/:id', requireModuleAccess('crm', 'view'), quoteController.getQuote);
router.patch('/quotes/:id', requireModuleAccess('crm', 'edit'), quoteController.updateQuote);
router.post('/quotes/:id/submit', requireModuleAccess('crm', 'edit'), quoteController.submitQuote);
router.post('/quotes/:id/approve', requireModuleAccess('crm', 'approve'), quoteController.approveQuote);
router.post('/quotes/:id/reject', requireModuleAccess('crm', 'approve'), quoteController.rejectQuote);
router.delete('/quotes/:id', requireModuleAccess('crm', 'delete'), quoteController.deleteQuote);
router.post('/quotes/:id/restore', requireModuleAccess('crm', 'edit'), quoteController.restoreQuote);

// ── Sales Orders ──
router.get('/orders', requireModuleAccess('crm', 'view'), orderInvoiceController.getSalesOrders);
router.get('/orders/:id', requireModuleAccess('crm', 'view'), orderInvoiceController.getSalesOrder);
router.post('/orders/:id/confirm', requireModuleAccess('crm', 'edit'), orderInvoiceController.confirmOrder);
router.post('/orders/:id/cancel', requireModuleAccess('crm', 'edit'), orderInvoiceController.cancelOrder);

// ── Invoices & Payments ──
router.get('/invoices', requireModuleAccess('crm', 'view'), orderInvoiceController.getInvoices);
router.post('/invoices', requireModuleAccess('crm', 'create'), orderInvoiceController.createInvoiceEndpoint);
router.get('/invoices/:id', requireModuleAccess('crm', 'view'), orderInvoiceController.getInvoice);
router.post('/invoices/:id/payments', requireModuleAccess('crm', 'edit'), orderInvoiceController.recordInvoicePaymentEndpoint);

// ── Contracts ──
router.get('/contracts', requireModuleAccess('crm', 'view'), orderInvoiceController.getContracts);
router.post('/contracts', requireModuleAccess('crm', 'create'), orderInvoiceController.createContractEndpoint);
router.get('/contracts/:id', requireModuleAccess('crm', 'view'), orderInvoiceController.getContract);
router.patch('/contracts/:id', requireModuleAccess('crm', 'edit'), orderInvoiceController.updateContract);
router.delete('/contracts/:id', requireModuleAccess('crm', 'delete'), orderInvoiceController.deleteContract);

// ── HRMS Sales Targets ──
router.get('/sales-targets', requireModuleAccess('crm', 'view'), crmTargetController.getSalesTargets);
router.post('/sales-targets', requireModuleAccess('crm', 'manage_settings'), crmTargetController.createSalesTarget);
router.patch('/sales-targets/:id', requireModuleAccess('crm', 'manage_settings'), crmTargetController.updateSalesTarget);

// ── Activities ──
router.get('/activities', requireModuleAccess('crm', 'view'), activityController.getActivities);
router.post('/activities', requireModuleAccess('crm', 'create'), activityController.createActivity);
router.patch('/activities/:id', requireModuleAccess('crm', 'edit'), activityController.updateActivity);

// ── Email Templates ──
router.get('/templates', requireModuleAccess('crm', 'view'), crmTemplateSequenceController.getEmailTemplates);
router.post('/templates', requireModuleAccess('crm', 'create'), crmTemplateSequenceController.createEmailTemplate);
router.get('/templates/:id', requireModuleAccess('crm', 'view'), crmTemplateSequenceController.getEmailTemplate);
router.patch('/templates/:id', requireModuleAccess('crm', 'edit'), crmTemplateSequenceController.updateEmailTemplate);
router.delete('/templates/:id', requireModuleAccess('crm', 'delete'), crmTemplateSequenceController.deleteEmailTemplate);
router.post('/templates/send', requireModuleAccess('crm', 'edit'), crmTemplateSequenceController.sendTemplatedEmail);

// ── Follow-Up Sequences ──
router.get('/sequences', requireModuleAccess('crm', 'view'), crmTemplateSequenceController.getSequences);
router.post('/sequences', requireModuleAccess('crm', 'create'), crmTemplateSequenceController.createSequence);
router.patch('/sequences/:id', requireModuleAccess('crm', 'edit'), crmTemplateSequenceController.updateSequence);
router.delete('/sequences/:id', requireModuleAccess('crm', 'delete'), crmTemplateSequenceController.deleteSequence);
router.post('/sequences/enroll', requireModuleAccess('crm', 'edit'), crmTemplateSequenceController.enrollEntity);
router.post('/sequences/advance/:enrollmentId', requireModuleAccess('crm', 'edit'), crmTemplateSequenceController.advanceSequence);

// ── Workflow Engine & Run Logs ──
router.get('/workflows/run-logs', requireModuleAccess('crm', 'view'), crmWorkflowController.getWorkflowRunLogs);
router.get('/workflows', requireModuleAccess('crm', 'view'), crmWorkflowController.getWorkflows);
router.post('/workflows', requireModuleAccess('crm', 'manage_settings'), crmWorkflowController.createWorkflow);
router.get('/workflows/:id', requireModuleAccess('crm', 'view'), crmWorkflowController.getWorkflow);
router.patch('/workflows/:id', requireModuleAccess('crm', 'manage_settings'), crmWorkflowController.updateWorkflow);
router.delete('/workflows/:id', requireModuleAccess('crm', 'manage_settings'), crmWorkflowController.deleteWorkflow);
router.post('/workflows/:id/test-run', requireModuleAccess('crm', 'manage_settings'), crmWorkflowController.testRunWorkflow);

// ── Support Tickets & SLA Timers ──
router.get('/tickets', requireModuleAccess('crm', 'view'), crmTicketController.getTickets);
router.post('/tickets', requireModuleAccess('crm', 'create'), crmTicketController.createTicketEndpoint);
router.get('/tickets/:id', requireModuleAccess('crm', 'view'), crmTicketController.getTicket);
router.patch('/tickets/:id', requireModuleAccess('crm', 'edit'), crmTicketController.updateTicketEndpoint);
router.post('/tickets/:id/messages', requireModuleAccess('crm', 'edit'), crmTicketController.addMessageEndpoint);
router.post('/tickets/:id/attachments', requireModuleAccess('crm', 'edit'), crmTicketController.addAttachmentEndpoint);

// ── Notification Centre & Escalation ──
router.get('/notifications', requireModuleAccess('crm', 'view'), crmNotificationController.getNotifications);
router.patch('/notifications/:id/read', requireModuleAccess('crm', 'view'), crmNotificationController.markNotificationRead);
router.post('/notifications/mark-all-read', requireModuleAccess('crm', 'view'), crmNotificationController.markAllNotificationsRead);
router.post('/notifications/scan-escalations', requireModuleAccess('crm', 'edit'), crmNotificationController.runSlaAndEscalationCheck);

module.exports = router;
