const Lead = require('../models/Lead');
const Deal = require('../models/Deal');
const Contact = require('../models/Contact');
const Company = require('../models/Company');
const { Quote } = require('../models/Quote');
const { scopedFilter } = require('../middleware/tenant');
const { createAuditLog } = require('../utils/audit');

const escapeCsv = (val) => {
  if (val === null || val === undefined) return '""';
  const str = String(val).replace(/"/g, '""');
  return `"${str}"`;
};

/**
 * GET /api/v1/crm/export — Export CRM entities to CSV
 * Query params: ?entity=leads|deals|quotes|contacts|companies
 */
const exportCrmData = async (req, res) => {
  try {
    const { entity = 'leads' } = req.query;
    let csvData = '';
    let filename = `crm_${entity}_${new Date().toISOString().split('T')[0]}.csv`;

    if (entity === 'leads') {
      const leads = await Lead.find(scopedFilter(req))
        .populate('owner', 'fullName email')
        .sort({ createdAt: -1 })
        .lean();

      const headers = ['ID', 'Lead Name', 'Company', 'Email', 'Phone', 'Source', 'Industry', 'Status', 'Owner', 'Created At'];
      const rows = leads.map((l) => [
        l._id,
        l.leadName,
        l.company || '',
        l.email || '',
        l.phone || '',
        l.source || '',
        l.industry || '',
        l.status || '',
        l.owner?.fullName || 'Unassigned',
        new Date(l.createdAt).toISOString(),
      ]);

      csvData = [headers.map(escapeCsv).join(','), ...rows.map((r) => r.map(escapeCsv).join(','))].join('\n');
    } else if (entity === 'deals') {
      const deals = await Deal.find(scopedFilter(req))
        .populate('companyId', 'name')
        .populate('contactId', 'fullName')
        .populate('salesperson', 'fullName email')
        .sort({ createdAt: -1 })
        .lean();

      const headers = ['ID', 'Deal Name', 'Company', 'Contact', 'Amount', 'Probability', 'Stage', 'Close Date', 'Won At', 'Salesperson', 'Created At'];
      const rows = deals.map((d) => [
        d._id,
        d.dealName,
        d.companyId?.name || '',
        d.contactId?.fullName || '',
        d.amount,
        `${d.probability}%`,
        d.stage,
        d.expectedCloseDate ? new Date(d.expectedCloseDate).toISOString() : '',
        d.wonAt ? new Date(d.wonAt).toISOString() : '',
        d.salesperson?.fullName || 'Unassigned',
        new Date(d.createdAt).toISOString(),
      ]);

      csvData = [headers.map(escapeCsv).join(','), ...rows.map((r) => r.map(escapeCsv).join(','))].join('\n');
    } else if (entity === 'quotes') {
      const quotes = await Quote.find(scopedFilter(req, { isDeleted: false }))
        .populate('dealId', 'dealName')
        .populate('companyId', 'name')
        .populate('contactId', 'fullName email')
        .populate('createdBy', 'fullName')
        .sort({ createdAt: -1 })
        .lean();

      const headers = ['Quote #', 'Title', 'Deal', 'Company', 'Contact', 'Status', 'Subtotal', 'Discount', 'Tax', 'Grand Total', 'Currency', 'Issue Date', 'Expiry Date', 'Created By'];
      const rows = quotes.map((q) => [
        q.quoteNumber,
        q.title,
        q.dealId?.dealName || '',
        q.companyId?.name || '',
        q.contactId?.fullName || '',
        q.status,
        q.subtotal,
        q.totalDiscount,
        q.totalTax,
        q.grandTotal,
        q.currency,
        new Date(q.issueDate).toISOString().split('T')[0],
        new Date(q.expiryDate).toISOString().split('T')[0],
        q.createdBy?.fullName || '',
      ]);

      csvData = [headers.map(escapeCsv).join(','), ...rows.map((r) => r.map(escapeCsv).join(','))].join('\n');
    } else if (entity === 'contacts') {
      const contacts = await Contact.find(scopedFilter(req))
        .populate('companyId', 'name')
        .populate('owner', 'fullName')
        .sort({ createdAt: -1 })
        .lean();

      const headers = ['ID', 'Full Name', 'Company', 'Title', 'Email', 'Phone', 'Owner', 'Created At'];
      const rows = contacts.map((c) => [
        c._id,
        c.fullName,
        c.companyId?.name || '',
        c.title || '',
        c.email || '',
        c.phone || '',
        c.owner?.fullName || 'Unassigned',
        new Date(c.createdAt).toISOString(),
      ]);

      csvData = [headers.map(escapeCsv).join(','), ...rows.map((r) => r.map(escapeCsv).join(','))].join('\n');
    } else if (entity === 'companies') {
      const companies = await Company.find(scopedFilter(req)).sort({ createdAt: -1 }).lean();

      const headers = ['ID', 'Company Name', 'Industry', 'Website', 'Phone', 'Address', 'Created At'];
      const rows = companies.map((c) => [
        c._id,
        c.name,
        c.industry || '',
        c.website || '',
        c.phone || '',
        c.address || '',
        new Date(c.createdAt).toISOString(),
      ]);

      csvData = [headers.map(escapeCsv).join(','), ...rows.map((r) => r.map(escapeCsv).join(','))].join('\n');
    } else {
      return res.status(400).json({ error: `Invalid entity type "${entity}".` });
    }

    createAuditLog({
      organizationId: req.organizationId,
      actor: req.user._id,
      action: 'crm_exported',
      entity: 'export',
      metadata: { entity, rowCount: csvData.split('\n').length - 1 },
      ip: req.ip,
    });

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    return res.status(200).send(csvData);
  } catch (err) {
    console.error('[crmExportController.exportCrmData] Error:', err);
    return res.status(500).json({ error: 'Failed to export CRM data.' });
  }
};

module.exports = { exportCrmData };
