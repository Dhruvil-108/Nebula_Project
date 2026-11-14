const mongoose = require('mongoose');
const Deal = require('../models/Deal');
const Lead = require('../models/Lead');
const Contact = require('../models/Contact');
const Company = require('../models/Company');
const Activity = require('../models/Activity');
const { scopedFilter } = require('../middleware/tenant');
const crmAiService = require('../services/crmAiService');
const SalesCopilotService = require('../services/salesCopilotService');

/**
 * POST /api/v1/crm/ai/deal-risk/:id (and legacy /deal-score/:id)
 * Deal risk and stalled-deal detection
 */
const getDealAiScore = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: 'Invalid deal ID.' });
    }

    const deal = await Deal.findOne(scopedFilter(req, { _id: id }))
      .populate('companyId', 'name')
      .populate('contactId', 'fullName')
      .lean();

    if (!deal) {
      return res.status(404).json({ error: 'Deal not found.' });
    }

    const activities = await Activity.find(scopedFilter(req, { relatedToType: 'deal', relatedToId: id }))
      .sort({ createdAt: -1 })
      .limit(20)
      .lean();

    const analysis = await crmAiService.analyzeDealRisk({
      deal,
      activities,
      organizationId: req.organizationId,
      userId: req.user._id,
    });

    return res.json(analysis);
  } catch (err) {
    console.error('[crmAiController.getDealAiScore] Error:', err);
    return res.status(500).json({ error: err.message || 'Failed to analyze deal risk.' });
  }
};

/**
 * POST /api/v1/crm/ai/lead-score/:id
 * Lead scoring with reasons and positive/negative factors
 */
const getLeadAiScore = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: 'Invalid lead ID.' });
    }

    const lead = await Lead.findOne(scopedFilter(req, { _id: id })).lean();
    if (!lead) {
      return res.status(404).json({ error: 'Lead not found.' });
    }

    const activities = await Activity.find(scopedFilter(req, { relatedToType: 'lead', relatedToId: id }))
      .sort({ createdAt: -1 })
      .limit(20)
      .lean();

    const scoreData = await crmAiService.scoreLead({
      lead,
      activities,
      organizationId: req.organizationId,
      userId: req.user._id,
    });

    return res.json(scoreData);
  } catch (err) {
    console.error('[crmAiController.getLeadAiScore] Error:', err);
    return res.status(500).json({ error: err.message || 'Failed to score lead.' });
  }
};

/**
 * POST /api/v1/crm/ai/lead-enrich/:id
 * Lead enrichment
 */
const getLeadAiEnrichment = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: 'Invalid lead ID.' });
    }

    const lead = await Lead.findOne(scopedFilter(req, { _id: id })).lean();
    if (!lead) {
      return res.status(404).json({ error: 'Lead not found.' });
    }

    const activities = await Activity.find(scopedFilter(req, { relatedToType: 'lead', relatedToId: id }))
      .sort({ createdAt: -1 })
      .limit(20)
      .lean();

    const enrichment = await crmAiService.enrichLead({
      lead,
      activities,
      organizationId: req.organizationId,
      userId: req.user._id,
    });

    return res.json(enrichment);
  } catch (err) {
    console.error('[crmAiController.getLeadAiEnrichment] Error:', err);
    return res.status(500).json({ error: err.message || 'Failed to enrich lead.' });
  }
};

/**
 * POST /api/v1/crm/ai/next-best-action
 * Next-best-action determination for a record
 */
const getNextBestAction = async (req, res) => {
  try {
    const { entityType, entityId } = req.body;
    if (!entityType || !entityId) {
      return res.status(400).json({ error: 'entityType and entityId are required.' });
    }

    let entity = null;
    if (entityType === 'lead') {
      entity = await Lead.findOne(scopedFilter(req, { _id: entityId })).lean();
    } else if (entityType === 'deal') {
      entity = await Deal.findOne(scopedFilter(req, { _id: entityId }))
        .populate('companyId', 'name')
        .lean();
    } else if (entityType === 'contact') {
      entity = await Contact.findOne(scopedFilter(req, { _id: entityId })).lean();
    } else if (entityType === 'company') {
      entity = await Company.findOne(scopedFilter(req, { _id: entityId })).lean();
    }

    if (!entity) {
      return res.status(404).json({ error: `${entityType} record not found.` });
    }

    const activities = await Activity.find(scopedFilter(req, { relatedToType: entityType, relatedToId: entityId }))
      .sort({ createdAt: -1 })
      .limit(10)
      .lean();

    const nba = await crmAiService.getNextBestAction({
      entityType,
      entity,
      activities,
      organizationId: req.organizationId,
      userId: req.user._id,
    });

    return res.json(nba);
  } catch (err) {
    console.error('[crmAiController.getNextBestAction] Error:', err);
    return res.status(500).json({ error: err.message || 'Failed to generate next best action.' });
  }
};

/**
 * POST /api/v1/crm/ai/email-assist (and legacy /draft-email)
 * Email draft and reply assist
 */
const assistEmail = async (req, res) => {
  try {
    const { mode, recipientName, companyName, context, incomingEmail, goal, tone } = req.body;
    if (!context && !goal && !incomingEmail) {
      return res.status(400).json({ error: 'Context, goal, or incomingEmail is required.' });
    }

    const drafted = await crmAiService.assistEmailDraftOrReply({
      mode: mode || 'draft',
      recipientName,
      companyName,
      context,
      incomingEmail,
      goal,
      tone,
      organizationId: req.organizationId,
      userId: req.user._id,
    });

    return res.json(drafted);
  } catch (err) {
    console.error('[crmAiController.assistEmail] Error:', err);
    return res.status(500).json({ error: err.message || 'Failed to assist email.' });
  }
};

/**
 * POST /api/v1/crm/ai/meeting-notes
 * Meeting notes → summary + tasks + suggested stage
 */
const extractMeetingNotes = async (req, res) => {
  try {
    const { notes, dealId, leadId, stage } = req.body;
    if (!notes || !notes.trim()) {
      return res.status(400).json({ error: 'Meeting notes text is required.' });
    }

    const dealOrLeadContext = {
      dealId,
      leadId,
      stage,
    };

    const extraction = await crmAiService.extractMeetingNotes({
      notes,
      dealOrLeadContext,
      organizationId: req.organizationId,
      userId: req.user._id,
    });

    return res.json(extraction);
  } catch (err) {
    console.error('[crmAiController.extractMeetingNotes] Error:', err);
    return res.status(500).json({ error: err.message || 'Failed to extract meeting notes.' });
  }
};

/**
 * POST /api/v1/crm/ai/copilot
 * Conversational Sales Intelligence Copilot
 */
const querySalesCopilot = async (req, res) => {
  try {
    const prompt = req.body.prompt || req.body.query || '';
    const result = await SalesCopilotService.queryCopilot(
      req.organizationId,
      req.user,
      prompt
    );
    return res.json(result);
  } catch (err) {
    console.error('[crmAiController.querySalesCopilot] Error:', err);
    return res.status(500).json({ error: err.message || 'Sales Copilot query failed.' });
  }
};

/**
 * POST /api/v1/crm/ai/ask-crm (and legacy /copilot)
 * 'Ask CRM' Natural-Language Search (validates filter JSON, never raw queries)
 */
const askCrmSearch = async (req, res) => {
  try {
    const prompt = req.body.prompt || req.body.query;
    if (!prompt || !String(prompt).trim()) {
      return res.status(400).json({ error: 'Prompt query is required.' });
    }

    const result = await crmAiService.askCrmNaturalLanguageSearch({
      prompt: String(prompt).trim(),
      entityType: req.body.entityType || null,
      organizationId: req.organizationId,
      user: req.user,
      req,
    });

    return res.json(result);
  } catch (err) {
    console.error('[crmAiController.askCrmSearch] Error:', err);
    return res.status(500).json({ error: err.message || 'Ask CRM query failed.' });
  }
};

/**
 * POST /api/v1/crm/ai/duplicate-suggestions
 * Duplicate and merge recommendations
 */
const suggestDuplicates = async (req, res) => {
  try {
    const { entityType, entityId } = req.body;
    if (!entityType || !entityId) {
      return res.status(400).json({ error: 'entityType and entityId are required.' });
    }

    const result = await crmAiService.suggestDuplicatesAndMerge({
      entityType,
      entityId,
      organizationId: req.organizationId,
      userId: req.user._id,
    });

    return res.json(result);
  } catch (err) {
    console.error('[crmAiController.suggestDuplicates] Error:', err);
    return res.status(500).json({ error: err.message || 'Failed to suggest duplicates.' });
  }
};

/**
 * POST /api/v1/crm/ai/quote-builder
 * AI Quote builder from natural language
 */
const buildQuoteAi = async (req, res) => {
  try {
    const { prompt, dealId, companyId } = req.body;
    if (!prompt || !prompt.trim()) {
      return res.status(400).json({ error: 'Commercial requirements prompt is required.' });
    }

    let deal = null;
    let company = null;
    if (dealId && mongoose.Types.ObjectId.isValid(dealId)) {
      deal = await Deal.findOne(scopedFilter(req, { _id: dealId })).lean();
    }
    if (companyId && mongoose.Types.ObjectId.isValid(companyId)) {
      company = await Company.findOne(scopedFilter(req, { _id: companyId })).lean();
    }

    const quoteData = await crmAiService.buildQuoteFromNaturalLanguage({
      prompt,
      deal,
      company,
      organizationId: req.organizationId,
      userId: req.user._id,
    });

    return res.json(quoteData);
  } catch (err) {
    console.error('[crmAiController.buildQuoteAi] Error:', err);
    return res.status(500).json({ error: err.message || 'Failed to build quote from prompt.' });
  }
};

/**
 * POST /api/v1/crm/ai/forecast-narrative
 * Executive forecast narrative
 */
const getForecastNarrative = async (req, res) => {
  try {
    const { period } = req.body;
    const narrative = await crmAiService.generateForecastNarrative({
      period: period || 'current_month',
      organizationId: req.organizationId,
      userId: req.user._id,
    });

    return res.json(narrative);
  } catch (err) {
    console.error('[crmAiController.getForecastNarrative] Error:', err);
    return res.status(500).json({ error: err.message || 'Failed to generate forecast narrative.' });
  }
};

/**
 * POST /api/v1/crm/ai/account-360-summary/:companyId
 * Account 360 AI summary
 */
const getAccount360Summary = async (req, res) => {
  try {
    const { companyId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(companyId)) {
      return res.status(400).json({ error: 'Invalid company ID.' });
    }

    const summary = await crmAiService.generateAccount360Summary({
      companyId,
      organizationId: req.organizationId,
      userId: req.user._id,
    });

    return res.json(summary);
  } catch (err) {
    console.error('[crmAiController.getAccount360Summary] Error:', err);
    return res.status(500).json({ error: err.message || 'Failed to generate Account 360 summary.' });
  }
};

/**
 * GET /api/v1/crm/ai/daily-briefing
 * Daily briefing widget on CRM dashboard
 */
const getDailyBriefing = async (req, res) => {
  try {
    const briefing = await crmAiService.generateDailyBriefing({
      organizationId: req.organizationId,
      userId: req.user._id,
      user: req.user,
    });

    return res.json(briefing);
  } catch (err) {
    console.error('[crmAiController.getDailyBriefing] Error:', err);
    return res.status(500).json({ error: err.message || 'Failed to generate daily briefing.' });
  }
};

/**
 * GET /api/v1/crm/ai/insights
 * Retrieve AIInsight records
 */
const getInsights = async (req, res) => {
  try {
    const { entityType, entityId, insightType, status, limit } = req.query;
    const insights = await crmAiService.getInsights({
      organizationId: req.organizationId,
      entityType,
      entityId,
      insightType,
      status,
      limit: limit ? parseInt(limit, 10) : 20,
    });

    return res.json(insights);
  } catch (err) {
    console.error('[crmAiController.getInsights] Error:', err);
    return res.status(500).json({ error: 'Failed to retrieve AI insights.' });
  }
};

/**
 * POST /api/v1/crm/ai/insights/:id/feedback
 * Record Accept/Dismiss/Edit feedback on AI insight
 */
const recordInsightFeedback = async (req, res) => {
  try {
    const { id } = req.params;
    const { action, notes, editedPayload } = req.body;

    if (!['accepted', 'dismissed', 'edited'].includes(action)) {
      return res.status(400).json({ error: 'Action must be accepted, dismissed, or edited.' });
    }

    const updated = await crmAiService.recordInsightFeedback({
      insightId: id,
      organizationId: req.organizationId,
      userId: req.user._id,
      action,
      notes,
      editedPayload,
    });

    return res.json({ message: `Insight marked as ${action}.`, insight: updated });
  } catch (err) {
    console.error('[crmAiController.recordInsightFeedback] Error:', err);
    return res.status(500).json({ error: 'Failed to record insight feedback.' });
  }
};

module.exports = {
  getDealAiScore,
  getLeadAiScore,
  getLeadAiEnrichment,
  getNextBestAction,
  assistEmail,
  extractMeetingNotes,
  askCrmSearch,
  suggestDuplicates,
  buildQuoteAi,
  getForecastNarrative,
  getAccount360Summary,
  getDailyBriefing,
  getInsights,
  recordInsightFeedback,
  // Backward compatibility
  draftSalesEmail: assistEmail,
  querySalesCopilot,
};
