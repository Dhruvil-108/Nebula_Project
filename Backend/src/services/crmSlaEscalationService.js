const Activity = require('../models/Activity');
const { Ticket } = require('../models/Ticket');
const Company = require('../models/Company');
const Deal = require('../models/Deal');
const { Invoice } = require('../models/Invoice');
const { Contract } = require('../models/Contract');
const { CrmNotification } = require('../models/CrmNotification');
const { runWithTransaction } = require('../utils/transactionRunner');

/**
 * Checks and escalates overdue tasks across the organization.
 */
async function checkAndEscalateOverdueTasks(organizationId) {
  const now = new Date();

  // Find tasks that passed dueDate and are not yet completed or flagged overdue
  const overdueTasks = await Activity.find({
    organizationId,
    type: 'task',
    completedAt: null,
    dueDate: { $lt: now },
    isOverdue: false,
  });

  const escalated = [];

  for (const task of overdueTasks) {
    task.isOverdue = true;
    task.priority = 'urgent';
    task.escalatedAt = now;
    await task.save();

    // Create escalation notification
    if (task.assignedTo) {
      await CrmNotification.create({
        organizationId,
        userId: task.assignedTo,
        title: 'Task Escalated: Overdue Milestone',
        message: `Task "${task.content.slice(0, 80)}" has passed its SLA deadline and was elevated to Urgent.`,
        type: 'escalation',
        entityType: task.relatedToType,
        entityId: task.relatedToId,
      });
    }

    escalated.push(task._id);
  }

  return { escalatedCount: escalated.length, taskIds: escalated };
}

/**
 * Checks and flags tickets that have exceeded their SLA resolution deadline.
 */
async function checkAndFlagTicketSlas(organizationId) {
  const now = new Date();

  const breachedTickets = await Ticket.find({
    organizationId,
    status: { $nin: ['resolved', 'closed'] },
    slaDueAt: { $lt: now },
    slaBreached: false,
    isDeleted: false,
  });

  const updatedTickets = [];

  for (const ticket of breachedTickets) {
    ticket.slaBreached = true;
    await ticket.save();

    if (ticket.assignedTo) {
      await CrmNotification.create({
        organizationId,
        userId: ticket.assignedTo,
        title: `SLA Breached: Ticket ${ticket.ticketNumber}`,
        message: `Ticket "${ticket.title}" has breached resolution SLA. Immediate customer escalation required.`,
        type: 'sla_warning',
        entityType: 'ticket',
        entityId: ticket._id,
      });
    }

    updatedTickets.push(ticket._id);
  }

  return { breachedCount: updatedTickets.length, ticketIds: updatedTickets };
}

/**
 * Calculates a comprehensive composite health score (0 - 100) for a Company / Account.
 *
 * Scoring Formula:
 * - Payment Regularity (40 pts): 40 pts base, minus 15 per overdue invoice
 * - Support Ticket Stability (30 pts): 30 pts base, minus 10 per breached ticket, minus 5 per active ticket
 * - Relationship & Commercial Vitality (30 pts): Won deals (+15), active contract (+15)
 */
async function calculateAccountHealthScore(organizationId, companyId) {
  const [invoices, tickets, deals, contracts] = await Promise.all([
    Invoice.find({ organizationId, companyId, isDeleted: false }),
    Ticket.find({ organizationId, companyId, isDeleted: false }),
    Deal.find({ organizationId, companyId, isDeleted: false }),
    Contract.find({ organizationId, companyId, isDeleted: false, status: 'active' }),
  ]);

  // 1. Payment Regularity (Max 40)
  const overdueInvoices = invoices.filter((i) => i.status === 'overdue');
  const paymentScore = Math.max(0, 40 - overdueInvoices.length * 15);

  // 2. Support Stability (Max 30)
  const openTickets = tickets.filter((t) => t.status !== 'resolved' && t.status !== 'closed');
  const breachedTickets = tickets.filter((t) => t.slaBreached);
  const supportScore = Math.max(0, 30 - breachedTickets.length * 10 - openTickets.length * 5);

  // 3. Commercial Vitality (Max 30)
  const wonDeals = deals.filter((d) => d.stage === 'won');
  const hasWonDeal = wonDeals.length > 0;
  const hasActiveContract = contracts.length > 0;
  const commercialScore = (hasWonDeal ? 15 : 0) + (hasActiveContract ? 15 : 0);

  const totalScore = Math.min(100, Math.max(0, paymentScore + supportScore + commercialScore));

  let healthStatus = 'healthy';
  if (totalScore < 40) {
    healthStatus = 'critical';
  } else if (totalScore < 60) {
    healthStatus = 'at_risk';
  } else if (totalScore < 80) {
    healthStatus = 'neutral';
  } else {
    healthStatus = 'healthy';
  }

  // Persist to Company document
  await Company.updateOne(
    { _id: companyId, organizationId },
    { $set: { healthScore: totalScore, healthStatus } }
  );

  return {
    healthScore: totalScore,
    healthStatus,
    breakdown: {
      paymentScore: { score: paymentScore, max: 40, overdueInvoices: overdueInvoices.length },
      supportScore: { score: supportScore, max: 30, openTickets: openTickets.length, breachedTickets: breachedTickets.length },
      commercialScore: { score: commercialScore, max: 30, wonDeals: wonDeals.length, activeContracts: contracts.length },
    },
  };
}

module.exports = {
  checkAndEscalateOverdueTasks,
  checkAndFlagTicketSlas,
  calculateAccountHealthScore,
};
