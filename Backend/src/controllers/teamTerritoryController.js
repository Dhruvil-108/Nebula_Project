const mongoose = require('mongoose');
const SalesTeam = require('../models/SalesTeam');
const Territory = require('../models/Territory');
const AssignmentRule = require('../models/AssignmentRule');
const { scopedFilter } = require('../middleware/tenant');
const { createAuditLog } = require('../utils/audit');

const USER_FIELDS = 'fullName email role';

// ─────────────────────────────────────────────────────────
// Sales Teams
// ─────────────────────────────────────────────────────────
const getTeams = async (req, res) => {
  try {
    const teams = await SalesTeam.find(scopedFilter(req, { isDeleted: false }))
      .populate('leaderId', USER_FIELDS)
      .populate('memberIds', USER_FIELDS)
      .sort({ name: 1 })
      .lean();
    return res.json(teams);
  } catch (err) {
    console.error('[teamTerritoryController.getTeams] Error:', err);
    return res.status(500).json({ error: 'Failed to retrieve teams.' });
  }
};

const createTeam = async (req, res) => {
  try {
    const { name, description, leaderId, memberIds } = req.body;
    if (!name || !String(name).trim()) {
      return res.status(400).json({ error: 'Team name is required.' });
    }

    const team = await SalesTeam.create({
      organizationId: req.organizationId,
      name: String(name).trim(),
      description: description ? String(description).trim() : '',
      leaderId: leaderId || null,
      memberIds: Array.isArray(memberIds) ? memberIds : [],
    });

    createAuditLog(req, {
      action: 'crm_team_create',
      entityId: team._id,
      entityType: 'SalesTeam',
      details: { name: team.name },
    });

    const populated = await SalesTeam.findById(team._id)
      .populate('leaderId', USER_FIELDS)
      .populate('memberIds', USER_FIELDS)
      .lean();
    return res.status(201).json(populated);
  } catch (err) {
    console.error('[teamTerritoryController.createTeam] Error:', err);
    return res.status(500).json({ error: 'Failed to create sales team.' });
  }
};

const updateTeam = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description, leaderId, memberIds } = req.body;
    const updates = {};
    if (name) updates.name = String(name).trim();
    if (description !== undefined) updates.description = String(description).trim();
    if (leaderId !== undefined) updates.leaderId = leaderId;
    if (memberIds !== undefined && Array.isArray(memberIds)) updates.memberIds = memberIds;

    const team = await SalesTeam.findOneAndUpdate(
      scopedFilter(req, { _id: id, isDeleted: false }),
      { $set: updates },
      { new: true }
    )
      .populate('leaderId', USER_FIELDS)
      .populate('memberIds', USER_FIELDS)
      .lean();

    if (!team) return res.status(404).json({ error: 'Sales team not found.' });
    return res.json(team);
  } catch (err) {
    console.error('[teamTerritoryController.updateTeam] Error:', err);
    return res.status(500).json({ error: 'Failed to update team.' });
  }
};

const deleteTeam = async (req, res) => {
  try {
    const { id } = req.params;
    const team = await SalesTeam.findOne(scopedFilter(req, { _id: id, isDeleted: false }));
    if (!team) return res.status(404).json({ error: 'Sales team not found.' });

    team.isDeleted = true;
    team.deletedAt = new Date();
    team.deletedBy = req.user._id;
    await team.save();

    return res.json({ message: 'Sales team deleted successfully.' });
  } catch (err) {
    console.error('[teamTerritoryController.deleteTeam] Error:', err);
    return res.status(500).json({ error: 'Failed to delete team.' });
  }
};

// ─────────────────────────────────────────────────────────
// Territories
// ─────────────────────────────────────────────────────────
const getTerritories = async (req, res) => {
  try {
    const territories = await Territory.find(scopedFilter(req, { isDeleted: false }))
      .populate('salesTeamId', 'name')
      .populate('assignedUserIds', USER_FIELDS)
      .sort({ name: 1 })
      .lean();
    return res.json(territories);
  } catch (err) {
    console.error('[teamTerritoryController.getTerritories] Error:', err);
    return res.status(500).json({ error: 'Failed to retrieve territories.' });
  }
};

const createTerritory = async (req, res) => {
  try {
    const { name, description, criteria, salesTeamId, assignedUserIds } = req.body;
    if (!name || !String(name).trim()) {
      return res.status(400).json({ error: 'Territory name is required.' });
    }

    const territory = await Territory.create({
      organizationId: req.organizationId,
      name: String(name).trim(),
      description: description ? String(description).trim() : '',
      criteria: criteria || {},
      salesTeamId: salesTeamId || null,
      assignedUserIds: Array.isArray(assignedUserIds) ? assignedUserIds : [],
    });

    createAuditLog(req, {
      action: 'crm_territory_create',
      entityId: territory._id,
      entityType: 'Territory',
      details: { name: territory.name },
    });

    const populated = await Territory.findById(territory._id)
      .populate('salesTeamId', 'name')
      .populate('assignedUserIds', USER_FIELDS)
      .lean();
    return res.status(201).json(populated);
  } catch (err) {
    console.error('[teamTerritoryController.createTerritory] Error:', err);
    return res.status(500).json({ error: 'Failed to create territory.' });
  }
};

const updateTerritory = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description, criteria, salesTeamId, assignedUserIds } = req.body;
    const updates = {};
    if (name) updates.name = String(name).trim();
    if (description !== undefined) updates.description = String(description).trim();
    if (criteria !== undefined) updates.criteria = criteria;
    if (salesTeamId !== undefined) updates.salesTeamId = salesTeamId;
    if (assignedUserIds !== undefined && Array.isArray(assignedUserIds)) updates.assignedUserIds = assignedUserIds;

    const territory = await Territory.findOneAndUpdate(
      scopedFilter(req, { _id: id, isDeleted: false }),
      { $set: updates },
      { new: true }
    )
      .populate('salesTeamId', 'name')
      .populate('assignedUserIds', USER_FIELDS)
      .lean();

    if (!territory) return res.status(404).json({ error: 'Territory not found.' });
    return res.json(territory);
  } catch (err) {
    console.error('[teamTerritoryController.updateTerritory] Error:', err);
    return res.status(500).json({ error: 'Failed to update territory.' });
  }
};

const deleteTerritory = async (req, res) => {
  try {
    const { id } = req.params;
    const territory = await Territory.findOne(scopedFilter(req, { _id: id, isDeleted: false }));
    if (!territory) return res.status(404).json({ error: 'Territory not found.' });

    territory.isDeleted = true;
    territory.deletedAt = new Date();
    territory.deletedBy = req.user._id;
    await territory.save();

    return res.json({ message: 'Territory deleted successfully.' });
  } catch (err) {
    console.error('[teamTerritoryController.deleteTerritory] Error:', err);
    return res.status(500).json({ error: 'Failed to delete territory.' });
  }
};

// ─────────────────────────────────────────────────────────
// Assignment Rules
// ─────────────────────────────────────────────────────────
const getAssignmentRules = async (req, res) => {
  try {
    const { entityType } = req.query;
    const filter = { isDeleted: false };
    if (entityType) filter.entityType = entityType;

    const rules = await AssignmentRule.find(scopedFilter(req, filter))
      .populate('targetUserId', USER_FIELDS)
      .populate('targetTeamId', 'name')
      .populate('targetTerritoryId', 'name')
      .populate('roundRobinUserIds', USER_FIELDS)
      .sort({ priority: 1, createdAt: 1 })
      .lean();
    return res.json(rules);
  } catch (err) {
    console.error('[teamTerritoryController.getAssignmentRules] Error:', err);
    return res.status(500).json({ error: 'Failed to retrieve assignment rules.' });
  }
};

const createAssignmentRule = async (req, res) => {
  try {
    const {
      name,
      entityType,
      criteria,
      assignToType,
      targetUserId,
      targetTeamId,
      targetTerritoryId,
      roundRobinUserIds,
      priority,
      isActive,
    } = req.body;

    if (!name || !String(name).trim()) {
      return res.status(400).json({ error: 'Rule name is required.' });
    }

    const rule = await AssignmentRule.create({
      organizationId: req.organizationId,
      name: String(name).trim(),
      entityType: entityType || 'lead',
      criteria: criteria || {},
      assignToType: assignToType || 'round_robin',
      targetUserId: targetUserId || null,
      targetTeamId: targetTeamId || null,
      targetTerritoryId: targetTerritoryId || null,
      roundRobinUserIds: Array.isArray(roundRobinUserIds) ? roundRobinUserIds : [],
      priority: Number(priority) || 0,
      isActive: isActive !== undefined ? Boolean(isActive) : true,
    });

    createAuditLog(req, {
      action: 'crm_assignment_rule_create',
      entityId: rule._id,
      entityType: 'AssignmentRule',
      details: { name: rule.name, assignToType: rule.assignToType },
    });

    const populated = await AssignmentRule.findById(rule._id)
      .populate('targetUserId', USER_FIELDS)
      .populate('targetTeamId', 'name')
      .populate('targetTerritoryId', 'name')
      .populate('roundRobinUserIds', USER_FIELDS)
      .lean();
    return res.status(201).json(populated);
  } catch (err) {
    console.error('[teamTerritoryController.createAssignmentRule] Error:', err);
    return res.status(500).json({ error: 'Failed to create assignment rule.' });
  }
};

const updateAssignmentRule = async (req, res) => {
  try {
    const { id } = req.params;
    const allowed = [
      'name',
      'entityType',
      'criteria',
      'assignToType',
      'targetUserId',
      'targetTeamId',
      'targetTerritoryId',
      'roundRobinUserIds',
      'priority',
      'isActive',
    ];
    const updates = {};
    for (const f of allowed) {
      if (req.body[f] !== undefined) updates[f] = req.body[f];
    }

    const rule = await AssignmentRule.findOneAndUpdate(
      scopedFilter(req, { _id: id, isDeleted: false }),
      { $set: updates },
      { new: true }
    )
      .populate('targetUserId', USER_FIELDS)
      .populate('targetTeamId', 'name')
      .populate('targetTerritoryId', 'name')
      .populate('roundRobinUserIds', USER_FIELDS)
      .lean();

    if (!rule) return res.status(404).json({ error: 'Assignment rule not found.' });
    return res.json(rule);
  } catch (err) {
    console.error('[teamTerritoryController.updateAssignmentRule] Error:', err);
    return res.status(500).json({ error: 'Failed to update assignment rule.' });
  }
};

const deleteAssignmentRule = async (req, res) => {
  try {
    const { id } = req.params;
    const rule = await AssignmentRule.findOne(scopedFilter(req, { _id: id, isDeleted: false }));
    if (!rule) return res.status(404).json({ error: 'Assignment rule not found.' });

    rule.isDeleted = true;
    rule.deletedAt = new Date();
    rule.deletedBy = req.user._id;
    await rule.save();

    return res.json({ message: 'Assignment rule deleted successfully.' });
  } catch (err) {
    console.error('[teamTerritoryController.deleteAssignmentRule] Error:', err);
    return res.status(500).json({ error: 'Failed to delete assignment rule.' });
  }
};

module.exports = {
  getTeams,
  createTeam,
  updateTeam,
  deleteTeam,
  getTerritories,
  createTerritory,
  updateTerritory,
  deleteTerritory,
  getAssignmentRules,
  createAssignmentRule,
  updateAssignmentRule,
  deleteAssignmentRule,
};
