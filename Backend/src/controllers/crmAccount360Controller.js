const mongoose = require('mongoose');
const Company = require('../models/Company');
const Contact = require('../models/Contact');
const Deal = require('../models/Deal');
const { Quote } = require('../models/Quote');
const { SalesOrder } = require('../models/SalesOrder');
const { Invoice } = require('../models/Invoice');
const { Contract } = require('../models/Contract');
const { Ticket } = require('../models/Ticket');
const ExpenseClaim = require('../models/ExpenseClaim');
const Activity = require('../models/Activity');
const { calculateAccountHealthScore } = require('../services/crmSlaEscalationService');
const { scopedFilter } = require('../middleware/tenant');

/**
 * GET /api/v1/crm/companies/:id/360
 * Comprehensive Account 360 view aggregating:
 * - Hierarchy (Parent Account, Subsidiaries)
 * - Key Contacts, Deals, Quotes, Orders, Invoices, Contracts, Support Tickets
 * - Calculated Health Score (0-100) with detailed scoring breakdown
 * - Tagged Billable Expenses from the Expenses module
 */
const getCompany360 = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: 'Invalid company ID.' });
    }

    const company = await Company.findOne(scopedFilter(req, { _id: id, isDeleted: false })).lean();
    if (!company) {
      return res.status(404).json({ error: 'Company not found.' });
    }

    // Parallel fetch of all interconnected CRM and ERP modules
    const [
      contacts,
      deals,
      quotes,
      orders,
      invoices,
      contracts,
      tickets,
      activities,
      subsidiaries,
      parentCompany,
      expenseClaims,
      healthData,
    ] = await Promise.all([
      Contact.find(scopedFilter(req, { companyId: id, isDeleted: false })).lean(),
      Deal.find(scopedFilter(req, { companyId: id, isDeleted: false })).sort({ createdAt: -1 }).lean(),
      Quote.find(scopedFilter(req, { companyId: id, isDeleted: false })).sort({ createdAt: -1 }).lean(),
      SalesOrder.find(scopedFilter(req, { companyId: id, isDeleted: false })).sort({ createdAt: -1 }).lean(),
      Invoice.find(scopedFilter(req, { companyId: id, isDeleted: false })).sort({ createdAt: -1 }).lean(),
      Contract.find(scopedFilter(req, { companyId: id, isDeleted: false })).sort({ renewalDate: 1 }).lean(),
      Ticket.find(scopedFilter(req, { companyId: id, isDeleted: false })).sort({ createdAt: -1 }).lean(),
      Activity.find(scopedFilter(req, { relatedToType: 'company', relatedToId: id }))
        .sort({ createdAt: -1 })
        .limit(20)
        .lean(),
      Company.find(scopedFilter(req, { parentCompanyId: id, isDeleted: false }))
        .select('name industry domain annualRevenue employeesCount healthScore healthStatus')
        .lean(),
      company.parentCompanyId
        ? Company.findOne(scopedFilter(req, { _id: company.parentCompanyId, isDeleted: false }))
            .select('name industry domain annualRevenue')
            .lean()
        : null,
      ExpenseClaim.find(
        scopedFilter(req, {
          status: { $ne: 'cancelled' },
          $or: [{ companyId: id }, { 'items.companyId': id }],
        })
      ).lean(),
      calculateAccountHealthScore(req.organizationId, id),
    ]);

    const dealIds = deals.map((d) => d._id.toString());

    // Also look up any expense claims tagged to the company's deals
    const dealExpenseClaims =
      deals.length > 0
        ? await ExpenseClaim.find(
            scopedFilter(req, {
              status: { $ne: 'cancelled' },
              $or: [
                { dealId: { $in: deals.map((d) => d._id) } },
                { 'items.dealId': { $in: deals.map((d) => d._id) } },
              ],
            })
          ).lean()
        : [];

    // Merge unique expense claims
    const claimMap = new Map();
    [...expenseClaims, ...dealExpenseClaims].forEach((claim) => {
      claimMap.set(claim._id.toString(), claim);
    });

    // Extract all itemized billable expense line items
    let totalBillableExpenses = 0;
    const billableExpenseItems = [];

    for (const claim of claimMap.values()) {
      if (claim.items && Array.isArray(claim.items)) {
        for (const item of claim.items) {
          const isAttachedToCompany = item.companyId && item.companyId.toString() === id;
          const isAttachedToDeal = item.dealId && dealIds.includes(item.dealId.toString());

          if (isAttachedToCompany || isAttachedToDeal || item.isBillableToClient) {
            const amount = Number(item.amount) || 0;
            totalBillableExpenses += amount;
            billableExpenseItems.push({
              claimId: claim._id,
              claimNumber: claim.claimNumber,
              expenseDate: item.expenseDate,
              merchant: item.merchant,
              description: item.description,
              amount,
              currency: item.currency || 'USD',
              dealId: item.dealId || claim.dealId || null,
              isBillableToClient: !!item.isBillableToClient,
              status: claim.status,
            });
          }
        }
      }
    }

    // Financial KPI Rollups
    const totalPipelineValue = deals
      .filter((d) => d.stage !== 'lost')
      .reduce((sum, d) => sum + (Number(d.amount) || 0), 0);

    const totalWonRevenue = deals
      .filter((d) => d.stage === 'won')
      .reduce((sum, d) => sum + (Number(d.amount) || 0), 0);

    const totalInvoiced = invoices.reduce((sum, inv) => sum + (Number(inv.grandTotal) || 0), 0);
    const totalPaid = invoices.reduce((sum, inv) => sum + (Number(inv.paidAmount) || 0), 0);
    const outstandingReceivables = Math.max(0, totalInvoiced - totalPaid);

    const activeContractValue = contracts
      .filter((c) => c.status === 'active' || c.status === 'renewal_pending')
      .reduce((sum, c) => sum + (Number(c.value) || 0), 0);

    return res.json({
      company: {
        ...company,
        healthScore: healthData.healthScore,
        healthStatus: healthData.healthStatus,
      },
      hierarchy: {
        parentCompany,
        subsidiaries,
        subsidiariesCount: subsidiaries.length,
      },
      healthScore: healthData.healthScore,
      healthStatus: healthData.healthStatus,
      healthScoreBreakdown: healthData.breakdown,
      kpis: {
        totalPipelineValue,
        totalWonRevenue,
        totalInvoiced,
        totalPaid,
        outstandingReceivables,
        activeContractValue,
        totalBillableExpenses: Math.round(totalBillableExpenses * 100) / 100,
        openTicketsCount: tickets.filter((t) => t.status !== 'resolved' && t.status !== 'closed').length,
        breachedTicketsCount: tickets.filter((t) => t.slaBreached).length,
      },
      contacts,
      deals,
      quotes,
      orders,
      invoices,
      contracts,
      tickets,
      billableExpenses: {
        totalAmount: Math.round(totalBillableExpenses * 100) / 100,
        items: billableExpenseItems,
      },
      activities,
    });
  } catch (err) {
    console.error('[crmAccount360Controller.getCompany360] Error:', err);
    return res.status(500).json({ error: 'Failed to fetch Account 360 view.' });
  }
};

module.exports = {
  getCompany360,
};
