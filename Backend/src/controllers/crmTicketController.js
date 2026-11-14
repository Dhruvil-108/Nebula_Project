const mongoose = require('mongoose');
const { Ticket, TICKET_PRIORITIES, TICKET_STATUSES, TICKET_CATEGORIES } = require('../models/Ticket');
const {
  createTicket,
  updateTicket,
  addTicketMessage,
  addTicketAttachment,
} = require('../services/crmTicketService');
const { checkAndFlagTicketSlas } = require('../services/crmSlaEscalationService');
const { createAuditLog } = require('../utils/audit');

const scopedFilter = (req, base = {}) => ({
  organizationId: req.organizationId,
  ...base,
});

const escapeRegex = (string) => string.replace(/[/\-\\^$*+?.()|[\]{}]/g, '\\$&');

const getTickets = async (req, res) => {
  try {
    const { status, priority, category, companyId, assignedTo, search, page = 1, limit = 50 } = req.query;
    const filter = { isDeleted: false };

    if (status && TICKET_STATUSES.includes(status)) filter.status = status;
    if (priority && TICKET_PRIORITIES.includes(priority)) filter.priority = priority;
    if (category && TICKET_CATEGORIES.includes(category)) filter.category = category;
    if (companyId && mongoose.Types.ObjectId.isValid(companyId)) filter.companyId = companyId;
    if (assignedTo && mongoose.Types.ObjectId.isValid(assignedTo)) filter.assignedTo = assignedTo;

    if (search && String(search).trim()) {
      const rx = new RegExp(escapeRegex(String(search).trim()), 'i');
      filter.$or = [{ ticketNumber: rx }, { title: rx }];
    }

    // Auto-evaluate SLA breaches dynamically before querying
    await checkAndFlagTicketSlas(req.organizationId);

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 50));
    const skip = (pageNum - 1) * limitNum;

    const [tickets, total] = await Promise.all([
      Ticket.find(scopedFilter(req, filter))
        .populate('companyId', 'name industry')
        .populate('contactId', 'fullName email phone')
        .populate('assignedTo', 'fullName email avatar')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum)
        .lean(),
      Ticket.countDocuments(scopedFilter(req, filter)),
    ]);

    return res.json({
      tickets,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum),
      },
    });
  } catch (err) {
    console.error('[crmTicketController.getTickets] Error:', err);
    return res.status(500).json({ error: 'Failed to fetch tickets.' });
  }
};

const getTicket = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: 'Invalid ticket ID.' });
    }

    const ticket = await Ticket.findOne(scopedFilter(req, { _id: id, isDeleted: false }))
      .populate('companyId', 'name industry phone website')
      .populate('contactId', 'fullName email phone')
      .populate('dealId', 'dealName amount stage')
      .populate('assignedTo', 'fullName email avatar')
      .populate('createdBy', 'fullName email')
      .populate('messages.senderId', 'fullName email avatar')
      .populate('attachments.uploadedBy', 'fullName email')
      .lean();

    if (!ticket) return res.status(404).json({ error: 'Ticket not found.' });

    return res.json(ticket);
  } catch (err) {
    console.error('[crmTicketController.getTicket] Error:', err);
    return res.status(500).json({ error: 'Failed to fetch ticket.' });
  }
};

const createTicketEndpoint = async (req, res) => {
  try {
    const { title, description } = req.body;
    if (!title || !description) {
      return res.status(400).json({ error: 'Title and description are required.' });
    }

    const ticket = await createTicket(req.body, req.user._id, req.organizationId);

    createAuditLog({
      organizationId: req.organizationId,
      actor: req.user._id,
      action: 'ticket_created',
      entity: 'ticket',
      entityId: ticket._id,
      metadata: { ticketNumber: ticket.ticketNumber, priority: ticket.priority },
      ip: req.ip,
    });

    return res.status(201).json({
      message: `Ticket ${ticket.ticketNumber} created successfully.`,
      ticket,
    });
  } catch (err) {
    console.error('[crmTicketController.createTicketEndpoint] Error:', err);
    return res.status(500).json({ error: err.message || 'Failed to create ticket.' });
  }
};

const updateTicketEndpoint = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: 'Invalid ticket ID.' });
    }

    const ticket = await updateTicket(id, req.body, req.user._id, req.organizationId);

    createAuditLog({
      organizationId: req.organizationId,
      actor: req.user._id,
      action: 'ticket_updated',
      entity: 'ticket',
      entityId: id,
      metadata: req.body,
      ip: req.ip,
    });

    return res.json({ message: 'Ticket updated successfully.', ticket });
  } catch (err) {
    console.error('[crmTicketController.updateTicketEndpoint] Error:', err);
    return res.status(500).json({ error: err.message || 'Failed to update ticket.' });
  }
};

const addMessageEndpoint = async (req, res) => {
  try {
    const { id } = req.params;
    const { content, isInternalNote } = req.body;
    if (!content) return res.status(400).json({ error: 'Message content is required.' });

    const ticket = await addTicketMessage(
      id,
      {
        content,
        isInternalNote,
        senderName: req.user.fullName || 'Support Agent',
        senderType: 'agent',
      },
      req.user._id,
      req.organizationId
    );

    return res.json({ message: 'Message added to ticket thread.', ticket });
  } catch (err) {
    console.error('[crmTicketController.addMessageEndpoint] Error:', err);
    return res.status(500).json({ error: err.message || 'Failed to add message.' });
  }
};

const addAttachmentEndpoint = async (req, res) => {
  try {
    const { id } = req.params;
    const { fileName, fileUrl, fileSize, fileType } = req.body;
    if (!fileName || !fileUrl) {
      return res.status(400).json({ error: 'fileName and fileUrl are required.' });
    }

    const ticket = await addTicketAttachment(
      id,
      { fileName, fileUrl, fileSize, fileType },
      req.user._id,
      req.organizationId
    );

    return res.json({ message: 'Attachment uploaded to ticket.', ticket });
  } catch (err) {
    console.error('[crmTicketController.addAttachmentEndpoint] Error:', err);
    return res.status(500).json({ error: err.message || 'Failed to upload attachment.' });
  }
};

module.exports = {
  getTickets,
  getTicket,
  createTicketEndpoint,
  updateTicketEndpoint,
  addMessageEndpoint,
  addAttachmentEndpoint,
};
