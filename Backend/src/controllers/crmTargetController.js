const mongoose = require('mongoose');
const SalesTarget = require('../models/SalesTarget');
const Deal = require('../models/Deal');
const { scopedFilter } = require('../middleware/tenant');
const { createAuditLog } = require('../utils/audit');

const USER_FIELDS = 'fullName email role';

const getSalesTargets = async (req, res) => {
  try {
    const { period, employeeId } = req.query;
    const filter = { isDeleted: false };

    if (period) filter.period = period;
    if (employeeId && mongoose.Types.ObjectId.isValid(employeeId)) filter.employeeId = employeeId;

    const targets = await SalesTarget.find(scopedFilter(req, filter))
      .populate('employeeId', USER_FIELDS)
      .sort({ period: -1, achievedAmount: -1 })
      .lean();

    const enriched = targets.map((t) => {
      const attainmentPercent = t.targetAmount > 0 ? (t.achievedAmount / t.targetAmount) * 100 : 0;
      return {
        ...t,
        attainmentPercent: Math.round(attainmentPercent * 10) / 10,
      };
    });

    return res.json(enriched);
  } catch (err) {
    console.error('[crmTargetController.getSalesTargets] Error:', err);
    return res.status(500).json({ error: 'Failed to fetch sales targets.' });
  }
};

const createSalesTarget = async (req, res) => {
  try {
    const { employeeId, period, targetAmount, currency = 'USD', commissionTiers, notes } = req.body;

    if (!employeeId || !period || targetAmount === undefined) {
      return res.status(400).json({ error: 'Employee, target period, and target quota amount are required.' });
    }

    // Check existing target for this employee + period
    const existing = await SalesTarget.findOne(
      scopedFilter(req, { employeeId, period, isDeleted: false })
    );
    if (existing) {
      return res.status(409).json({ error: `A quota target for this employee in period ${period} already exists.` });
    }

    // Auto-calculate already achieved amount from won deals in this period
    const wonDeals = await Deal.find(
      scopedFilter(req, {
        salesperson: employeeId,
        stage: 'won',
        isDeleted: false,
      })
    ).lean();

    const currentAchieved = wonDeals.reduce((sum, d) => sum + (Number(d.amount) || 0), 0);
    const attainment = Number(targetAmount) > 0 ? (currentAchieved / Number(targetAmount)) * 100 : 0;

    const tiers = commissionTiers && Array.isArray(commissionTiers) && commissionTiers.length > 0
      ? commissionTiers
      : [
          { minAttainmentPercent: 100, commissionPercent: 5 },
          { minAttainmentPercent: 120, commissionPercent: 8 },
        ];

    let commissionEarned = 0;
    const sortedTiers = [...tiers].sort((a, b) => b.minAttainmentPercent - a.minAttainmentPercent);
    const eligibleTier = sortedTiers.find((t) => attainment >= t.minAttainmentPercent);
    if (eligibleTier) {
      commissionEarned = Math.round((currentAchieved * (eligibleTier.commissionPercent / 100)) * 100) / 100;
    }

    const target = await SalesTarget.create({
      organizationId: req.organizationId,
      employeeId,
      period: period.trim(),
      targetAmount: Number(targetAmount),
      achievedAmount: currentAchieved,
      currency,
      commissionTiers: tiers,
      commissionEarned,
      notes: notes || '',
    });

    createAuditLog({
      organizationId: req.organizationId,
      actor: req.user._id,
      action: 'sales_target_created',
      entity: 'sales_target',
      entityId: target._id,
      metadata: { employeeId, period, targetAmount },
      ip: req.ip,
    });

    const populated = await SalesTarget.findById(target._id).populate('employeeId', USER_FIELDS).lean();
    return res.status(201).json({
      ...populated,
      attainmentPercent: Math.round(attainment * 10) / 10,
    });
  } catch (err) {
    console.error('[crmTargetController.createSalesTarget] Error:', err);
    return res.status(500).json({ error: 'Failed to create sales target.' });
  }
};

const updateSalesTarget = async (req, res) => {
  try {
    const { id } = req.params;
    const patch = { ...req.body };
    delete patch.organizationId;
    delete patch.isDeleted;

    const target = await SalesTarget.findOneAndUpdate(
      scopedFilter(req, { _id: id, isDeleted: false }),
      { $set: patch },
      { new: true }
    ).populate('employeeId', USER_FIELDS);

    if (!target) return res.status(404).json({ error: 'Sales target not found.' });

    const attainmentPercent = target.targetAmount > 0 ? (target.achievedAmount / target.targetAmount) * 100 : 0;
    return res.json({
      ...target.toObject(),
      attainmentPercent: Math.round(attainmentPercent * 10) / 10,
    });
  } catch (err) {
    console.error('[crmTargetController.updateSalesTarget] Error:', err);
    return res.status(500).json({ error: 'Failed to update sales target.' });
  }
};

module.exports = {
  getSalesTargets,
  createSalesTarget,
  updateSalesTarget,
};
