const mongoose = require('mongoose');
const { EmailTemplate, TEMPLATE_CATEGORIES } = require('../models/EmailTemplate');
const { FollowUpSequence } = require('../models/FollowUpSequence');
const { SequenceEnrollment } = require('../models/SequenceEnrollment');
const { sendAndLogEmail, renderEmailTemplate } = require('../services/crmTemplateService');
const { enrollEntityInSequence, advanceSequenceStep } = require('../services/crmSequenceService');
const { createAuditLog } = require('../utils/audit');

const scopedFilter = (req, base = {}) => ({
  organizationId: req.organizationId,
  ...base,
});

const escapeRegex = (string) => string.replace(/[/\-\\^$*+?.()|[\]{}]/g, '\\$&');

// ── Email Templates ──

const getEmailTemplates = async (req, res) => {
  try {
    const { category, search } = req.query;
    const filter = { isDeleted: false };
    if (category && TEMPLATE_CATEGORIES.includes(category)) filter.category = category;
    if (search && String(search).trim()) {
      const rx = new RegExp(escapeRegex(String(search).trim()), 'i');
      filter.$or = [{ name: rx }, { subject: rx }];
    }

    const templates = await EmailTemplate.find(scopedFilter(req, filter))
      .sort({ updatedAt: -1 })
      .lean();

    return res.json({ templates });
  } catch (err) {
    console.error('[crmTemplateSequenceController.getEmailTemplates] Error:', err);
    return res.status(500).json({ error: 'Failed to fetch email templates.' });
  }
};

const getEmailTemplate = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: 'Invalid template ID.' });
    }

    const template = await EmailTemplate.findOne(scopedFilter(req, { _id: id, isDeleted: false })).lean();
    if (!template) return res.status(404).json({ error: 'Template not found.' });

    return res.json(template);
  } catch (err) {
    console.error('[crmTemplateSequenceController.getEmailTemplate] Error:', err);
    return res.status(500).json({ error: 'Failed to fetch template.' });
  }
};

const createEmailTemplate = async (req, res) => {
  try {
    const { name, category, subject, bodyHtml, bodyText, mergeFields } = req.body;
    if (!name || !subject || !bodyHtml) {
      return res.status(400).json({ error: 'Name, subject, and bodyHtml are required.' });
    }

    const template = new EmailTemplate({
      organizationId: req.organizationId,
      name: String(name).trim(),
      category: category || 'general',
      subject: String(subject).trim(),
      bodyHtml,
      bodyText: bodyText || '',
      mergeFields: mergeFields || [
        'contact.fullName',
        'contact.email',
        'contact.phone',
        'deal.dealName',
        'deal.amount',
        'company.name',
        'user.fullName',
        'quote.quoteNumber',
      ],
      createdBy: req.user._id,
    });

    await template.save();

    createAuditLog({
      organizationId: req.organizationId,
      actor: req.user._id,
      action: 'email_template_created',
      entity: 'email_template',
      entityId: template._id,
      metadata: { name: template.name, category: template.category },
      ip: req.ip,
    });

    return res.status(201).json({ message: 'Template created successfully.', template });
  } catch (err) {
    console.error('[crmTemplateSequenceController.createEmailTemplate] Error:', err);
    return res.status(500).json({ error: err.message || 'Failed to create template.' });
  }
};

const updateEmailTemplate = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: 'Invalid template ID.' });
    }

    const template = await EmailTemplate.findOne(scopedFilter(req, { _id: id, isDeleted: false }));
    if (!template) return res.status(404).json({ error: 'Template not found.' });

    const allowed = ['name', 'category', 'subject', 'bodyHtml', 'bodyText', 'mergeFields', 'isActive'];
    for (const key of allowed) {
      if (req.body[key] !== undefined) template[key] = req.body[key];
    }

    await template.save();
    return res.json({ message: 'Template updated successfully.', template });
  } catch (err) {
    console.error('[crmTemplateSequenceController.updateEmailTemplate] Error:', err);
    return res.status(500).json({ error: err.message || 'Failed to update template.' });
  }
};

const deleteEmailTemplate = async (req, res) => {
  try {
    const { id } = req.params;
    const template = await EmailTemplate.findOne(scopedFilter(req, { _id: id, isDeleted: false }));
    if (!template) return res.status(404).json({ error: 'Template not found.' });

    template.isDeleted = true;
    template.deletedAt = new Date();
    await template.save();

    return res.json({ message: 'Template deleted successfully.' });
  } catch (err) {
    console.error('[crmTemplateSequenceController.deleteEmailTemplate] Error:', err);
    return res.status(500).json({ error: 'Failed to delete template.' });
  }
};

const sendTemplatedEmail = async (req, res) => {
  try {
    const { templateId, recipientEmail, subject, bodyHtml, relatedToType, relatedToId, context } = req.body;

    const result = await sendAndLogEmail({
      organizationId: req.organizationId,
      userId: req.user._id,
      templateId,
      recipientEmail,
      subject,
      bodyHtml,
      relatedToType,
      relatedToId,
      context,
    });

    return res.json({ message: 'Email dispatched and logged to activity timeline.', result });
  } catch (err) {
    console.error('[crmTemplateSequenceController.sendTemplatedEmail] Error:', err);
    return res.status(500).json({ error: err.message || 'Failed to dispatch email.' });
  }
};

// ── Follow-Up Sequences ──

const getSequences = async (req, res) => {
  try {
    const { targetEntityType, search } = req.query;
    const filter = { isDeleted: false };
    if (targetEntityType) filter.targetEntityType = targetEntityType;
    if (search && String(search).trim()) {
      const rx = new RegExp(escapeRegex(String(search).trim()), 'i');
      filter.name = rx;
    }

    const sequences = await FollowUpSequence.find(scopedFilter(req, filter))
      .populate('steps.templateId', 'name subject')
      .sort({ updatedAt: -1 })
      .lean();

    return res.json({ sequences });
  } catch (err) {
    console.error('[crmTemplateSequenceController.getSequences] Error:', err);
    return res.status(500).json({ error: 'Failed to fetch sequences.' });
  }
};

const createSequence = async (req, res) => {
  try {
    const { name, description, targetEntityType, triggerType, steps } = req.body;
    if (!name || !targetEntityType) {
      return res.status(400).json({ error: 'Sequence name and targetEntityType are required.' });
    }

    const sequence = new FollowUpSequence({
      organizationId: req.organizationId,
      name: String(name).trim(),
      description: description || '',
      targetEntityType,
      triggerType: triggerType || 'manual',
      steps: steps || [],
      createdBy: req.user._id,
    });

    await sequence.save();
    return res.status(201).json({ message: 'Sequence created successfully.', sequence });
  } catch (err) {
    console.error('[crmTemplateSequenceController.createSequence] Error:', err);
    return res.status(500).json({ error: err.message || 'Failed to create sequence.' });
  }
};

const updateSequence = async (req, res) => {
  try {
    const { id } = req.params;
    const sequence = await FollowUpSequence.findOne(scopedFilter(req, { _id: id, isDeleted: false }));
    if (!sequence) return res.status(404).json({ error: 'Sequence not found.' });

    const allowed = ['name', 'description', 'targetEntityType', 'triggerType', 'steps', 'isActive'];
    for (const key of allowed) {
      if (req.body[key] !== undefined) sequence[key] = req.body[key];
    }

    await sequence.save();
    return res.json({ message: 'Sequence updated successfully.', sequence });
  } catch (err) {
    console.error('[crmTemplateSequenceController.updateSequence] Error:', err);
    return res.status(500).json({ error: err.message || 'Failed to update sequence.' });
  }
};

const deleteSequence = async (req, res) => {
  try {
    const { id } = req.params;
    const sequence = await FollowUpSequence.findOne(scopedFilter(req, { _id: id, isDeleted: false }));
    if (!sequence) return res.status(404).json({ error: 'Sequence not found.' });

    sequence.isDeleted = true;
    sequence.deletedAt = new Date();
    await sequence.save();

    return res.json({ message: 'Sequence deleted successfully.' });
  } catch (err) {
    console.error('[crmTemplateSequenceController.deleteSequence] Error:', err);
    return res.status(500).json({ error: 'Failed to delete sequence.' });
  }
};

const enrollEntity = async (req, res) => {
  try {
    const { sequenceId, targetEntityType, targetEntityId } = req.body;
    if (!sequenceId || !targetEntityType || !targetEntityId) {
      return res.status(400).json({ error: 'sequenceId, targetEntityType, and targetEntityId are required.' });
    }

    const enrollment = await enrollEntityInSequence({
      organizationId: req.organizationId,
      sequenceId,
      targetEntityType,
      targetEntityId,
      userId: req.user._id,
    });

    return res.status(201).json({ message: 'Entity successfully enrolled in sequence.', enrollment });
  } catch (err) {
    console.error('[crmTemplateSequenceController.enrollEntity] Error:', err);
    return res.status(500).json({ error: err.message || 'Failed to enroll in sequence.' });
  }
};

const advanceSequence = async (req, res) => {
  try {
    const { enrollmentId } = req.params;
    const enrollment = await advanceSequenceStep(enrollmentId, req.organizationId);
    return res.json({ message: 'Sequence step executed.', enrollment });
  } catch (err) {
    console.error('[crmTemplateSequenceController.advanceSequence] Error:', err);
    return res.status(500).json({ error: err.message || 'Failed to advance sequence step.' });
  }
};

module.exports = {
  getEmailTemplates,
  getEmailTemplate,
  createEmailTemplate,
  updateEmailTemplate,
  deleteEmailTemplate,
  sendTemplatedEmail,
  getSequences,
  createSequence,
  updateSequence,
  deleteSequence,
  enrollEntity,
  advanceSequence,
};
