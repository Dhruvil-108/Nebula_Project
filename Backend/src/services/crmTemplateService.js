const { EmailTemplate } = require('../models/EmailTemplate');
const Activity = require('../models/Activity');
const { runWithTransaction } = require('../utils/transactionRunner');
const { createAuditLog } = require('../utils/audit');

/**
 * Safely resolves nested property values like "contact.fullName" or "deal.amount".
 */
function resolveValue(obj, path) {
  if (!obj || !path) return '';
  const parts = path.split('.');
  let current = obj;
  for (const part of parts) {
    if (current === null || current === undefined) return '';
    current = current[part];
  }
  return current !== undefined && current !== null ? String(current) : '';
}

/**
 * Renders merge fields in string using context data.
 * Supports syntax: {{entity.field}} e.g. {{contact.fullName}}, {{deal.amount}}
 */
function renderMergeFields(templateString = '', context = {}) {
  if (!templateString) return '';
  return templateString.replace(/\{\{\s*([a-zA-Z0-9_.]+)\s*\}\}/g, (_, path) => {
    return resolveValue(context, path);
  });
}

/**
 * Renders an EmailTemplate using supplied context.
 */
function renderEmailTemplate(template, context = {}) {
  const renderedSubject = renderMergeFields(template.subject, context);
  const renderedHtml = renderMergeFields(template.bodyHtml, context);
  const renderedText = renderMergeFields(template.bodyText || '', context);

  return {
    subject: renderedSubject,
    bodyHtml: renderedHtml,
    bodyText: renderedText,
  };
}

/**
 * Sends an email (simulated / logged) and automatically records an 'email' Activity.
 */
async function sendAndLogEmail({
  organizationId,
  userId,
  templateId = null,
  recipientEmail,
  subject,
  bodyHtml,
  relatedToType,
  relatedToId,
  context = {},
}) {
  return runWithTransaction(async (session) => {
    let finalSubject = subject;
    let finalBodyHtml = bodyHtml;

    if (templateId) {
      const template = await EmailTemplate.findOne({
        _id: templateId,
        organizationId,
        isDeleted: false,
      }).session(session);

      if (template) {
        const rendered = renderEmailTemplate(template, context);
        finalSubject = finalSubject || rendered.subject;
        finalBodyHtml = finalBodyHtml || rendered.bodyHtml;
      }
    } else {
      finalSubject = renderMergeFields(finalSubject, context);
      finalBodyHtml = renderMergeFields(finalBodyHtml, context);
    }

    if (!recipientEmail) {
      throw new Error('Recipient email is required to send and log email.');
    }
    if (!finalSubject) {
      throw new Error('Email subject is required.');
    }

    // Log the email as an Activity record on the entity timeline
    const activity = new Activity({
      organizationId,
      type: 'email',
      relatedToType: relatedToType || 'contact',
      relatedToId,
      content: finalBodyHtml,
      subject: finalSubject,
      recipientEmail,
      emailTemplateId: templateId || null,
      createdBy: userId,
    });

    await activity.save({ session });

    // Audit log
    createAuditLog({
      organizationId,
      actor: userId,
      action: 'email_sent',
      entity: relatedToType,
      entityId: relatedToId,
      metadata: { recipientEmail, subject: finalSubject, templateId },
    });

    return {
      success: true,
      activityId: activity._id,
      recipientEmail,
      subject: finalSubject,
      bodyHtml: finalBodyHtml,
      sentAt: activity.createdAt,
    };
  });
}

module.exports = {
  resolveValue,
  renderMergeFields,
  renderEmailTemplate,
  sendAndLogEmail,
};
