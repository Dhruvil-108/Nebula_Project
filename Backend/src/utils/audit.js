const AuditLog = require('../models/AuditLog');

/**
 * Fire-and-forget audit log writer.
 * Accepts either:
 *   createAuditLog({ organizationId, actor, action, entity, entityId, metadata, ip })
 * or:
 *   createAuditLog(req, { action, entity, entityType, entityId, details, metadata })
 *
 * This NEVER blocks or rejects the request — audit failures are logged to console only.
 */
const createAuditLog = (firstArg, secondArg) => {
  let params = {};
  if (secondArg && typeof secondArg === 'object') {
    // Called as createAuditLog(req, options)
    const req = firstArg;
    const opts = secondArg;
    params = {
      organizationId: opts.organizationId || req?.organizationId || null,
      actor: opts.actor || req?.user?._id || null,
      action: opts.action || 'unknown_action',
      entity: opts.entity || opts.entityType || 'CRM',
      entityId: opts.entityId || null,
      metadata: opts.metadata || opts.details || {},
      ip: opts.ip || req?.ip || null,
    };
  } else if (firstArg && typeof firstArg === 'object') {
    // Called as createAuditLog(options)
    const opts = firstArg;
    params = {
      organizationId: opts.organizationId || null,
      actor: opts.actor || null,
      action: opts.action || 'unknown_action',
      entity: opts.entity || opts.entityType || 'CRM',
      entityId: opts.entityId || null,
      metadata: opts.metadata || opts.details || {},
      ip: opts.ip || null,
    };
  } else {
    return;
  }

  AuditLog.create(params).catch((err) => {
    // Audit failures must never surface to users
    console.error('[AuditLog] Failed to write audit entry:', err.message);
  });
};

module.exports = { createAuditLog };
