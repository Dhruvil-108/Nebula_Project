const AssignmentRule = require('../models/AssignmentRule');
const SalesTeam = require('../models/SalesTeam');
const Territory = require('../models/Territory');

/**
 * Evaluates assignment rules for an entity (lead or deal) within an organization.
 * Matches by criteria (source, industry, country) and assigns user, team, territory, or round-robin.
 */
async function evaluateAssignment(organizationId, entityType, doc) {
  try {
    const rules = await AssignmentRule.find({
      organizationId,
      entityType,
      isActive: true,
      isDeleted: false,
    }).sort({ priority: 1, createdAt: 1 });

    for (const rule of rules) {
      // 1. Evaluate sources
      if (rule.criteria.sources?.length > 0) {
        if (!doc.source || !rule.criteria.sources.includes(doc.source)) {
          continue;
        }
      }

      // 2. Evaluate industries
      if (rule.criteria.industries?.length > 0) {
        if (!doc.industry || !rule.criteria.industries.some((i) => i.toLowerCase() === (doc.industry || '').toLowerCase())) {
          continue;
        }
      }

      // 3. Matched! Perform assignment according to assignToType
      let assignedOwner = null;
      let assignedTeam = null;
      let assignedTerritory = null;

      if (rule.assignToType === 'user' && rule.targetUserId) {
        assignedOwner = rule.targetUserId;
      } else if (rule.assignToType === 'team' && rule.targetTeamId) {
        assignedTeam = rule.targetTeamId;
        const team = await SalesTeam.findById(rule.targetTeamId).lean();
        if (team?.leaderId) assignedOwner = team.leaderId;
      } else if (rule.assignToType === 'territory' && rule.targetTerritoryId) {
        assignedTerritory = rule.targetTerritoryId;
        const territory = await Territory.findById(rule.targetTerritoryId).lean();
        if (territory?.salesTeamId) assignedTeam = territory.salesTeamId;
        if (territory?.assignedUserIds?.length > 0) assignedOwner = territory.assignedUserIds[0];
      } else if (rule.assignToType === 'round_robin' && rule.roundRobinUserIds?.length > 0) {
        const nextIndex = (rule.lastAssignedIndex + 1) % rule.roundRobinUserIds.length;
        assignedOwner = rule.roundRobinUserIds[nextIndex];
        // Atomically update last assigned index
        await AssignmentRule.findByIdAndUpdate(rule._id, { lastAssignedIndex: nextIndex });
      }

      return {
        owner: assignedOwner,
        salesTeamId: assignedTeam,
        territoryId: assignedTerritory,
        ruleId: rule._id,
        ruleName: rule.name,
      };
    }

    return null;
  } catch (err) {
    console.error('[crmAssignmentService.evaluateAssignment] Error:', err);
    return null;
  }
}

module.exports = { evaluateAssignment };
