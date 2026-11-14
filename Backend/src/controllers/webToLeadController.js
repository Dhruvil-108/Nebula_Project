const mongoose = require('mongoose');
const crypto = require('crypto');
const Organization = require('../models/Organization');
const Lead = require('../models/Lead');
const Activity = require('../models/Activity');
const { evaluateAssignment } = require('../services/crmAssignmentService');

const getWebToLeadSecret = () => process.env.WEB_TO_LEAD_SECRET || process.env.JWT_SECRET;

const createWebToLeadToken = (orgId) => {
  const secret = getWebToLeadSecret();
  if (!secret) {
    throw new Error('WEB_TO_LEAD_SECRET or JWT_SECRET must be configured.');
  }

  return crypto.createHmac('sha256', secret).update(`web-to-lead:${orgId}`).digest('hex');
};

const tokenMatchesOrganization = (orgId, token) => {
  if (typeof token !== 'string' || !/^[a-f0-9]{64}$/i.test(token)) return false;

  const expected = createWebToLeadToken(orgId);
  return crypto.timingSafeEqual(Buffer.from(token, 'hex'), Buffer.from(expected, 'hex'));
};

/**
 * Returns the tenant-scoped capability used by an externally hosted web form.
 * This endpoint is protected by the normal CRM settings permission.
 */
const getWebToLeadToken = async (req, res) => {
  try {
    return res.json({ token: createWebToLeadToken(req.organizationId) });
  } catch (err) {
    console.error('[webToLeadController.getWebToLeadToken] Error:', err);
    return res.status(500).json({ error: 'Web-to-lead integration is not configured.' });
  }
};

/**
 * Public Web-to-Lead endpoint with honeypot spam protection.
 * POST /api/crm/public/web-to-lead/:orgId
 */
const submitWebToLead = async (req, res) => {
  try {
    const { orgId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(orgId)) {
      return res.status(400).json({ error: 'Invalid organization identifier.' });
    }

    let authorized = false;
    try {
      authorized = tokenMatchesOrganization(orgId, req.get('x-web-to-lead-token') || req.body?.webToLeadToken);
    } catch (err) {
      console.error('[webToLeadController.submitWebToLead] Token verification unavailable:', err);
      return res.status(503).json({ error: 'Web-to-lead integration is not configured.' });
    }

    if (!authorized) {
      return res.status(403).json({ error: 'Invalid web-to-lead integration token.' });
    }

    const org = await Organization.findById(orgId).lean();
    if (!org) {
      return res.status(404).json({ error: 'Organization not found.' });
    }

    const {
      leadName,
      firstName,
      lastName,
      first_name,
      last_name,
      email,
      phone,
      company,
      industry,
      notes,
      campaignId,
      // Honeypot spam field: hidden in real HTML form, should always be empty
      website_url_hp,
      hp_field,
    } = req.body;

    // Spam Honeypot Check: if bot filled hidden field, silently return success without saving
    if (website_url_hp || hp_field) {
      console.warn(`[webToLead] Spam submission detected for org ${orgId}. Discarding silently.`);
      return res.status(200).json({ success: true, message: 'Thank you for your interest.' });
    }

    const resolvedName = (
      leadName ||
      (firstName ? `${firstName} ${lastName || ''}`.trim() : '') ||
      (first_name ? `${first_name} ${last_name || ''}`.trim() : '')
    );

    if (!resolvedName) {
      return res.status(400).json({ error: 'Full name is required.' });
    }

    // Auto-assignment engine
    let assignedOwner = null;
    let assignedTeam = null;
    let assignedTerritory = null;

    const assignment = await evaluateAssignment(org._id, 'lead', {
      source: 'website',
      industry: industry || '',
    });

    if (assignment) {
      if (assignment.owner) assignedOwner = assignment.owner;
      if (assignment.salesTeamId) assignedTeam = assignment.salesTeamId;
      if (assignment.territoryId) assignedTerritory = assignment.territoryId;
    }

    const lead = await Lead.create({
      organizationId: org._id,
      leadName: resolvedName,
      company: company ? String(company).trim() : '',
      email: email ? String(email).trim().toLowerCase() : '',
      phone: phone ? String(phone).trim() : '',
      source: 'website',
      industry: industry ? String(industry).trim() : '',
      status: 'new',
      owner: assignedOwner,
      salesTeamId: assignedTeam,
      territoryId: assignedTerritory,
      campaignId: campaignId && mongoose.Types.ObjectId.isValid(campaignId) ? campaignId : null,
      notes: notes ? `[Web Form Submission]\n${String(notes).trim()}` : '[Web Form Submission]',
    });

    // Create activity timeline entry
    await Activity.create({
      organizationId: org._id,
      type: 'note',
      relatedToType: 'lead',
      relatedToId: lead._id,
      content: `Lead created via Public Web-to-Lead form${assignment?.ruleName ? ` (Auto-assigned via rule "${assignment.ruleName}")` : ''}.`,
      createdBy: assignedOwner || null,
    });

    return res.status(201).json({
      success: true,
      message: 'Thank you! Your information has been received.',
      leadId: lead._id,
    });
  } catch (err) {
    console.error('[webToLeadController.submitWebToLead] Error:', err);
    return res.status(500).json({ error: 'Failed to process lead submission.' });
  }
};

module.exports = { submitWebToLead, getWebToLeadToken };
