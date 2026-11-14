const mongoose = require('mongoose');
const { Quote, QUOTE_STATUSES } = require('../models/Quote');
const CrmSettings = require('../models/CrmSettings');
const Deal = require('../models/Deal');
const Company = require('../models/Company');
const Contact = require('../models/Contact');
const Organization = require('../models/Organization');
const Activity = require('../models/Activity');
const counterService = require('../services/counterService');
const { scopedFilter } = require('../middleware/tenant');
const { createAuditLog } = require('../utils/audit');
const {
  checkStockAvailability,
  evaluateDiscountGovernance,
  createQuoteVersion: createQuoteVersionService,
  generateQuoteHtml,
} = require('../services/crmCpqService');
const { createOrderFromQuote } = require('../services/crmOrderInvoiceService');

const escapeRegex = (str) => String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const USER_FIELDS = 'fullName email role';

/**
 * Calculates financials for a set of quote line items
 */
const calculateLineItems = (items = []) => {
  let subtotal = 0;
  let totalDiscount = 0;
  let totalTax = 0;

  const processed = items.map((item) => {
    const qty = Math.max(1, Number(item.quantity) || 1);
    const unitPrice = Math.max(0, Number(item.unitPrice) || 0);
    const discountPct = Math.min(100, Math.max(0, Number(item.discountPercent) || 0));
    const taxPct = Math.max(0, Number(item.taxPercent) || 0);

    const baseLine = qty * unitPrice;
    const discountAmt = baseLine * (discountPct / 100);
    const afterDiscount = baseLine - discountAmt;
    const taxAmt = afterDiscount * (taxPct / 100);
    const lineTotal = Math.round((afterDiscount + taxAmt) * 100) / 100;

    subtotal += baseLine;
    totalDiscount += discountAmt;
    totalTax += taxAmt;

    return {
      productId: item.productId && mongoose.Types.ObjectId.isValid(item.productId) ? item.productId : null,
      inventoryItemId: item.inventoryItemId && mongoose.Types.ObjectId.isValid(item.inventoryItemId) ? item.inventoryItemId : null,
      inventoryAvailableQty: item.inventoryAvailableQty !== undefined ? item.inventoryAvailableQty : null,
      description: String(item.description || '').trim(),
      quantity: qty,
      unitPrice,
      discountPercent: discountPct,
      taxPercent: taxPct,
      total: lineTotal,
    };
  });

  const grandTotal = Math.round((subtotal - totalDiscount + totalTax) * 100) / 100;

  return {
    lineItems: processed,
    subtotal: Math.round(subtotal * 100) / 100,
    totalDiscount: Math.round(totalDiscount * 100) / 100,
    totalTax: Math.round(totalTax * 100) / 100,
    grandTotal,
  };
};

// ─────────────────────────────────────────────────────────
// GET /api/v1/crm/quotes — List quotes
// ─────────────────────────────────────────────────────────
const getQuotes = async (req, res) => {
  try {
    const { status, dealId, companyId, search, page = 1, limit = 50 } = req.query;
    const extra = { isDeleted: false };

    if (status && QUOTE_STATUSES.includes(status)) extra.status = status;
    if (dealId && mongoose.Types.ObjectId.isValid(dealId)) extra.dealId = dealId;
    if (companyId && mongoose.Types.ObjectId.isValid(companyId)) extra.companyId = companyId;

    if (search && String(search).trim()) {
      const rx = new RegExp(escapeRegex(String(search).trim()), 'i');
      extra.$or = [{ quoteNumber: rx }, { title: rx }];
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 50));
    const skip = (pageNum - 1) * limitNum;

    const [quotes, total] = await Promise.all([
      Quote.find(scopedFilter(req, extra))
        .populate('dealId', 'dealName amount stage')
        .populate('companyId', 'name industry')
        .populate('contactId', 'fullName email phone')
        .populate('createdBy', USER_FIELDS)
        .populate('approvedBy', USER_FIELDS)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum)
        .lean(),
      Quote.countDocuments(scopedFilter(req, extra)),
    ]);

    return res.json({
      quotes,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum),
      },
    });
  } catch (err) {
    console.error('[quoteController.getQuotes] Error:', err);
    return res.status(500).json({ error: 'Failed to fetch quotes.' });
  }
};

// ─────────────────────────────────────────────────────────
// GET /api/v1/crm/quotes/approval-inbox — Quotes requiring approval
// ─────────────────────────────────────────────────────────
const getApprovalInbox = async (req, res) => {
  try {
    const quotes = await Quote.find(
      scopedFilter(req, {
        status: 'pending_approval',
        isDeleted: false,
      })
    )
      .populate('dealId', 'dealName amount stage')
      .populate('companyId', 'name industry')
      .populate('contactId', 'fullName email')
      .populate('createdBy', USER_FIELDS)
      .sort({ updatedAt: -1 })
      .lean();

    return res.json(quotes);
  } catch (err) {
    console.error('[quoteController.getApprovalInbox] Error:', err);
    return res.status(500).json({ error: 'Failed to fetch approval inbox.' });
  }
};

// ─────────────────────────────────────────────────────────
// GET /api/v1/crm/quotes/:id — Single quote detail
// ─────────────────────────────────────────────────────────
const getQuote = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: 'Invalid quote ID.' });
    }

    const quote = await Quote.findOne(scopedFilter(req, { _id: id, isDeleted: false }))
      .populate('dealId', 'dealName amount stage pipelineId')
      .populate('companyId', 'name industry phone address website')
      .populate('contactId', 'fullName email phone title')
      .populate('createdBy', USER_FIELDS)
      .populate('approvedBy', USER_FIELDS)
      .populate('parentQuoteId', 'quoteNumber version status grandTotal')
      .lean();

    if (!quote) return res.status(404).json({ error: 'Quote not found.' });

    // Enforce real-time inventory stock availability check on read
    quote.lineItems = await checkStockAvailability(req.organizationId, quote.lineItems);

    return res.json(quote);
  } catch (err) {
    console.error('[quoteController.getQuote] Error:', err);
    return res.status(500).json({ error: 'Failed to fetch quote.' });
  }
};

// ─────────────────────────────────────────────────────────
// POST /api/v1/crm/quotes — Create quote
// ─────────────────────────────────────────────────────────
const createQuote = async (req, res) => {
  try {
    const {
      title,
      dealId,
      companyId,
      contactId,
      issueDate,
      expiryDate,
      lineItems = [],
      currency = 'USD',
      terms,
      notes,
      justification,
    } = req.body;

    if (!title || !String(title).trim()) {
      return res.status(400).json({ error: 'Quote title is required.' });
    }

    const currentYear = new Date().getFullYear();
    const count = await counterService.getNextSequence(req.organizationId, `quote_${currentYear}`);
    const quoteNumber = `Q-${currentYear}-${String(count).padStart(4, '0')}`;

    // Calculate financials
    const financials = calculateLineItems(lineItems);

    // Stock availability check from Inventory
    financials.lineItems = await checkStockAvailability(req.organizationId, financials.lineItems);

    // Evaluate discount governance against user role and org threshold
    const orgSettings = await CrmSettings.findOne(scopedFilter(req, {}));
    const discountGov = evaluateDiscountGovernance(
      req.user,
      financials.lineItems,
      financials.subtotal,
      financials.totalDiscount,
      orgSettings,
      justification
    );

    const quote = await Quote.create({
      organizationId: req.organizationId,
      quoteNumber,
      version: 1,
      title: String(title).trim(),
      dealId: dealId && mongoose.Types.ObjectId.isValid(dealId) ? dealId : null,
      companyId: companyId && mongoose.Types.ObjectId.isValid(companyId) ? companyId : null,
      contactId: contactId && mongoose.Types.ObjectId.isValid(contactId) ? contactId : null,
      status: 'draft',
      issueDate: issueDate ? new Date(issueDate) : new Date(),
      expiryDate: expiryDate ? new Date(expiryDate) : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      lineItems: financials.lineItems,
      subtotal: financials.subtotal,
      totalDiscount: financials.totalDiscount,
      totalTax: financials.totalTax,
      grandTotal: financials.grandTotal,
      currency: currency || 'USD',
      discountGovernance: discountGov,
      terms: terms || 'Net 30 days. Valid for 30 days from date of issue.',
      notes: notes || '',
      createdBy: req.user._id,
      isDeleted: false,
    });

    createAuditLog({
      organizationId: req.organizationId,
      actor: req.user._id,
      action: 'quote_created',
      entity: 'quote',
      entityId: quote._id,
      metadata: { quoteNumber, grandTotal: financials.grandTotal, dealId, isDeviation: discountGov.isDeviation },
      ip: req.ip,
    });

    const populated = await Quote.findById(quote._id)
      .populate('dealId', 'dealName amount stage')
      .populate('companyId', 'name')
      .populate('contactId', 'fullName email')
      .populate('createdBy', USER_FIELDS)
      .lean();

    return res.status(201).json(populated);
  } catch (err) {
    console.error('[quoteController.createQuote] Error:', err);
    return res.status(500).json({ error: 'Failed to create quote.' });
  }
};

// ─────────────────────────────────────────────────────────
// PATCH /api/v1/crm/quotes/:id — Update quote
// ─────────────────────────────────────────────────────────
const updateQuote = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: 'Invalid quote ID.' });
    }

    const existing = await Quote.findOne(scopedFilter(req, { _id: id, isDeleted: false }));
    if (!existing) {
      return res.status(404).json({ error: 'Quote not found.' });
    }

    if (existing.status === 'paid' || existing.status === 'accepted') {
      return res.status(400).json({ error: `Cannot modify a quote that is already ${existing.status}. Create a new version instead.` });
    }

    const updates = {};
    if (req.body.title !== undefined) updates.title = String(req.body.title).trim();
    if (req.body.dealId !== undefined) updates.dealId = req.body.dealId || null;
    if (req.body.companyId !== undefined) updates.companyId = req.body.companyId || null;
    if (req.body.contactId !== undefined) updates.contactId = req.body.contactId || null;
    if (req.body.issueDate !== undefined) updates.issueDate = new Date(req.body.issueDate);
    if (req.body.expiryDate !== undefined) updates.expiryDate = new Date(req.body.expiryDate);
    if (req.body.currency !== undefined) updates.currency = req.body.currency;
    if (req.body.terms !== undefined) updates.terms = req.body.terms;
    if (req.body.notes !== undefined) updates.notes = req.body.notes;

    if (req.body.lineItems !== undefined && Array.isArray(req.body.lineItems)) {
      const financials = calculateLineItems(req.body.lineItems);
      financials.lineItems = await checkStockAvailability(req.organizationId, financials.lineItems);

      updates.lineItems = financials.lineItems;
      updates.subtotal = financials.subtotal;
      updates.totalDiscount = financials.totalDiscount;
      updates.totalTax = financials.totalTax;
      updates.grandTotal = financials.grandTotal;

      const orgSettings = await CrmSettings.findOne(scopedFilter(req, {}));
      updates.discountGovernance = evaluateDiscountGovernance(
        req.user,
        financials.lineItems,
        financials.subtotal,
        financials.totalDiscount,
        orgSettings,
        req.body.justification || existing.discountGovernance?.justification
      );
    }

    const quote = await Quote.findOneAndUpdate(
      scopedFilter(req, { _id: id }),
      { $set: updates },
      { new: true, runValidators: true }
    )
      .populate('dealId', 'dealName amount stage')
      .populate('companyId', 'name')
      .populate('contactId', 'fullName email')
      .populate('createdBy', USER_FIELDS)
      .lean();

    createAuditLog({
      organizationId: req.organizationId,
      actor: req.user._id,
      action: 'quote_updated',
      entity: 'quote',
      entityId: id,
      metadata: { updates },
      ip: req.ip,
    });

    return res.json(quote);
  } catch (err) {
    console.error('[quoteController.updateQuote] Error:', err);
    return res.status(500).json({ error: 'Failed to update quote.' });
  }
};

// ─────────────────────────────────────────────────────────
// POST /api/v1/crm/quotes/:id/version — Create new version (v2, v3...)
// ─────────────────────────────────────────────────────────
const createNewVersion = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: 'Invalid quote ID.' });
    }

    const newVersion = await createQuoteVersionService(req.organizationId, id, req.user._id, req.body || {});

    createAuditLog({
      organizationId: req.organizationId,
      actor: req.user._id,
      action: 'quote_version_created',
      entity: 'quote',
      entityId: newVersion._id,
      metadata: { quoteNumber: newVersion.quoteNumber, version: newVersion.version, parentQuoteId: id },
      ip: req.ip,
    });

    const populated = await Quote.findById(newVersion._id)
      .populate('dealId', 'dealName amount stage')
      .populate('companyId', 'name')
      .populate('contactId', 'fullName email')
      .populate('createdBy', USER_FIELDS)
      .lean();

    return res.status(201).json(populated);
  } catch (err) {
    console.error('[quoteController.createNewVersion] Error:', err);
    return res.status(500).json({ error: err.message || 'Failed to create quote version.' });
  }
};

// ─────────────────────────────────────────────────────────
// GET /api/v1/crm/quotes/:id/pdf — PDF / HTML export document
// ─────────────────────────────────────────────────────────
const exportQuotePdf = async (req, res) => {
  try {
    const { id } = req.params;
    const quote = await Quote.findOne(scopedFilter(req, { _id: id, isDeleted: false }))
      .populate('companyId', 'name address phone website')
      .populate('contactId', 'fullName email phone')
      .populate('dealId', 'dealName amount')
      .populate('createdBy', USER_FIELDS)
      .lean();

    if (!quote) return res.status(404).json({ error: 'Quote not found.' });

    const org = await Organization.findById(req.organizationId).lean();
    const htmlContent = generateQuoteHtml(quote, org || {});

    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    return res.send(htmlContent);
  } catch (err) {
    console.error('[quoteController.exportQuotePdf] Error:', err);
    return res.status(500).json({ error: 'Failed to generate quote document.' });
  }
};

// ─────────────────────────────────────────────────────────
// POST /api/v1/crm/quotes/:id/submit — Submit quote (evaluates governance)
// ─────────────────────────────────────────────────────────
const submitQuote = async (req, res) => {
  try {
    const { id } = req.params;
    const { justification } = req.body;
    const quote = await Quote.findOne(scopedFilter(req, { _id: id, isDeleted: false }));
    if (!quote) return res.status(404).json({ error: 'Quote not found.' });

    if (quote.status !== 'draft') {
      return res.status(400).json({ error: `Only draft quotes can be submitted (current status: "${quote.status}").` });
    }

    const orgSettings = await CrmSettings.findOne(scopedFilter(req, {}));
    const discountGov = evaluateDiscountGovernance(
      req.user,
      quote.lineItems,
      quote.subtotal,
      quote.totalDiscount,
      orgSettings,
      justification || quote.discountGovernance?.justification
    );
    quote.discountGovernance = discountGov;

    // Route according to governance deviation
    if (discountGov.isDeviation) {
      quote.status = 'pending_approval';
    } else {
      quote.status = 'sent';
      quote.sentAt = new Date();
    }

    await quote.save();

    createAuditLog({
      organizationId: req.organizationId,
      actor: req.user._id,
      action: 'quote_submitted',
      entity: 'quote',
      entityId: id,
      metadata: { status: quote.status, discountGov },
      ip: req.ip,
    });

    return res.json({
      message:
        quote.status === 'pending_approval'
          ? `Quote submitted for approval (requested discount exceeds your ${discountGov.thresholdPercent}% role threshold).`
          : 'Quote validated and marked as sent to client.',
      quote,
    });
  } catch (err) {
    console.error('[quoteController.submitQuote] Error:', err);
    return res.status(500).json({ error: 'Failed to submit quote.' });
  }
};

// ─────────────────────────────────────────────────────────
// POST /api/v1/crm/quotes/:id/send — Send Quote by Email
// ─────────────────────────────────────────────────────────
const sendQuoteEmail = async (req, res) => {
  try {
    const { id } = req.params;
    const { recipientEmail, emailSubject, emailBody } = req.body;

    const quote = await Quote.findOne(scopedFilter(req, { _id: id, isDeleted: false }))
      .populate('contactId', 'fullName email')
      .populate('dealId', 'dealName');

    if (!quote) return res.status(404).json({ error: 'Quote not found.' });

    const targetEmail = recipientEmail || quote.contactId?.email;
    if (!targetEmail) {
      return res.status(400).json({ error: 'Recipient email address is required.' });
    }

    quote.status = 'sent';
    quote.sentAt = new Date();
    quote.sentToEmail = targetEmail;
    await quote.save();

    // Log Activity
    await Activity.create({
      organizationId: req.organizationId,
      type: 'email',
      relatedToType: 'deal',
      relatedToId: quote.dealId?._id || quote._id,
      content: `Quote ${quote.quoteNumber} (v${quote.version}) emailed to ${targetEmail}. Subject: ${emailSubject || `Commercial Quote - ${quote.quoteNumber}`}`,
      createdBy: req.user._id,
    });

    createAuditLog({
      organizationId: req.organizationId,
      actor: req.user._id,
      action: 'quote_sent',
      entity: 'quote',
      entityId: id,
      metadata: { quoteNumber: quote.quoteNumber, sentToEmail: targetEmail },
      ip: req.ip,
    });

    return res.json({ message: `Quote sent successfully to ${targetEmail}.`, quote });
  } catch (err) {
    console.error('[quoteController.sendQuoteEmail] Error:', err);
    return res.status(500).json({ error: 'Failed to send quote email.' });
  }
};

// ─────────────────────────────────────────────────────────
// POST /api/v1/crm/quotes/:id/e-sign — E-Signature Acceptance
// ─────────────────────────────────────────────────────────
const eSignQuote = async (req, res) => {
  try {
    const { id } = req.params;
    const { signerName, signerEmail, signatureData } = req.body;

    if (!signerName || !String(signerName).trim()) {
      return res.status(400).json({ error: 'Signer name is required for digital execution.' });
    }

    const quote = await Quote.findOne(scopedFilter(req, { _id: id, isDeleted: false }));
    if (!quote) return res.status(404).json({ error: 'Quote not found.' });

    quote.status = 'accepted';
    quote.eSign = {
      signedAt: new Date(),
      signerName: String(signerName).trim(),
      signerEmail: String(signerEmail || req.user?.email || '').trim(),
      signatureData: String(signatureData || signerName),
      signerIp: req.ip,
    };
    await quote.save();

    createAuditLog({
      organizationId: req.organizationId,
      actor: req.user._id,
      action: 'quote_esigned',
      entity: 'quote',
      entityId: id,
      metadata: { quoteNumber: quote.quoteNumber, signerName: quote.eSign.signerName },
      ip: req.ip,
    });

    return res.json({ message: 'Quote accepted and signed successfully.', quote });
  } catch (err) {
    console.error('[quoteController.eSignQuote] Error:', err);
    return res.status(500).json({ error: 'Failed to e-sign quote.' });
  }
};

// ─────────────────────────────────────────────────────────
// POST /api/v1/crm/quotes/:id/approve — Manager / Admin approval
// ─────────────────────────────────────────────────────────
const approveQuote = async (req, res) => {
  try {
    const { id } = req.params;
    const quote = await Quote.findOne(scopedFilter(req, { _id: id, isDeleted: false }));
    if (!quote) return res.status(404).json({ error: 'Quote not found.' });

    if (quote.status !== 'pending_approval' && quote.status !== 'draft') {
      return res.status(400).json({ error: `Cannot approve a quote with status "${quote.status}".` });
    }

    quote.status = 'accepted';
    quote.approvedBy = req.user._id;
    quote.approvedAt = new Date();
    await quote.save();

    if (quote.dealId) {
      await Deal.findOneAndUpdate(
        scopedFilter(req, { _id: quote.dealId }),
        { $set: { amount: quote.grandTotal, stage: 'proposal' } }
      ).catch(() => {});
    }

    createAuditLog({
      organizationId: req.organizationId,
      actor: req.user._id,
      action: 'quote_approved',
      entity: 'quote',
      entityId: id,
      metadata: { quoteNumber: quote.quoteNumber, grandTotal: quote.grandTotal },
      ip: req.ip,
    });

    return res.json({ message: 'Quote approved successfully.', quote });
  } catch (err) {
    console.error('[quoteController.approveQuote] Error:', err);
    return res.status(500).json({ error: 'Failed to approve quote.' });
  }
};

// ─────────────────────────────────────────────────────────
// POST /api/v1/crm/quotes/:id/reject — Rejection with reason
// ─────────────────────────────────────────────────────────
const rejectQuote = async (req, res) => {
  try {
    const { id } = req.params;
    const { reason = 'Discount too high / terms unviable' } = req.body;

    const quote = await Quote.findOne(scopedFilter(req, { _id: id, isDeleted: false }));
    if (!quote) return res.status(404).json({ error: 'Quote not found.' });

    quote.status = 'rejected';
    quote.rejectionReason = String(reason).trim();
    await quote.save();

    createAuditLog({
      organizationId: req.organizationId,
      actor: req.user._id,
      action: 'quote_rejected',
      entity: 'quote',
      entityId: id,
      metadata: { quoteNumber: quote.quoteNumber, reason },
      ip: req.ip,
    });

    return res.json({ message: 'Quote rejected.', quote });
  } catch (err) {
    console.error('[quoteController.rejectQuote] Error:', err);
    return res.status(500).json({ error: 'Failed to reject quote.' });
  }
};

// ─────────────────────────────────────────────────────────
// POST /api/v1/crm/quotes/:id/create-sales-order — Generate SalesOrder
// ─────────────────────────────────────────────────────────
const createSalesOrderFromQuote = async (req, res) => {
  try {
    const { id } = req.params;
    const salesOrder = await createOrderFromQuote(id, req.user._id, req.organizationId);

    createAuditLog({
      organizationId: req.organizationId,
      actor: req.user._id,
      action: 'sales_order_created_from_quote',
      entity: 'sales_order',
      entityId: salesOrder._id,
      metadata: { orderNumber: salesOrder.orderNumber, quoteId: id },
      ip: req.ip,
    });

    return res.status(201).json({
      message: `Sales Order ${salesOrder.orderNumber} generated successfully.`,
      salesOrder,
    });
  } catch (err) {
    console.error('[quoteController.createSalesOrderFromQuote] Error:', err);
    return res.status(500).json({ error: err.message || 'Failed to create sales order.' });
  }
};

// ─────────────────────────────────────────────────────────
// DELETE /api/v1/crm/quotes/:id — Soft delete
// ─────────────────────────────────────────────────────────
const deleteQuote = async (req, res) => {
  try {
    const { id } = req.params;
    const quote = await Quote.findOneAndUpdate(
      scopedFilter(req, { _id: id, isDeleted: false }),
      { $set: { isDeleted: true, deletedAt: new Date(), deletedBy: req.user._id } },
      { new: true }
    );

    if (!quote) return res.status(404).json({ error: 'Quote not found.' });

    return res.json({ message: 'Quote deleted successfully.' });
  } catch (err) {
    console.error('[quoteController.deleteQuote] Error:', err);
    return res.status(500).json({ error: 'Failed to delete quote.' });
  }
};

// ─────────────────────────────────────────────────────────
// POST /api/v1/crm/quotes/:id/restore — Restore soft-deleted quote
// ─────────────────────────────────────────────────────────
const restoreQuote = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: 'Invalid quote ID.' });
    }

    const quote = await Quote.findOneAndUpdate(
      scopedFilter(req, { _id: id, isDeleted: true }),
      { $set: { isDeleted: false, deletedAt: null, deletedBy: null } },
      { new: true }
    );

    if (!quote) return res.status(404).json({ error: 'Soft-deleted quote not found.' });

    createAuditLog(req, {
      action: 'crm_quote_restore',
      entityId: quote._id,
      entityType: 'Quote',
      details: { quoteNumber: quote.quoteNumber },
    });

    return res.json({ message: 'Quote restored successfully.', quote });
  } catch (err) {
    console.error('[quoteController.restoreQuote] Error:', err);
    return res.status(500).json({ error: 'Failed to restore quote.' });
  }
};

module.exports = {
  getQuotes,
  getQuote,
  getApprovalInbox,
  createQuote,
  updateQuote,
  createNewVersion,
  exportQuotePdf,
  submitQuote,
  sendQuoteEmail,
  eSignQuote,
  approveQuote,
  rejectQuote,
  createSalesOrderFromQuote,
  deleteQuote,
  restoreQuote,
};
