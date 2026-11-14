const mongoose = require('mongoose');
const Deal = require('../models/Deal');
const Company = require('../models/Company');
const Contact = require('../models/Contact');
const Campaign = require('../models/Campaign');
const SalesTeam = require('../models/SalesTeam');
const Territory = require('../models/Territory');
const Pipeline = require('../models/Pipeline');
const PipelineStage = require('../models/PipelineStage');
const Activity = require('../models/Activity');
const { scopedFilter } = require('../middleware/tenant');
const { createAuditLog } = require('../utils/audit');
const { evaluateAssignment } = require('../services/crmAssignmentService');

const escapeRegex = (str) => String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const SALES_FIELDS = 'fullName email role';

// ─────────────────────────────────────────────────────────
// Helper: get or fallback to default pipeline for org
// ─────────────────────────────────────────────────────────
const getDefaultPipelineId = async (organizationId) => {
  const defaultPipe = await Pipeline.findOne({
    organizationId,
    isDefault: true,
    isDeleted: false,
  }).lean();
  if (defaultPipe) return defaultPipe._id;

  const anyPipe = await Pipeline.findOne({
    organizationId,
    isDeleted: false,
  }).sort({ createdAt: 1 }).lean();

  return anyPipe?._id || null;
};

// ─────────────────────────────────────────────────────────
// GET /api/v1/crm/deals — list with stage/salesperson/pipeline filters
// ─────────────────────────────────────────────────────────
const getDeals = async (req, res) => {
  try {
    const { stage, salesperson, pipelineId, campaignId, search } = req.query;
    const extra = { isDeleted: false };

    if (stage) extra.stage = stage;
    if (pipelineId && mongoose.Types.ObjectId.isValid(pipelineId)) {
      extra.pipelineId = pipelineId;
    }
    if (campaignId && mongoose.Types.ObjectId.isValid(campaignId)) {
      extra.campaignId = campaignId;
    }
    if (salesperson) {
      if (!mongoose.Types.ObjectId.isValid(salesperson)) {
        return res.status(400).json({ error: 'Invalid salesperson id.' });
      }
      extra.salesperson = salesperson;
    }
    if (search && String(search).trim()) {
      const rx = new RegExp(escapeRegex(String(search).trim()), 'i');
      extra.dealName = rx;
    }

    const deals = await Deal.find(scopedFilter(req, extra))
      .populate('companyId', 'name')
      .populate('contactId', 'fullName email')
      .populate('salesperson', SALES_FIELDS)
      .populate('pipelineId', 'name isDefault')
      .populate('campaignId', 'name type')
      .sort({ createdAt: -1 })
      .limit(500)
      .lean();

    return res.json(deals);
  } catch (err) {
    console.error('[dealController.getDeals] Error:', err);
    return res.status(500).json({ error: 'Failed to retrieve deals.' });
  }
};

// ─────────────────────────────────────────────────────────
// GET /api/v1/crm/deals/pipeline — Kanban payload grouped by stage
// Supports ?pipelineId=... to switch active pipeline
// ─────────────────────────────────────────────────────────
const getDealPipeline = async (req, res) => {
  try {
    let pipelineId = req.query.pipelineId;
    if (!pipelineId || !mongoose.Types.ObjectId.isValid(pipelineId)) {
      pipelineId = await getDefaultPipelineId(req.organizationId);
    }

    // Retrieve active stages for this pipeline
    let stages = [];
    if (pipelineId) {
      stages = await PipelineStage.find({
        organizationId: req.organizationId,
        pipelineId,
        isDeleted: false,
      })
        .sort({ order: 1 })
        .lean();
    }

    // Fallback if no stages defined yet
    if (stages.length === 0) {
      const defaultStageKeys = ['new', 'contacted', 'qualified', 'proposal', 'negotiation', 'won', 'lost'];
      stages = defaultStageKeys.map((key, i) => ({
        key,
        name: key.charAt(0).toUpperCase() + key.slice(1),
        order: i,
        probability: [10, 20, 40, 60, 80, 100, 0][i],
      }));
    }

    const filter = { isDeleted: false };
    if (pipelineId) {
      filter.$or = [{ pipelineId }, { pipelineId: null }];
    }

    const deals = await Deal.find(scopedFilter(req, filter))
      .populate('companyId', 'name')
      .populate('contactId', 'fullName')
      .populate('salesperson', SALES_FIELDS)
      .populate('campaignId', 'name')
      .sort({ createdAt: -1 })
      .limit(1000)
      .lean();

    const grouped = {};
    for (const stage of stages) {
      grouped[stage.key] = [];
    }
    // Also accommodate any legacy stages if not in list
    for (const deal of deals) {
      if (!grouped[deal.stage]) {
        grouped[deal.stage] = [];
      }
      grouped[deal.stage].push(deal);
    }

    return res.json({
      pipelineId,
      stages,
      columns: grouped,
    });
  } catch (err) {
    console.error('[dealController.getDealPipeline] Error:', err);
    return res.status(500).json({ error: 'Failed to retrieve pipeline.' });
  }
};

// ─────────────────────────────────────────────────────────
// POST /api/v1/crm/deals
// ─────────────────────────────────────────────────────────
const createDeal = async (req, res) => {
  try {
    const {
      dealName,
      companyId,
      contactId,
      amount,
      probability,
      expectedCloseDate,
      stage,
      pipelineId,
      campaignId,
      salesTeamId,
      territoryId,
      salesperson,
      tags,
      customFields,
    } = req.body;

    if (!dealName || !String(dealName).trim()) {
      return res.status(400).json({ error: 'Deal name is required.' });
    }
    if (amount === undefined || amount === null || Number.isNaN(Number(amount)) || Number(amount) < 0) {
      return res.status(400).json({ error: 'A valid non-negative deal amount is required.' });
    }

    for (const [field, value] of [
      ['companyId', companyId],
      ['contactId', contactId],
      ['salesperson', salesperson],
      ['pipelineId', pipelineId],
      ['campaignId', campaignId],
    ]) {
      if (value && !mongoose.Types.ObjectId.isValid(value)) {
        return res.status(400).json({ error: `Invalid ${field}.` });
      }
    }

    const activePipelineId = pipelineId || (await getDefaultPipelineId(req.organizationId));
    const targetStage = stage || 'new';

    // Auto-resolve stage probability if not custom supplied
    let finalProb = probability !== undefined && probability !== null ? Number(probability) : null;
    if (finalProb === null && activePipelineId) {
      const stageDoc = await PipelineStage.findOne({
        organizationId: req.organizationId,
        pipelineId: activePipelineId,
        key: targetStage,
        isDeleted: false,
      }).lean();
      if (stageDoc) finalProb = stageDoc.probability;
    }
    if (finalProb === null) finalProb = 10;

    let finalSalesperson = salesperson || null;
    let finalTeam = salesTeamId || null;
    let finalTerritory = territoryId || null;

    if (!finalSalesperson) {
      const assigned = await evaluateAssignment(req.organizationId, 'deal', {
        industry: '',
      });
      if (assigned) {
        if (assigned.owner) finalSalesperson = assigned.owner;
        if (assigned.salesTeamId) finalTeam = assigned.salesTeamId;
        if (assigned.territoryId) finalTerritory = assigned.territoryId;
      } else {
        finalSalesperson = req.user._id;
      }
    }

    const deal = await Deal.create({
      organizationId: req.organizationId,
      pipelineId: activePipelineId,
      dealName: String(dealName).trim(),
      companyId: companyId || null,
      contactId: contactId || null,
      amount: Number(amount),
      probability: Math.min(100, Math.max(0, finalProb)),
      expectedCloseDate: expectedCloseDate ? new Date(expectedCloseDate) : null,
      stage: targetStage,
      stageHistory: [
        {
          fromStage: '',
          toStage: targetStage,
          changedAt: new Date(),
          changedBy: req.user._id,
          durationSeconds: 0,
        },
      ],
      wonAt: targetStage === 'won' ? new Date() : null,
      salesperson: finalSalesperson,
      salesTeamId: finalTeam,
      territoryId: finalTerritory,
      campaignId: campaignId || null,
      tags: Array.isArray(tags) ? tags : [],
      customFields: customFields && typeof customFields === 'object' ? customFields : {},
    });

    createAuditLog(req, {
      action: 'crm_deal_create',
      entityId: deal._id,
      entityType: 'Deal',
      details: { dealName: deal.dealName, amount: deal.amount, stage: deal.stage },
    });

    const populated = await Deal.findById(deal._id)
      .populate('companyId', 'name')
      .populate('contactId', 'fullName')
      .populate('salesperson', SALES_FIELDS)
      .populate('campaignId', 'name')
      .lean();

    return res.status(201).json(populated);
  } catch (err) {
    console.error('[dealController.createDeal] Error:', err);
    return res.status(500).json({ error: 'Failed to create deal.' });
  }
};

// ─────────────────────────────────────────────────────────
// GET /api/v1/crm/deals/:id
// ─────────────────────────────────────────────────────────
const getDealById = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: 'Invalid deal id.' });
    }

    const deal = await Deal.findOne(scopedFilter(req, { _id: id, isDeleted: false }))
      .populate('companyId', 'name industry website phone address')
      .populate('contactId', 'fullName email phone title')
      .populate('salesperson', SALES_FIELDS)
      .populate('pipelineId', 'name')
      .populate('campaignId', 'name type status')
      .populate('stageHistory.changedBy', 'fullName email')
      .lean();

    if (!deal) {
      return res.status(404).json({ error: 'Deal not found.' });
    }

    const activities = await Activity.find(scopedFilter(req, { relatedToType: 'deal', relatedToId: id }))
      .populate('createdBy', SALES_FIELDS)
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();

    return res.json({ ...deal, activities });
  } catch (err) {
    console.error('[dealController.getDealById] Error:', err);
    return res.status(500).json({ error: 'Failed to retrieve deal.' });
  }
};

// ─────────────────────────────────────────────────────────
// PATCH /api/v1/crm/deals/:id — stage transitions + lost validation
// ─────────────────────────────────────────────────────────
const updateDeal = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: 'Invalid deal id.' });
    }

    const existingDeal = await Deal.findOne(scopedFilter(req, { _id: id, isDeleted: false }));
    if (!existingDeal) {
      return res.status(404).json({ error: 'Deal not found.' });
    }

    const allowedFields = [
      'dealName',
      'companyId',
      'contactId',
      'amount',
      'probability',
      'expectedCloseDate',
      'stage',
      'pipelineId',
      'salesperson',
      'campaignId',
      'lostReason',
      'competitor',
      'tags',
      'customFields',
    ];
    const updates = {};
    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] = typeof req.body[field] === 'string' ? req.body[field].trim() : req.body[field];
      }
    }

    // Stage transition validation & history recording
    if (updates.stage !== undefined && updates.stage !== existingDeal.stage) {
      const targetStage = updates.stage;
      const pipelineId = updates.pipelineId || existingDeal.pipelineId;

      // Check if target stage is a lost stage
      let isLostStage = targetStage === 'lost';
      let isWonStage = targetStage === 'won';
      let stageProbability = null;

      if (pipelineId) {
        const stageDoc = await PipelineStage.findOne({
          organizationId: req.organizationId,
          pipelineId,
          key: targetStage,
          isDeleted: false,
        }).lean();
        if (stageDoc) {
          if (stageDoc.isLost) isLostStage = true;
          if (stageDoc.isWon) isWonStage = true;
          stageProbability = stageDoc.probability;
        }
      }

      // Requirement: lostReason + competitor required when moving to lost
      if (isLostStage) {
        const lostReason = req.body.lostReason || updates.lostReason || existingDeal.lostReason;
        const competitor = req.body.competitor || updates.competitor || existingDeal.competitor;
        if (!lostReason || !String(lostReason).trim()) {
          return res.status(400).json({ error: 'A lost reason is required when moving a deal to the lost stage.' });
        }
        if (!competitor || !String(competitor).trim()) {
          return res.status(400).json({ error: 'Competitor information is required when moving a deal to the lost stage.' });
        }
        updates.lostReason = String(lostReason).trim();
        updates.competitor = String(competitor).trim();
      }

      // Auto-apply stage probability unless explicitly supplied in req.body
      if (req.body.probability === undefined && stageProbability !== null) {
        updates.probability = stageProbability;
      }

      if (isWonStage) {
        updates.wonAt = new Date();
      }

      // Calculate duration spent in the previous stage
      const lastHistory = existingDeal.stageHistory?.length > 0
        ? existingDeal.stageHistory[existingDeal.stageHistory.length - 1]
        : null;
      const lastChangedAt = lastHistory?.changedAt ? new Date(lastHistory.changedAt).getTime() : new Date(existingDeal.createdAt).getTime();
      const durationSeconds = Math.max(0, Math.floor((Date.now() - lastChangedAt) / 1000));

      const newHistoryEntry = {
        fromStage: existingDeal.stage,
        toStage: targetStage,
        changedAt: new Date(),
        changedBy: req.user._id,
        durationSeconds,
      };

      updates.$push = { stageHistory: newHistoryEntry };
    }

    if (updates.amount !== undefined && (Number.isNaN(Number(updates.amount)) || Number(updates.amount) < 0)) {
      return res.status(400).json({ error: 'Deal amount must be a non-negative number.' });
    }
    if (updates.probability !== undefined) {
      updates.probability = Math.min(100, Math.max(0, Number(updates.probability) || 0));
    }
    if (updates.expectedCloseDate !== undefined) {
      updates.expectedCloseDate = updates.expectedCloseDate ? new Date(updates.expectedCloseDate) : null;
    }

    // Separate $push from normal $set fields
    const pushOps = updates.$push;
    delete updates.$push;

    const mongoUpdate = { $set: updates };
    if (pushOps) {
      mongoUpdate.$push = pushOps;
    }

    const deal = await Deal.findOneAndUpdate(
      scopedFilter(req, { _id: id, isDeleted: false }),
      mongoUpdate,
      { new: true, runValidators: true }
    )
      .populate('companyId', 'name')
      .populate('contactId', 'fullName')
      .populate('salesperson', SALES_FIELDS)
      .populate('campaignId', 'name')
      .lean();

    createAuditLog(req, {
      action: 'crm_deal_update',
      entityId: deal._id,
      entityType: 'Deal',
      details: updates,
    });

    return res.json(deal);
  } catch (err) {
    console.error('[dealController.updateDeal] Error:', err);
    return res.status(500).json({ error: 'Failed to update deal.' });
  }
};

// ─────────────────────────────────────────────────────────
// DELETE /api/v1/crm/deals/:id (Soft delete)
// ─────────────────────────────────────────────────────────
const deleteDeal = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: 'Invalid deal id.' });
    }

    const deal = await Deal.findOne(scopedFilter(req, { _id: id, isDeleted: false }));
    if (!deal) {
      return res.status(404).json({ error: 'Deal not found.' });
    }

    deal.isDeleted = true;
    deal.deletedAt = new Date();
    deal.deletedBy = req.user._id;
    await deal.save();

    createAuditLog(req, {
      action: 'crm_deal_delete',
      entityId: deal._id,
      entityType: 'Deal',
      details: { dealName: deal.dealName },
    });

    return res.json({ message: 'Deal soft-deleted successfully.' });
  } catch (err) {
    console.error('[dealController.deleteDeal] Error:', err);
    return res.status(500).json({ error: 'Failed to delete deal.' });
  }
};

// ─────────────────────────────────────────────────────────
// POST /api/v1/crm/deals/:id/restore (Restore soft-deleted deal)
// ─────────────────────────────────────────────────────────
const restoreDeal = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: 'Invalid deal id.' });
    }

    const deal = await Deal.findOne(scopedFilter(req, { _id: id, isDeleted: true }));
    if (!deal) {
      return res.status(404).json({ error: 'Soft-deleted deal not found.' });
    }

    deal.isDeleted = false;
    deal.deletedAt = null;
    deal.deletedBy = null;
    await deal.save();

    createAuditLog(req, {
      action: 'crm_deal_restore',
      entityId: deal._id,
      entityType: 'Deal',
      details: { dealName: deal.dealName },
    });

    return res.json({ message: 'Deal restored successfully.', deal });
  } catch (err) {
    console.error('[dealController.restoreDeal] Error:', err);
    return res.status(500).json({ error: 'Failed to restore deal.' });
  }
};

module.exports = {
  getDeals,
  getDealPipeline,
  createDeal,
  getDealById,
  updateDeal,
  deleteDeal,
  restoreDeal,
};
