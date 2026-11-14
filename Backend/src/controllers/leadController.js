const mongoose = require('mongoose');
const Lead = require('../models/Lead');
const Company = require('../models/Company');
const Contact = require('../models/Contact');
const Deal = require('../models/Deal');
const Activity = require('../models/Activity');
const Campaign = require('../models/Campaign');
const SalesTeam = require('../models/SalesTeam');
const Territory = require('../models/Territory');
const { scopedFilter } = require('../middleware/tenant');
const { LEAD_STATUSES, LEAD_SOURCES } = require('../models/Lead');
const { createAuditLog } = require('../utils/audit');
const { evaluateAssignment } = require('../services/crmAssignmentService');

const OWNER_FIELDS = 'fullName email role';

// ─────────────────────────────────────────────────────────
// Shared pipeline helpers
// ─────────────────────────────────────────────────────────
const escapeRegex = (str) => String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const buildActivityTimeline = async (organizationId, relatedToType, relatedToId) => {
  return Activity.find({ organizationId, relatedToType, relatedToId })
    .populate('createdBy', OWNER_FIELDS)
    .sort({ createdAt: -1 })
    .limit(100)
    .lean();
};

// ─────────────────────────────────────────────────────────
// GET /api/v1/crm/leads
// ─────────────────────────────────────────────────────────
const getLeads = async (req, res) => {
  try {
    const { status, owner, source, campaignId, search } = req.query;
    const extra = { isDeleted: false };

    if (status && LEAD_STATUSES.includes(status)) extra.status = status;
    if (owner) {
      if (!mongoose.Types.ObjectId.isValid(owner)) {
        return res.status(400).json({ error: 'Invalid owner id.' });
      }
      extra.owner = owner;
    }
    if (campaignId && mongoose.Types.ObjectId.isValid(campaignId)) {
      extra.campaignId = campaignId;
    }
    if (source && LEAD_SOURCES.includes(source)) {
      extra.source = source;
    }
    if (search && String(search).trim()) {
      const rx = new RegExp(escapeRegex(String(search).trim()), 'i');
      extra.$or = [{ leadName: rx }, { company: rx }, { email: rx }];
    }

    const leads = await Lead.find(scopedFilter(req, extra))
      .populate('owner', OWNER_FIELDS)
      .populate('campaignId', 'name type status')
      .populate('salesTeamId', 'name')
      .populate('territoryId', 'name')
      .sort({ createdAt: -1 })
      .limit(500)
      .lean();

    return res.json(leads);
  } catch (err) {
    console.error('[leadController.getLeads] Error:', err);
    return res.status(500).json({ error: 'Failed to retrieve leads.' });
  }
};

// ─────────────────────────────────────────────────────────
// POST /api/v1/crm/leads
// ─────────────────────────────────────────────────────────
const createLead = async (req, res) => {
  try {
    const {
      leadName,
      company,
      email,
      phone,
      source,
      industry,
      status,
      owner,
      notes,
      tags,
      customFields,
      campaignId,
      salesTeamId,
      territoryId,
    } = req.body;

    if (!leadName || !String(leadName).trim()) {
      return res.status(400).json({ error: 'Lead name is required.' });
    }

    let finalOwner = owner || null;
    let finalTeam = salesTeamId || null;
    let finalTerritory = territoryId || null;

    // Run auto-assignment if owner not explicitly provided
    if (!finalOwner) {
      const assigned = await evaluateAssignment(req.organizationId, 'lead', {
        source: source || 'other',
        industry: industry || '',
      });
      if (assigned) {
        if (assigned.owner) finalOwner = assigned.owner;
        if (assigned.salesTeamId) finalTeam = assigned.salesTeamId;
        if (assigned.territoryId) finalTerritory = assigned.territoryId;
      } else {
        finalOwner = req.user._id;
      }
    }

    const lead = await Lead.create({
      organizationId: req.organizationId,
      leadName: String(leadName).trim(),
      company: company ? String(company).trim() : '',
      email: email ? String(email).trim().toLowerCase() : '',
      phone: phone ? String(phone).trim() : '',
      source: source && LEAD_SOURCES.includes(source) ? source : 'other',
      industry: industry ? String(industry).trim() : '',
      status: status && LEAD_STATUSES.includes(status) ? status : 'new',
      owner: finalOwner,
      salesTeamId: finalTeam,
      territoryId: finalTerritory,
      campaignId: campaignId && mongoose.Types.ObjectId.isValid(campaignId) ? campaignId : null,
      notes: notes ? String(notes).trim() : '',
      tags: Array.isArray(tags) ? tags : [],
      customFields: customFields && typeof customFields === 'object' ? customFields : {},
    });

    createAuditLog(req, {
      action: 'crm_lead_create',
      entityId: lead._id,
      entityType: 'Lead',
      details: { leadName: lead.leadName, source: lead.source, owner: finalOwner },
    });

    const populated = await Lead.findById(lead._id)
      .populate('owner', OWNER_FIELDS)
      .populate('campaignId', 'name type')
      .lean();
    return res.status(201).json(populated);
  } catch (err) {
    console.error('[leadController.createLead] Error:', err);
    return res.status(500).json({ error: 'Failed to create lead.' });
  }
};

// ─────────────────────────────────────────────────────────
// GET /api/v1/crm/leads/:id — detail + activity timeline
// ─────────────────────────────────────────────────────────
const getLeadById = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: 'Invalid lead id.' });
    }

    const lead = await Lead.findOne(scopedFilter(req, { _id: id, isDeleted: false }))
      .populate('owner', OWNER_FIELDS)
      .populate('campaignId', 'name type status')
      .populate('convertedDealId', 'dealName amount stage')
      .populate('convertedContactId', 'fullName email phone')
      .lean();

    if (!lead) {
      return res.status(404).json({ error: 'Lead not found.' });
    }

    const activities = await buildActivityTimeline(req.organizationId, 'lead', lead._id);

    return res.json({ ...lead, activities });
  } catch (err) {
    console.error('[leadController.getLeadById] Error:', err);
    return res.status(500).json({ error: 'Failed to retrieve lead.' });
  }
};

// ─────────────────────────────────────────────────────────
// PATCH /api/v1/crm/leads/:id
// ─────────────────────────────────────────────────────────
const updateLead = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: 'Invalid lead id.' });
    }

    const allowedFields = [
      'leadName',
      'company',
      'email',
      'phone',
      'source',
      'industry',
      'status',
      'owner',
      'notes',
      'tags',
      'customFields',
      'campaignId',
      'salesTeamId',
      'territoryId',
    ];
    const updates = {};
    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] =
          field === 'email' && req.body[field]
            ? String(req.body[field]).trim().toLowerCase()
            : typeof req.body[field] === 'string'
              ? req.body[field].trim()
              : req.body[field];
      }
    }

    if (updates.status !== undefined && !LEAD_STATUSES.includes(updates.status)) {
      return res.status(400).json({ error: `Invalid lead status. Allowed: ${LEAD_STATUSES.join(', ')}` });
    }
    if (updates.source !== undefined && !LEAD_SOURCES.includes(updates.source)) {
      return res.status(400).json({ error: 'Invalid lead source.' });
    }
    if (updates.owner && !mongoose.Types.ObjectId.isValid(updates.owner)) {
      return res.status(400).json({ error: 'Invalid owner id.' });
    }

    const lead = await Lead.findOneAndUpdate(
      scopedFilter(req, { _id: id, isDeleted: false }),
      { $set: updates },
      { new: true, runValidators: true }
    )
      .populate('owner', OWNER_FIELDS)
      .populate('campaignId', 'name type')
      .lean();

    if (!lead) {
      return res.status(404).json({ error: 'Lead not found.' });
    }

    createAuditLog(req, {
      action: 'crm_lead_update',
      entityId: lead._id,
      entityType: 'Lead',
      details: updates,
    });

    return res.json(lead);
  } catch (err) {
    console.error('[leadController.updateLead] Error:', err);
    return res.status(500).json({ error: 'Failed to update lead.' });
  }
};

// ─────────────────────────────────────────────────────────
// DELETE /api/v1/crm/leads/:id (Soft delete)
// ─────────────────────────────────────────────────────────
const deleteLead = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: 'Invalid lead id.' });
    }

    const lead = await Lead.findOne(scopedFilter(req, { _id: id, isDeleted: false }));
    if (!lead) {
      return res.status(404).json({ error: 'Lead not found.' });
    }

    lead.isDeleted = true;
    lead.deletedAt = new Date();
    lead.deletedBy = req.user._id;
    await lead.save();

    createAuditLog(req, {
      action: 'crm_lead_delete',
      entityId: lead._id,
      entityType: 'Lead',
      details: { leadName: lead.leadName },
    });

    return res.json({ message: 'Lead soft-deleted successfully.' });
  } catch (err) {
    console.error('[leadController.deleteLead] Error:', err);
    return res.status(500).json({ error: 'Failed to delete lead.' });
  }
};

// ─────────────────────────────────────────────────────────
// POST /api/v1/crm/leads/:id/restore (Restore soft-deleted lead)
// ─────────────────────────────────────────────────────────
const restoreLead = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: 'Invalid lead id.' });
    }

    const lead = await Lead.findOne(scopedFilter(req, { _id: id, isDeleted: true }));
    if (!lead) {
      return res.status(404).json({ error: 'Soft-deleted lead not found.' });
    }

    lead.isDeleted = false;
    lead.deletedAt = null;
    lead.deletedBy = null;
    await lead.save();

    createAuditLog(req, {
      action: 'crm_lead_restore',
      entityId: lead._id,
      entityType: 'Lead',
      details: { leadName: lead.leadName },
    });

    return res.json({ message: 'Lead restored successfully.', lead });
  } catch (err) {
    console.error('[leadController.restoreLead] Error:', err);
    return res.status(500).json({ error: 'Failed to restore lead.' });
  }
};

// ─────────────────────────────────────────────────────────
// POST /api/v1/crm/leads/:id/convert
// Atomic: Contact + (Company if new) + Deal; lead → status "converted"
// ─────────────────────────────────────────────────────────
const convertLead = async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return res.status(400).json({ error: 'Invalid lead id.' });
  }

  const organizationId = req.organizationId;
  const userId = req.user._id;
  const dealAmount = Number(req.body?.dealAmount) || 0;

  const created = { companyId: null, contactId: null, dealId: null };

  const runConversion = async (session) => {
    const opts = session ? { session } : {};

    const lead = await Lead.findOne(scopedFilter(req, { _id: id, isDeleted: false })).session(session || null);
    if (!lead) {
      const err = new Error('Lead not found.');
      err.status = 404;
      throw err;
    }
    if (lead.status === 'converted') {
      const err = new Error('Lead has already been converted.');
      err.status = 409;
      throw err;
    }

    // 1. Company deduplication or creation
    let company = null;
    if (lead.company && lead.company.trim()) {
      const rx = new RegExp(`^${escapeRegex(lead.company.trim())}$`, 'i');
      company = await Company.findOne({ organizationId, isDeleted: false, name: rx }).session(session || null);
      if (!company) {
        const [newCompany] = await Company.create(
          [
            {
              organizationId,
              name: lead.company.trim(),
              industry: lead.industry || '',
              phone: lead.phone || '',
            },
          ],
          opts
        );
        company = newCompany;
        created.companyId = company._id;
      }
    }

    // 2. Contact from lead identity
    const [contact] = await Contact.create(
      [
        {
          organizationId,
          fullName: lead.leadName,
          email: lead.email || '',
          phone: lead.phone || '',
          companyId: company ? company._id : null,
          title: '',
          owner: lead.owner || userId,
        },
      ],
      opts
    );
    created.contactId = contact._id;

    // 3. Deal at "qualified" referencing both
    const [deal] = await Deal.create(
      [
        {
          organizationId,
          dealName: lead.leadName,
          companyId: company ? company._id : null,
          contactId: contact._id,
          amount: dealAmount,
          probability: 40,
          stage: 'qualified',
          campaignId: lead.campaignId || null,
          salesperson: lead.owner || userId,
        },
      ],
      opts
    );
    created.dealId = deal._id;

    // 4. Mark source lead as converted with references
    lead.status = 'converted';
    lead.convertedDealId = deal._id;
    lead.convertedContactId = contact._id;
    lead.convertedCompanyId = company ? company._id : null;
    lead.convertedAt = new Date();
    await lead.save(opts);

    // 5. Timeline documentation
    const activityDocs = [
      {
        organizationId,
        type: 'note',
        relatedToType: 'lead',
        relatedToId: lead._id,
        content: `Lead converted to Contact and Deal (Deal value: $${dealAmount}).`,
        createdBy: userId,
      },
      {
        organizationId,
        type: 'note',
        relatedToType: 'contact',
        relatedToId: contact._id,
        content: `Created via conversion of lead "${lead.leadName}".`,
        createdBy: userId,
      },
      {
        organizationId,
        type: 'note',
        relatedToType: 'deal',
        relatedToId: deal._id,
        content: `Deal opened at "qualified" stage from lead "${lead.leadName}".`,
        createdBy: userId,
      },
    ];
    if (session) {
      await Activity.insertMany(activityDocs, { session });
    } else {
      await Activity.insertMany(activityDocs);
    }

    createAuditLog(req, {
      action: 'crm_lead_convert',
      entityId: lead._id,
      entityType: 'Lead',
      details: { dealId: deal._id, contactId: contact._id, dealAmount },
    });

    return { lead, contact, deal, company };
  };

  // Attempt 1: real transaction (replica set)
  let session = null;
  try {
    session = await mongoose.startSession();
    session.startTransaction();
    const result = await runConversion(session);
    await session.commitTransaction();
    session.endSession();
    return res.json({
      message: 'Lead converted successfully.',
      contact: result.contact,
      deal: result.deal,
      company: result.company,
      lead: result.lead,
    });
  } catch (txErr) {
    if (session) {
      try { await session.abortTransaction(); } catch (_) {}
      try { session.endSession(); } catch (_) {}
    }

    const isNotReplicaSet =
      txErr.codeName === 'IllegalOperation' ||
      txErr.message?.includes('Transaction numbers') ||
      txErr.message?.includes('replica set') ||
      txErr.message?.includes('not supported') ||
      txErr.message?.includes('standalone');

    if (!isNotReplicaSet) {
      console.error('[leadController.convertLead] Transaction error:', txErr);
      const status = txErr.status || 500;
      return res.status(status).json({ error: txErr.message || 'Lead conversion failed.' });
    }

    // Attempt 2: sequential fallback with manual compensation
    try {
      const result = await runConversion(null);
      return res.json({
        message: 'Lead converted successfully.',
        contact: result.contact,
        deal: result.deal,
        company: result.company,
        lead: result.lead,
      });
    } catch (fallbackErr) {
      try {
        if (created.dealId) await Deal.findByIdAndDelete(created.dealId);
        if (created.contactId) await Contact.findByIdAndDelete(created.contactId);
        if (created.companyId) await Company.findByIdAndDelete(created.companyId);
      } catch (_) {}
      console.error('[leadController.convertLead] Fallback error:', fallbackErr);
      const status = fallbackErr.status || 500;
      return res.status(status).json({ error: fallbackErr.message || 'Lead conversion failed.' });
    }
  }
};

module.exports = {
  getLeads,
  createLead,
  getLeadById,
  updateLead,
  deleteLead,
  restoreLead,
  convertLead,
};
