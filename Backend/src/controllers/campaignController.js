const mongoose = require('mongoose');
const Campaign = require('../models/Campaign');
const Lead = require('../models/Lead');
const Deal = require('../models/Deal');
const { scopedFilter } = require('../middleware/tenant');
const { createAuditLog } = require('../utils/audit');

const getCampaigns = async (req, res) => {
  try {
    const campaigns = await Campaign.find(scopedFilter(req, { isDeleted: false }))
      .sort({ createdAt: -1 })
      .lean();

    // Dynamically calculate aggregate leadsCount and dealsCount
    const campaignIds = campaigns.map((c) => c._id);

    const [leadCounts, dealAggs] = await Promise.all([
      Lead.aggregate([
        { $match: { organizationId: req.organizationId, campaignId: { $in: campaignIds }, isDeleted: false } },
        { $group: { _id: '$campaignId', count: { $sum: 1 } } },
      ]),
      Deal.aggregate([
        { $match: { organizationId: req.organizationId, campaignId: { $in: campaignIds }, isDeleted: false } },
        { $group: { _id: '$campaignId', count: { $sum: 1 }, totalRevenue: { $sum: '$amount' } } },
      ]),
    ]);

    const leadCountMap = {};
    for (const l of leadCounts) leadCountMap[l._id.toString()] = l.count;

    const dealAggMap = {};
    for (const d of dealAggs) dealAggMap[d._id.toString()] = { count: d.count, revenue: d.totalRevenue };

    const enriched = campaigns.map((c) => {
      const idStr = c._id.toString();
      return {
        ...c,
        leadsCount: leadCountMap[idStr] || 0,
        dealsCount: dealAggMap[idStr]?.count || 0,
        actualRevenue: dealAggMap[idStr]?.revenue || 0,
      };
    });

    return res.json(enriched);
  } catch (err) {
    console.error('[campaignController.getCampaigns] Error:', err);
    return res.status(500).json({ error: 'Failed to retrieve campaigns.' });
  }
};

const createCampaign = async (req, res) => {
  try {
    const { name, type, status, budget, actualCost, expectedRevenue, startDate, endDate, description } = req.body;
    if (!name || !String(name).trim()) {
      return res.status(400).json({ error: 'Campaign name is required.' });
    }

    const campaign = await Campaign.create({
      organizationId: req.organizationId,
      name: String(name).trim(),
      type: type || 'email',
      status: status || 'planning',
      budget: Number(budget) || 0,
      actualCost: Number(actualCost) || 0,
      expectedRevenue: Number(expectedRevenue) || 0,
      startDate: startDate ? new Date(startDate) : null,
      endDate: endDate ? new Date(endDate) : null,
      description: description ? String(description).trim() : '',
    });

    createAuditLog(req, {
      action: 'crm_campaign_create',
      entityId: campaign._id,
      entityType: 'Campaign',
      details: { name: campaign.name, type: campaign.type },
    });

    return res.status(201).json(campaign);
  } catch (err) {
    console.error('[campaignController.createCampaign] Error:', err);
    return res.status(500).json({ error: 'Failed to create campaign.' });
  }
};

const updateCampaign = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: 'Invalid campaign id.' });
    }

    const allowed = ['name', 'type', 'status', 'budget', 'actualCost', 'expectedRevenue', 'startDate', 'endDate', 'description'];
    const updates = {};
    for (const f of allowed) {
      if (req.body[f] !== undefined) updates[f] = req.body[f];
    }

    const campaign = await Campaign.findOneAndUpdate(
      scopedFilter(req, { _id: id, isDeleted: false }),
      { $set: updates },
      { new: true }
    );

    if (!campaign) return res.status(404).json({ error: 'Campaign not found.' });

    createAuditLog(req, {
      action: 'crm_campaign_update',
      entityId: campaign._id,
      entityType: 'Campaign',
      details: updates,
    });

    return res.json(campaign);
  } catch (err) {
    console.error('[campaignController.updateCampaign] Error:', err);
    return res.status(500).json({ error: 'Failed to update campaign.' });
  }
};

const deleteCampaign = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: 'Invalid campaign id.' });
    }

    const campaign = await Campaign.findOne(scopedFilter(req, { _id: id, isDeleted: false }));
    if (!campaign) return res.status(404).json({ error: 'Campaign not found.' });

    campaign.isDeleted = true;
    campaign.deletedAt = new Date();
    campaign.deletedBy = req.user._id;
    await campaign.save();

    return res.json({ message: 'Campaign deleted successfully.' });
  } catch (err) {
    console.error('[campaignController.deleteCampaign] Error:', err);
    return res.status(500).json({ error: 'Failed to delete campaign.' });
  }
};

module.exports = {
  getCampaigns,
  createCampaign,
  updateCampaign,
  deleteCampaign,
};
