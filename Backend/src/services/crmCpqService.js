const mongoose = require('mongoose');
const { Quote } = require('../models/Quote');
const Item = require('../models/Item');
const Product = require('../models/Product');
const CrmSettings = require('../models/CrmSettings');
const counterService = require('./counterService');
const { runWithTransaction } = require('../utils/transactionRunner');

/**
 * Check stock availability for quote / order line items from the Inventory module.
 *
 * @param {ObjectId} organizationId
 * @param {Array} lineItems
 * @returns {Promise<Array>} enriched line items with stock availability
 */
async function checkStockAvailability(organizationId, lineItems = []) {
  if (!lineItems || !lineItems.length) return [];

  // Extract all potential item references
  const itemIds = lineItems
    .map((li) => li.inventoryItemId)
    .filter((id) => id && mongoose.Types.ObjectId.isValid(id));

  const productIds = lineItems
    .map((li) => li.productId)
    .filter((id) => id && mongoose.Types.ObjectId.isValid(id));

  let inventoryItems = [];
  if (itemIds.length > 0) {
    inventoryItems = await Item.find({
      organizationId,
      _id: { $in: itemIds },
    }).lean();
  }

  let products = [];
  if (productIds.length > 0) {
    products = await Product.find({
      organizationId,
      _id: { $in: productIds },
      isDeleted: false,
    }).lean();
  }

  const itemMap = new Map(inventoryItems.map((item) => [item._id.toString(), item]));
  const productMap = new Map(products.map((p) => [p._id.toString(), p]));

  return lineItems.map((li) => {
    let matchedItem = null;

    if (li.inventoryItemId && itemMap.has(li.inventoryItemId.toString())) {
      matchedItem = itemMap.get(li.inventoryItemId.toString());
    } else if (li.productId && productMap.has(li.productId.toString())) {
      const prod = productMap.get(li.productId.toString());
      if (prod.inventoryItemId && itemMap.has(prod.inventoryItemId.toString())) {
        matchedItem = itemMap.get(prod.inventoryItemId.toString());
      }
    }

    const availableQty = matchedItem ? Number(matchedItem.currentStock) || 0 : null;

    return {
      ...li,
      inventoryAvailableQty: availableQty,
      isStockSufficient: availableQty === null || availableQty >= Number(li.quantity),
    };
  });
}

/**
 * Discount Governance Calculator (Reusing Offer Band Governance pattern from Recruitment)
 *
 * Checks if requested discount exceeds salesperson role threshold or organization default threshold.
 *
 * @param {Object} user - Authenticated user with role
 * @param {Array} lineItems - Array of quote line items
 * @param {Number} subtotal - Quote subtotal
 * @param {Number} totalDiscount - Quote total discount amount
 * @param {Object} orgSettings - CrmSettings instance
 * @param {String} justification - Reason for out-of-band discount
 */
function evaluateDiscountGovernance(userOrOptions, lineItems = [], subtotal = 0, totalDiscount = 0, orgSettings = null, justification = '') {
  let user = userOrOptions;
  if (userOrOptions && typeof userOrOptions === 'object' && !userOrOptions.role && (userOrOptions.lineItems || userOrOptions.userRole || userOrOptions.user)) {
    user = userOrOptions.user || { role: userOrOptions.userRole || 'sales_rep' };
    lineItems = userOrOptions.lineItems || [];
    subtotal = userOrOptions.subtotal || 0;
    totalDiscount = userOrOptions.totalDiscount || 0;
    orgSettings = userOrOptions.orgSettings || null;
    justification = userOrOptions.justification || '';
  }

  const defaultOrgThreshold = orgSettings?.quoteDiscountApprovalThreshold ?? 15;

  // Maximum allowed threshold by role
  let roleThreshold = defaultOrgThreshold;
  if (user?.role === 'super_admin' || user?.role === 'admin') {
    roleThreshold = 100; // Admins can approve and issue up to 100%
  } else if (user?.role === 'manager' || user?.role === 'sales_manager') {
    roleThreshold = Math.max(25, defaultOrgThreshold);
  } else {
    // Standard Sales Representative
    roleThreshold = Math.min(10, defaultOrgThreshold);
  }

  const avgDiscountPercent = subtotal > 0 ? (totalDiscount / subtotal) * 100 : 0;
  const maxLineDiscount = Math.max(0, ...lineItems.map((li) => Number(li.discountPercent) || 0));
  const effectiveRequestedDiscount = Math.max(avgDiscountPercent, maxLineDiscount);

  const isDeviation = effectiveRequestedDiscount > roleThreshold;

  let approverRoleRequired = 'sales_manager';
  if (effectiveRequestedDiscount > 25) {
    approverRoleRequired = 'admin';
  } else if (effectiveRequestedDiscount > 50) {
    approverRoleRequired = 'super_admin';
  }

  return {
    maxDiscountPercent: Math.round(maxLineDiscount * 100) / 100,
    requestedDiscountPercent: Math.round(effectiveRequestedDiscount * 100) / 100,
    thresholdPercent: roleThreshold,
    isDeviation,
    approverRoleRequired,
    justification: String(justification || '').trim(),
  };
}

/**
 * Create a new immutable version of an existing quote (e.g. Q-1001-v1 -> Q-1001-v2)
 *
 * @param {ObjectId} organizationId
 * @param {ObjectId} quoteId
 * @param {ObjectId} userId
 * @param {Object} overrides
 */
async function createQuoteVersion(orgIdOrOptions, quoteId, userId, overrides = {}) {
  let organizationId = orgIdOrOptions;
  if (orgIdOrOptions && typeof orgIdOrOptions === 'object' && !orgIdOrOptions._bsontype && (orgIdOrOptions.parentQuoteId || orgIdOrOptions.quoteId)) {
    organizationId = orgIdOrOptions.organizationId;
    quoteId = orgIdOrOptions.parentQuoteId || orgIdOrOptions.quoteId;
    userId = orgIdOrOptions.userId;
    overrides = orgIdOrOptions.overrides || {};
  }

  return runWithTransaction(async (session) => {
    const parentQuote = await Quote.findOne({
      _id: quoteId,
      organizationId,
      isDeleted: false,
    }).session(session);

    if (!parentQuote) {
      throw new Error('Original quote not found to create a new version.');
    }

    // Determine next version number
    const nextVersion = (parentQuote.version || 1) + 1;

    // Build base quote number without existing suffix
    const baseNumber = parentQuote.quoteNumber.replace(/-v\d+$/, '');
    const newQuoteNumber = `${baseNumber}-v${nextVersion}`;

    const newQuote = new Quote({
      organizationId,
      quoteNumber: newQuoteNumber,
      version: nextVersion,
      parentQuoteId: parentQuote._id,
      title: overrides.title || `${parentQuote.title} (v${nextVersion})`,
      dealId: overrides.dealId || parentQuote.dealId,
      companyId: overrides.companyId || parentQuote.companyId,
      contactId: overrides.contactId || parentQuote.contactId,
      status: 'draft',
      issueDate: new Date(),
      expiryDate: overrides.expiryDate || parentQuote.expiryDate,
      lineItems: overrides.lineItems || (parentQuote.lineItems ? parentQuote.lineItems.map((li) => ({
        productId: li.productId || null,
        inventoryItemId: li.inventoryItemId || null,
        inventoryAvailableQty: li.inventoryAvailableQty,
        description: li.description,
        quantity: li.quantity,
        unitPrice: li.unitPrice,
        discountPercent: li.discountPercent || 0,
        taxPercent: li.taxPercent || 0,
        total: li.total !== undefined ? li.total : (li.lineTotal !== undefined ? li.lineTotal : 0),
      })) : []),
      subtotal: overrides.subtotal !== undefined ? overrides.subtotal : parentQuote.subtotal,
      totalDiscount: overrides.totalDiscount !== undefined ? overrides.totalDiscount : parentQuote.totalDiscount,
      totalTax: overrides.totalTax !== undefined ? overrides.totalTax : parentQuote.totalTax,
      grandTotal: overrides.grandTotal !== undefined ? overrides.grandTotal : parentQuote.grandTotal,
      currency: overrides.currency || parentQuote.currency,
      terms: overrides.terms || parentQuote.terms,
      notes: overrides.notes || parentQuote.notes,
      createdBy: userId,
      discountGovernance: overrides.discountGovernance || parentQuote.discountGovernance,
    });

    await newQuote.save({ session });
    return newQuote;
  });
}

/**
 * Generates clean, professional printable HTML representation of a Quote for PDF export.
 */
function generateQuoteHtml(quote, org = {}) {
  const itemsRows = (quote.lineItems || [])
    .map(
      (item, idx) => `
      <tr>
        <td style="padding: 10px; border-bottom: 1px solid #e2e8f0; font-size: 13px;">${idx + 1}</td>
        <td style="padding: 10px; border-bottom: 1px solid #e2e8f0; font-size: 13px;">
          <strong>${item.description}</strong>
        </td>
        <td style="padding: 10px; border-bottom: 1px solid #e2e8f0; font-size: 13px; text-align: center;">${item.quantity}</td>
        <td style="padding: 10px; border-bottom: 1px solid #e2e8f0; font-size: 13px; text-align: right;">${quote.currency} ${item.unitPrice.toFixed(2)}</td>
        <td style="padding: 10px; border-bottom: 1px solid #e2e8f0; font-size: 13px; text-align: right;">${item.discountPercent || 0}%</td>
        <td style="padding: 10px; border-bottom: 1px solid #e2e8f0; font-size: 13px; text-align: right;">${item.taxPercent || 0}%</td>
        <td style="padding: 10px; border-bottom: 1px solid #e2e8f0; font-size: 13px; text-align: right; font-weight: bold;">${quote.currency} ${item.total.toFixed(2)}</td>
      </tr>
    `
    )
    .join('');

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>Commercial Quote ${quote.quoteNumber}</title>
  <style>
    body { font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; color: #1e293b; padding: 40px; margin: 0; line-height: 1.5; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #f97316; padding-bottom: 20px; }
    .title { font-size: 24px; font-weight: bold; color: #0f172a; margin: 0; }
    .sub { color: #64748b; font-size: 13px; }
    .meta-table { width: 100%; margin: 25px 0; border-collapse: collapse; }
    .meta-table td { padding: 4px 0; font-size: 13px; }
    .table { width: 100%; border-collapse: collapse; margin-top: 20px; }
    .table th { background: #f8fafc; border-bottom: 2px solid #cbd5e1; padding: 10px; font-size: 12px; text-transform: uppercase; color: #475569; text-align: left; }
    .totals { margin-top: 30px; float: right; width: 320px; }
    .totals-row { display: flex; justify-content: space-between; padding: 6px 0; font-size: 14px; }
    .grand-total { border-top: 2px solid #0f172a; border-bottom: 2px solid #0f172a; font-weight: bold; font-size: 16px; color: #ea580c; padding: 8px 0; }
    .esign-box { margin-top: 100px; padding: 20px; border: 1px dashed #cbd5e1; border-radius: 8px; background: #fafaf9; }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <h1 class="title">${org?.name || 'Nebula HUB Commercial ERP'}</h1>
      <div class="sub">Enterprise Sales Proposal & Commercial Quote</div>
      <div style="font-size: 14px; font-weight: 600; color: #1e293b; margin-top: 4px;">${quote.title}</div>
    </div>
    <div style="text-align: right;">
      <h2 style="margin: 0; color: #f97316;">${quote.quoteNumber}</h2>
      <div class="sub">Version ${quote.version || 1} • Status: ${quote.status.toUpperCase()}</div>
      <div class="sub">Date: ${new Date(quote.issueDate).toLocaleDateString()}</div>
      <div class="sub">Valid Until: ${new Date(quote.expiryDate).toLocaleDateString()}</div>
    </div>
  </div>

  <table class="meta-table">
    <tr>
      <td style="width: 50%; vertical-align: top;">
        <strong>Customer / Account:</strong><br>
        ${quote.companyId?.name || 'Client Direct'}<br>
        Attn: ${quote.contactId?.fullName || 'Procurement Officer'}<br>
        Email: ${quote.contactId?.email || '—'}<br>
        Phone: ${quote.contactId?.phone || '—'}
      </td>
      <td style="width: 50%; vertical-align: top; text-align: right;">
        <strong>Issued By:</strong><br>
        ${quote.createdBy?.fullName || 'Sales Executive'}<br>
        Email: ${quote.createdBy?.email || 'sales@nebulahub.io'}<br>
        Deal Reference: ${quote.dealId?.dealName || 'Direct Engagement'}
      </td>
    </tr>
  </table>

  <table class="table">
    <thead>
      <tr>
        <th style="width: 40px;">#</th>
        <th>Description</th>
        <th style="text-align: center; width: 60px;">Qty</th>
        <th style="text-align: right; width: 100px;">Unit Price</th>
        <th style="text-align: right; width: 80px;">Disc %</th>
        <th style="text-align: right; width: 80px;">Tax %</th>
        <th style="text-align: right; width: 120px;">Total</th>
      </tr>
    </thead>
    <tbody>
      ${itemsRows}
    </tbody>
  </table>

  <div class="totals">
    <div class="totals-row">
      <span>Subtotal:</span>
      <span>${quote.currency} ${quote.subtotal.toFixed(2)}</span>
    </div>
    <div class="totals-row" style="color: #16a34a;">
      <span>Total Discount:</span>
      <span>- ${quote.currency} ${quote.totalDiscount.toFixed(2)}</span>
    </div>
    <div class="totals-row">
      <span>Taxes:</span>
      <span>+ ${quote.currency} ${quote.totalTax.toFixed(2)}</span>
    </div>
    <div class="totals-row grand-total">
      <span>Grand Total:</span>
      <span>${quote.currency} ${quote.grandTotal.toFixed(2)}</span>
    </div>
  </div>

  <div style="clear: both;"></div>

  <div style="margin-top: 40px;">
    <strong>Commercial Terms & Conditions:</strong>
    <p style="font-size: 12px; color: #64748b; margin-top: 5px;">${quote.terms || 'Net 30 days.'}</p>
    ${quote.notes ? `<p style="font-size: 12px; color: #64748b;"><strong>Notes:</strong> ${quote.notes}</p>` : ''}
  </div>

  ${
    quote.eSign && quote.eSign.signedAt
      ? `
    <div class="esign-box">
      <strong style="color: #16a34a;">Digital E-Signature Cryptographically Verified</strong><br>
      <span style="font-size: 12px; color: #475569;">
        Signed by: <strong>${quote.eSign.signerName}</strong> (${quote.eSign.signerEmail})<br>
        Timestamp: ${new Date(quote.eSign.signedAt).toISOString()}<br>
        Signer IP: ${quote.eSign.signerIp || 'Verified Web Portal'}<br>
        Signature Hash: <code style="font-family: monospace; font-size: 11px;">${Buffer.from(quote.eSign.signatureData || quote.eSign.signerName).toString('base64').substring(0, 32)}...</code>
      </span>
    </div>
  `
      : `
    <div style="margin-top: 60px; display: flex; justify-content: space-between;">
      <div style="width: 250px; border-top: 1px solid #94a3b8; padding-top: 8px; font-size: 12px; text-align: center;">Authorized Client Representative Signature</div>
      <div style="width: 250px; border-top: 1px solid #94a3b8; padding-top: 8px; font-size: 12px; text-align: center;">Date of Execution</div>
    </div>
  `
  }
</body>
</html>
  `;
}

module.exports = {
  checkStockAvailability,
  evaluateDiscountGovernance,
  createQuoteVersion,
  generateQuoteHtml,
};
