const { Ticket, SLA_CONFIG } = require('../models/Ticket');
const { CrmNotification } = require('../models/CrmNotification');
const counterService = require('./counterService');
const { runWithTransaction } = require('../utils/transactionRunner');
const { triggerWorkflowExecution } = require('./crmWorkflowService');

/**
 * Generate sequential ticket number TICK-YYYY-NNNN
 */
async function generateTicketNumber(organizationId) {
  const year = new Date().getFullYear();
  let count = 1;
  try {
    const seq = await counterService.getNextSequence(organizationId, 'ticket');
    count = seq;
  } catch (_) {
    count = Math.floor(1000 + Math.random() * 9000);
  }
  return `TICK-${year}-${String(count).padStart(4, '0')}`;
}

/**
 * Create a new support ticket with automatic SLA timers based on priority.
 */
async function createTicket(ticketData, userId, organizationId) {
  return runWithTransaction(async (session) => {
    const ticketNumber = await generateTicketNumber(organizationId);
    const priority = ticketData.priority || 'medium';
    const config = SLA_CONFIG[priority] || SLA_CONFIG.medium;

    const now = new Date();
    const firstResponseDueAt = new Date(now.getTime() + config.firstResponseHours * 60 * 60 * 1000);
    const slaDueAt = new Date(now.getTime() + config.resolutionHours * 60 * 60 * 1000);

    const ticket = new Ticket({
      organizationId,
      ticketNumber,
      title: ticketData.title,
      description: ticketData.description,
      companyId: ticketData.companyId || null,
      contactId: ticketData.contactId || null,
      dealId: ticketData.dealId || null,
      assignedTo: ticketData.assignedTo || null,
      priority,
      status: ticketData.status || 'new',
      category: ticketData.category || 'technical',
      firstResponseDueAt,
      slaDueAt,
      slaBreached: false,
      attachments: ticketData.attachments || [],
      messages: ticketData.initialMessage
        ? [
            {
              senderId: userId,
              senderName: ticketData.senderName || 'Customer Support',
              senderType: 'agent',
              content: ticketData.initialMessage,
              isInternalNote: false,
              createdAt: now,
            },
          ]
        : [],
      tags: ticketData.tags || [],
      createdBy: userId,
    });

    await ticket.save({ session });

    // Notify assigned user if specified
    if (ticket.assignedTo) {
      const notif = new CrmNotification({
        organizationId,
        userId: ticket.assignedTo,
        title: `Ticket Assigned: ${ticket.ticketNumber}`,
        message: `You were assigned ticket "${ticket.title}" (${ticket.priority.toUpperCase()} priority).`,
        type: 'ticket_assigned',
        entityType: 'ticket',
        entityId: ticket._id,
        linkUrl: `/dashboard/crm/tickets`,
      });
      await notif.save({ session });
    }

    return ticket;
  }).then(async (createdTicket) => {
    // Non-blocking trigger of workflow engine for new ticket
    try {
      await triggerWorkflowExecution(organizationId, 'record_created', 'ticket', createdTicket);
    } catch (e) {
      console.warn('[crmTicketService] Workflow trigger warning:', e.message);
    }
    return createdTicket;
  });
}

/**
 * Adds a message or internal note to a ticket thread.
 */
async function addTicketMessage(ticketId, messageData, userId, organizationId) {
  return runWithTransaction(async (session) => {
    const ticket = await Ticket.findOne({
      _id: ticketId,
      organizationId,
      isDeleted: false,
    }).session(session);

    if (!ticket) throw new Error('Ticket not found.');

    const now = new Date();
    // Track first response timestamp if responding agent
    if (!ticket.firstResponseAt && messageData.senderType !== 'customer') {
      ticket.firstResponseAt = now;
    }

    // Auto-advance new status to in_progress
    if (ticket.status === 'new') {
      ticket.status = 'in_progress';
    }

    ticket.messages.push({
      senderId: userId,
      senderName: messageData.senderName || 'Support Agent',
      senderType: messageData.senderType || 'agent',
      content: messageData.content,
      isInternalNote: !!messageData.isInternalNote,
      createdAt: now,
    });

    await ticket.save({ session });
    return ticket;
  });
}

/**
 * Updates a ticket's status, priority, or assigned agent.
 */
async function updateTicket(ticketId, updateData, userId, organizationId) {
  let previousDoc = null;

  const updatedTicket = await runWithTransaction(async (session) => {
    const ticket = await Ticket.findOne({
      _id: ticketId,
      organizationId,
      isDeleted: false,
    }).session(session);

    if (!ticket) throw new Error('Ticket not found.');
    previousDoc = ticket.toObject();

    if (updateData.status && updateData.status !== ticket.status) {
      ticket.status = updateData.status;
      if (updateData.status === 'resolved' || updateData.status === 'closed') {
        if (!ticket.resolvedAt) ticket.resolvedAt = new Date();
      }
    }

    if (updateData.priority && updateData.priority !== ticket.priority) {
      ticket.priority = updateData.priority;
      const config = SLA_CONFIG[ticket.priority] || SLA_CONFIG.medium;
      // Recompute SLA target if priority changes
      ticket.slaDueAt = new Date(ticket.createdAt.getTime() + config.resolutionHours * 60 * 60 * 1000);
      if (new Date() < ticket.slaDueAt) {
        ticket.slaBreached = false;
      }
    }

    if (updateData.assignedTo !== undefined) ticket.assignedTo = updateData.assignedTo || null;
    if (updateData.category) ticket.category = updateData.category;
    if (updateData.title) ticket.title = updateData.title;
    if (updateData.description) ticket.description = updateData.description;
    if (updateData.tags) ticket.tags = updateData.tags;

    await ticket.save({ session });
    return ticket;
  });

  // Evaluate stage_changed or record_updated workflows
  try {
    const eventType = updateData.status ? 'stage_changed' : 'record_updated';
    await triggerWorkflowExecution(organizationId, eventType, 'ticket', updatedTicket, previousDoc);
  } catch (e) {
    console.warn('[crmTicketService] Workflow trigger error:', e.message);
  }

  return updatedTicket;
}

/**
 * Appends document attachments to a ticket.
 */
async function addTicketAttachment(ticketId, attachment, userId, organizationId) {
  return runWithTransaction(async (session) => {
    const ticket = await Ticket.findOne({
      _id: ticketId,
      organizationId,
      isDeleted: false,
    }).session(session);

    if (!ticket) throw new Error('Ticket not found.');

    ticket.attachments.push({
      fileName: attachment.fileName,
      fileUrl: attachment.fileUrl,
      fileSize: attachment.fileSize || 0,
      fileType: attachment.fileType || '',
      uploadedAt: new Date(),
      uploadedBy: userId,
    });

    await ticket.save({ session });
    return ticket;
  });
}

module.exports = {
  generateTicketNumber,
  createTicket,
  addTicketMessage,
  updateTicket,
  addTicketAttachment,
};
