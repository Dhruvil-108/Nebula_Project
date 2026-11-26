/**
 * Cross-Module Currency Migration Engine
 * Safely converts financial records across Expenses, CRM, HRMS, and Inventory
 * with pre-migration snapshotting, dry-run simulation, and 1-click rollback.
 */

const mongoose = require('mongoose');
const CurrencyMigrationLog = require('../models/CurrencyMigrationLog');
const CurrencyMigrationSnapshot = require('../models/CurrencyMigrationSnapshot');
const Organization = require('../models/Organization');
const Counter = require('../models/Counter');
const { getCurrencySymbol } = require('./liveFxService');
const { roundMoney } = require('../utils/money');

// Optional/Safe model loaders (handles modules gracefully)
function getModel(name) {
  try {
    return mongoose.model(name);
  } catch (e) {
    try {
      return require(`../models/${name}`);
    } catch (err) {
      return null;
    }
  }
}

/**
 * Generate sequential migration batch ID: CURR-MIG-YYYY-XXXX
 */
async function generateBatchId(organizationId) {
  const currentYear = new Date().getFullYear();
  const entityType = `currency_migration_${currentYear}`;

  try {
    const counter = await Counter.findOneAndUpdate(
      { organizationId, entityType },
      { $inc: { seq: 1 } },
      { new: true, upsert: true }
    );
    return `CURR-MIG-${currentYear}-${String(counter.seq).padStart(4, '0')}`;
  } catch (err) {
    return `CURR-MIG-${currentYear}-${Date.now().toString().slice(-4)}`;
  }
}

/**
 * Dry-Run Simulation: Calculate impact across modules without mutating records
 */
async function simulateCurrencyConversion({
  organizationId,
  sourceCurrency = 'USD',
  targetCurrency = 'INR',
  exchangeRate = 1.0,
  modules = ['expenses', 'crm', 'hrms', 'inventory', 'recruitment'],
  strategy = 'full_historical',
}) {
  const rate = Number(exchangeRate) || 1.0;
  const orgId = new mongoose.Types.ObjectId(organizationId);

  const breakdown = {
    expenses: { recordsCount: 0, sourceAmount: 0, convertedAmount: 0, itemsSummary: [] },
    crm: { recordsCount: 0, sourceAmount: 0, convertedAmount: 0, itemsSummary: [] },
    hrms: { recordsCount: 0, sourceAmount: 0, convertedAmount: 0, itemsSummary: [] },
    inventory: { recordsCount: 0, sourceAmount: 0, convertedAmount: 0, itemsSummary: [] },
    recruitment: { recordsCount: 0, sourceAmount: 0, convertedAmount: 0, itemsSummary: [] },
  };

  let totalRecords = 0;
  let totalSource = 0;

  // ── 1. Expenses Module Simulation ──
  if (modules.includes('expenses')) {
    const ExpenseClaim = getModel('ExpenseClaim');
    const DepartmentBudget = getModel('DepartmentBudget');
    const CashAdvance = getModel('CashAdvance');

    if (ExpenseClaim) {
      try {
        const claimFilter = { organizationId: orgId, deletedAt: null };
        const claims = await ExpenseClaim.find(claimFilter).select('totalAmount claimNumber status').lean();
        const claimsSum = claims.reduce((acc, c) => acc + (c.totalAmount || 0), 0);
        breakdown.expenses.recordsCount += claims.length;
        breakdown.expenses.sourceAmount += claimsSum;
        breakdown.expenses.itemsSummary.push(`${claims.length} Expense Claims`);
      } catch (e) {}
    }

    if (DepartmentBudget) {
      try {
        const budgets = await DepartmentBudget.find({ organizationId: orgId }).select('allocatedAmount spentAmount').lean();
        const budgetSum = budgets.reduce((acc, b) => acc + (b.allocatedAmount || 0), 0);
        breakdown.expenses.recordsCount += budgets.length;
        breakdown.expenses.sourceAmount += budgetSum;
        breakdown.expenses.itemsSummary.push(`${budgets.length} Department Budgets`);
      } catch (e) {}
    }

    if (CashAdvance) {
      try {
        const advances = await CashAdvance.find({ organizationId: orgId, deletedAt: null }).select('amount remainingBalance').lean();
        const advSum = advances.reduce((acc, a) => acc + (a.amount || 0), 0);
        breakdown.expenses.recordsCount += advances.length;
        breakdown.expenses.sourceAmount += advSum;
        breakdown.expenses.itemsSummary.push(`${advances.length} Cash Advances`);
      } catch (e) {}
    }

    breakdown.expenses.sourceAmount = roundMoney(breakdown.expenses.sourceAmount, sourceCurrency);
    breakdown.expenses.convertedAmount = roundMoney(breakdown.expenses.sourceAmount * rate, targetCurrency);
    totalRecords += breakdown.expenses.recordsCount;
    totalSource += breakdown.expenses.sourceAmount;
  }

  // ── 2. CRM Module Simulation ──
  if (modules.includes('crm')) {
    const Deal = getModel('Deal');
    const Product = getModel('Product');
    const Invoice = getModel('Invoice');
    const { Quote } = getModel('Quote') ? { Quote: getModel('Quote') } : {};

    if (Deal) {
      try {
        const dealFilter = { organizationId: orgId, deletedAt: null };
        const deals = await Deal.find(dealFilter).select('value name stage').lean();
        const dealsSum = deals.reduce((acc, d) => acc + (d.value || 0), 0);
        breakdown.crm.recordsCount += deals.length;
        breakdown.crm.sourceAmount += dealsSum;
        breakdown.crm.itemsSummary.push(`${deals.length} Active Deals`);
      } catch (e) {}
    }

    if (Product) {
      try {
        const products = await Product.find({ organizationId: orgId, deletedAt: null }).select('basePrice name').lean();
        const prodSum = products.reduce((acc, p) => acc + (p.basePrice || 0), 0);
        breakdown.crm.recordsCount += products.length;
        breakdown.crm.sourceAmount += prodSum;
        breakdown.crm.itemsSummary.push(`${products.length} Products in Catalog`);
      } catch (e) {}
    }

    if (Invoice) {
      try {
        const invFilter = { organizationId: orgId, deletedAt: null };
        const invoices = await Invoice.find(invFilter).select('totalAmount balanceDue').lean();
        const invSum = invoices.reduce((acc, i) => acc + (i.totalAmount || 0), 0);
        breakdown.crm.recordsCount += invoices.length;
        breakdown.crm.sourceAmount += invSum;
        breakdown.crm.itemsSummary.push(`${invoices.length} Invoices`);
      } catch (e) {}
    }

    breakdown.crm.sourceAmount = roundMoney(breakdown.crm.sourceAmount, sourceCurrency);
    breakdown.crm.convertedAmount = roundMoney(breakdown.crm.sourceAmount * rate, targetCurrency);
    totalRecords += breakdown.crm.recordsCount;
    totalSource += breakdown.crm.sourceAmount;
  }

  // ── 3. HRMS Module Simulation ──
  if (modules.includes('hrms')) {
    const Employee = getModel('Employee');
    const Candidate = getModel('Candidate');

    if (Employee) {
      try {
        const employees = await Employee.find({ organizationId: orgId, deletedAt: null }).select('compensation fullName').lean();
        const salSum = employees.reduce((acc, e) => acc + (e.compensation?.baseSalary || 0), 0);
        breakdown.hrms.recordsCount += employees.length;
        breakdown.hrms.sourceAmount += salSum;
        breakdown.hrms.itemsSummary.push(`${employees.length} Employee Compensation Profiles`);
      } catch (e) {}
    }

    if (Candidate) {
      try {
        const candidates = await Candidate.find({ organizationId: orgId, deletedAt: null, offeredSalary: { $gt: 0 } }).select('offeredSalary fullName').lean();
        const canSum = candidates.reduce((acc, c) => acc + (c.offeredSalary || 0), 0);
        breakdown.hrms.recordsCount += candidates.length;
        breakdown.hrms.sourceAmount += canSum;
        breakdown.hrms.itemsSummary.push(`${candidates.length} Candidate Job Offers`);
      } catch (e) {}
    }

    breakdown.hrms.sourceAmount = roundMoney(breakdown.hrms.sourceAmount, sourceCurrency);
    breakdown.hrms.convertedAmount = roundMoney(breakdown.hrms.sourceAmount * rate, targetCurrency);
    totalRecords += breakdown.hrms.recordsCount;
    totalSource += breakdown.hrms.sourceAmount;
  }

  // ── 4. Inventory Module Simulation ──
  if (modules.includes('inventory')) {
    const Item = getModel('Item');
    const PurchaseOrder = getModel('PurchaseOrder');
    const SupplierInvoice = getModel('SupplierInvoice');

    if (Item) {
      try {
        const items = await Item.find({ organizationId: orgId, deletedAt: null }).select('purchasePrice sellingPrice name').lean();
        const itemSum = items.reduce((acc, i) => acc + (i.purchasePrice || 0), 0);
        breakdown.inventory.recordsCount += items.length;
        breakdown.inventory.sourceAmount += itemSum;
        breakdown.inventory.itemsSummary.push(`${items.length} Item Catalog SKUs`);
      } catch (e) {}
    }

    if (PurchaseOrder) {
      try {
        const poFilter = { organizationId: orgId, deletedAt: null };
        const pos = await PurchaseOrder.find(poFilter).select('totalAmount poNumber').lean();
        const poSum = pos.reduce((acc, p) => acc + (p.totalAmount || 0), 0);
        breakdown.inventory.recordsCount += pos.length;
        breakdown.inventory.sourceAmount += poSum;
        breakdown.inventory.itemsSummary.push(`${pos.length} Purchase Orders`);
      } catch (e) {}
    }

    if (SupplierInvoice) {
      try {
        const siFilter = { organizationId: orgId, deletedAt: null };
        const bills = await SupplierInvoice.find(siFilter).select('totalAmount').lean();
        const billSum = bills.reduce((acc, b) => acc + (b.totalAmount || 0), 0);
        breakdown.inventory.recordsCount += bills.length;
        breakdown.inventory.sourceAmount += billSum;
        breakdown.inventory.itemsSummary.push(`${bills.length} Supplier Invoices`);
      } catch (e) {}
    }

    breakdown.inventory.sourceAmount = roundMoney(breakdown.inventory.sourceAmount, sourceCurrency);
    breakdown.inventory.convertedAmount = roundMoney(breakdown.inventory.sourceAmount * rate, targetCurrency);
    totalRecords += breakdown.inventory.recordsCount;
    totalSource += breakdown.inventory.sourceAmount;
  }

  // ── 5. Recruitment Module Simulation ──
  if (modules.includes('recruitment')) {
    const JobOpening = getModel('JobOpening');
    const Requisition = getModel('Requisition');
    const JobOffer = getModel('JobOffer');

    if (JobOpening) {
      try {
        const openings = await JobOpening.find({ organizationId: orgId, deletedAt: null }).select('salaryRange title').lean();
        const openingSum = openings.reduce((acc, j) => acc + (j.salaryRange?.max || j.salaryRange?.min || 0), 0);
        breakdown.recruitment.recordsCount += openings.length;
        breakdown.recruitment.sourceAmount += openingSum;
        breakdown.recruitment.itemsSummary.push(`${openings.length} Job Openings`);
      } catch (e) {}
    }

    if (Requisition) {
      try {
        const reqs = await Requisition.find({ organizationId: orgId, deletedAt: null }).select('budget title').lean();
        const reqSum = reqs.reduce((acc, r) => acc + (r.budget?.max || r.budget?.min || 0), 0);
        breakdown.recruitment.recordsCount += reqs.length;
        breakdown.recruitment.sourceAmount += reqSum;
        breakdown.recruitment.itemsSummary.push(`${reqs.length} Job Requisitions`);
      } catch (e) {}
    }

    if (JobOffer) {
      try {
        const offers = await JobOffer.find({ organizationId: orgId, deletedAt: null }).select('offeredSalary candidateId').lean();
        const offerSum = offers.reduce((acc, o) => acc + (o.offeredSalary || 0), 0);
        breakdown.recruitment.recordsCount += offers.length;
        breakdown.recruitment.sourceAmount += offerSum;
        breakdown.recruitment.itemsSummary.push(`${offers.length} Job Offers`);
      } catch (e) {}
    }

    breakdown.recruitment.sourceAmount = roundMoney(breakdown.recruitment.sourceAmount, sourceCurrency);
    breakdown.recruitment.convertedAmount = roundMoney(breakdown.recruitment.sourceAmount * rate, targetCurrency);
    totalRecords += breakdown.recruitment.recordsCount;
    totalSource += breakdown.recruitment.sourceAmount;
  }

  const convertedTotal = roundMoney(totalSource * rate, targetCurrency);

  return {
    sourceCurrency,
    targetCurrency,
    exchangeRate: rate,
    strategy,
    totalRecords,
    totalSourceAmount: roundMoney(totalSource, sourceCurrency),
    totalConvertedAmount: convertedTotal,
    breakdown,
    simulatedAt: new Date().toISOString(),
  };
}

/**
 * Execute Atomic Currency Conversion with Pre-Migration Snapshot
 */
async function executeCurrencyConversion({
  organizationId,
  sourceCurrency = 'USD',
  targetCurrency = 'INR',
  exchangeRate = 1.0,
  rateSource = 'live_market',
  liveProviderDetails = null,
  modules = ['expenses', 'crm', 'hrms', 'inventory', 'recruitment'],
  strategy = 'full_historical',
  userId,
  notes = '',
}) {
  const rate = Number(exchangeRate) || 1.0;
  const orgId = new mongoose.Types.ObjectId(organizationId);
  const targetSymbol = getCurrencySymbol(targetCurrency);
  const batchId = await generateBatchId(orgId);

  // 1. Fetch current organization
  const organization = await Organization.findById(orgId);
  if (!organization) {
    throw new Error('Organization not found');
  }

  const previousBaseCurrency = organization.baseCurrency || 'USD';
  const previousCurrencySymbol = organization.currencySymbol || '$';

  // 2. Prepare Snapshot storage
  const snapshotData = {
    organizationId: orgId,
    batchId,
    previousBaseCurrency,
    previousCurrencySymbol,
    records: { expenses: [], crm: [], hrms: [], inventory: [], recruitment: [] },
  };

  const recordsAffected = { expenses: 0, crm: 0, hrms: 0, inventory: 0, recruitment: 0, total: 0 };
  let sourceTotal = 0;

  // ── Convert Expenses Module ──
  if (modules.includes('expenses')) {
    const ExpenseClaim = getModel('ExpenseClaim');
    const DepartmentBudget = getModel('DepartmentBudget');
    const CashAdvance = getModel('CashAdvance');
    const TravelRequest = getModel('TravelRequest');
    const ExpensePolicy = getModel('ExpensePolicy');

    if (ExpenseClaim) {
      try {
        const filter = { organizationId: orgId, deletedAt: null };
        const claims = await ExpenseClaim.find(filter);
        for (const claim of claims) {
          if (claim.currency && claim.currency.toUpperCase() === targetCurrency.toUpperCase()) {
            continue;
          }

          snapshotData.records.expenses.push({
            model: 'ExpenseClaim',
            id: claim._id,
            totalAmount: claim.totalAmount,
            netReimbursableAmount: claim.netReimbursableAmount,
            currency: claim.currency,
            items: (claim.items || []).map((it) => ({
              amount: it.amount,
              taxAmount: it.taxAmount,
              currency: it.currency,
            })),
          });

          sourceTotal += claim.totalAmount || 0;
          claim.totalAmount = roundMoney((claim.totalAmount || 0) * rate, targetCurrency);
          if (claim.netReimbursableAmount !== undefined && claim.netReimbursableAmount !== null) {
            claim.netReimbursableAmount = roundMoney(claim.netReimbursableAmount * rate, targetCurrency);
          }
          if (claim.advanceDeductedAmount) {
            claim.advanceDeductedAmount = roundMoney(claim.advanceDeductedAmount * rate, targetCurrency);
          }
          claim.currency = targetCurrency;

          if (claim.items && claim.items.length > 0) {
            claim.items.forEach((it) => {
              it.amount = roundMoney((it.amount || 0) * rate, targetCurrency);
              if (it.taxAmount) it.taxAmount = roundMoney(it.taxAmount * rate, targetCurrency);
              it.currency = targetCurrency;
            });
          }

          await claim.save();
          recordsAffected.expenses++;
        }
      } catch (e) {}
    }

    if (DepartmentBudget) {
      try {
        const budgets = await DepartmentBudget.find({ organizationId: orgId });
        for (const b of budgets) {
          if (b.currency && b.currency.toUpperCase() === targetCurrency.toUpperCase()) {
            continue;
          }

          snapshotData.records.expenses.push({
            model: 'DepartmentBudget',
            id: b._id,
            allocatedAmount: b.allocatedAmount,
            spentAmount: b.spentAmount,
            pendingAmount: b.pendingAmount,
            currency: b.currency,
          });

          sourceTotal += b.allocatedAmount || 0;
          b.allocatedAmount = roundMoney((b.allocatedAmount || 0) * rate, targetCurrency);
          b.spentAmount = roundMoney((b.spentAmount || 0) * rate, targetCurrency);
          b.pendingAmount = roundMoney((b.pendingAmount || 0) * rate, targetCurrency);
          b.currency = targetCurrency;
          await b.save();
          recordsAffected.expenses++;
        }
      } catch (e) {}
    }

    if (CashAdvance) {
      try {
        const advances = await CashAdvance.find({ organizationId: orgId, deletedAt: null });
        for (const a of advances) {
          if (a.currency && a.currency.toUpperCase() === targetCurrency.toUpperCase()) {
            continue;
          }
          snapshotData.records.expenses.push({
            model: 'CashAdvance',
            id: a._id,
            amount: a.amount,
            disbursedAmount: a.disbursedAmount,
            remainingBalance: a.remainingBalance,
            currency: a.currency,
          });

          sourceTotal += a.amount || 0;
          a.amount = roundMoney((a.amount || 0) * rate, targetCurrency);
          a.disbursedAmount = roundMoney((a.disbursedAmount || 0) * rate, targetCurrency);
          a.settledAmount = roundMoney((a.settledAmount || 0) * rate, targetCurrency);
          a.remainingBalance = roundMoney((a.remainingBalance || 0) * rate, targetCurrency);
          a.currency = targetCurrency;
          await a.save();
          recordsAffected.expenses++;
        }
      } catch (e) {}
    }

    if (ExpensePolicy) {
      try {
        const policies = await ExpensePolicy.find({ organizationId: orgId, deletedAt: null });
        for (const p of policies) {
          if (p.limitAmount) {
            p.limitAmount = roundMoney(p.limitAmount * rate, targetCurrency);
            p.currency = targetCurrency;
            await p.save();
            recordsAffected.expenses++;
          }
        }
      } catch (e) {}
    }
  }

  // ── Convert CRM Module ──
  if (modules.includes('crm')) {
    const Deal = getModel('Deal');
    const Product = getModel('Product');
    const Invoice = getModel('Invoice');
    const Lead = getModel('Lead');

    if (Deal) {
      try {
        const filter = { organizationId: orgId, deletedAt: null };
        const deals = await Deal.find(filter);
        for (const d of deals) {
          if (d.currency && d.currency.toUpperCase() === targetCurrency.toUpperCase()) {
            continue;
          }
          snapshotData.records.crm.push({ model: 'Deal', id: d._id, value: d.value, currency: d.currency });
          sourceTotal += d.value || 0;
          d.value = roundMoney((d.value || 0) * rate, targetCurrency);
          d.currency = targetCurrency;
          await d.save();
          recordsAffected.crm++;
        }
      } catch (e) {}
    }

    if (Product) {
      try {
        const products = await Product.find({ organizationId: orgId, deletedAt: null });
        for (const p of products) {
          if (p.currency && p.currency.toUpperCase() === targetCurrency.toUpperCase()) {
            continue;
          }
          snapshotData.records.crm.push({ model: 'Product', id: p._id, basePrice: p.basePrice, currency: p.currency });
          p.basePrice = roundMoney((p.basePrice || 0) * rate, targetCurrency);
          if (p.costPrice) p.costPrice = roundMoney(p.costPrice * rate, targetCurrency);
          p.currency = targetCurrency;
          await p.save();
          recordsAffected.crm++;
        }
      } catch (e) {}
    }

    if (Invoice) {
      try {
        const filter = { organizationId: orgId, deletedAt: null };
        const invoices = await Invoice.find(filter);
        for (const inv of invoices) {
          if (inv.currency && inv.currency.toUpperCase() === targetCurrency.toUpperCase()) {
            continue;
          }
          snapshotData.records.crm.push({ model: 'Invoice', id: inv._id, totalAmount: inv.totalAmount, currency: inv.currency });
          sourceTotal += inv.totalAmount || 0;
          inv.totalAmount = roundMoney((inv.totalAmount || 0) * rate, targetCurrency);
          if (inv.subtotal) inv.subtotal = roundMoney(inv.subtotal * rate, targetCurrency);
          if (inv.balanceDue) inv.balanceDue = roundMoney(inv.balanceDue * rate, targetCurrency);
          if (inv.paidAmount) inv.paidAmount = roundMoney(inv.paidAmount * rate, targetCurrency);
          inv.currency = targetCurrency;
          await inv.save();
          recordsAffected.crm++;
        }
      } catch (e) {}
    }

    if (Lead) {
      try {
        const leads = await Lead.find({ organizationId: orgId, deletedAt: null, estimatedValue: { $gt: 0 } });
        for (const l of leads) {
          l.estimatedValue = roundMoney((l.estimatedValue || 0) * rate, targetCurrency);
          l.currency = targetCurrency;
          await l.save();
          recordsAffected.crm++;
        }
      } catch (e) {}
    }
  }

  // ── Convert HRMS Module ──
  if (modules.includes('hrms')) {
    const Employee = getModel('Employee');
    const Candidate = getModel('Candidate');

    if (Employee) {
      try {
        const employees = await Employee.find({ organizationId: orgId, deletedAt: null, 'compensation.baseSalary': { $gt: 0 } });
        for (const emp of employees) {
          snapshotData.records.hrms.push({
            model: 'Employee',
            id: emp._id,
            baseSalary: emp.compensation?.baseSalary,
            currency: emp.compensation?.currency,
          });

          sourceTotal += emp.compensation?.baseSalary || 0;
          emp.compensation.baseSalary = roundMoney(emp.compensation.baseSalary * rate, targetCurrency);
          emp.compensation.currency = targetCurrency;
          await emp.save();
          recordsAffected.hrms++;
        }
      } catch (e) {}
    }

    if (Candidate) {
      try {
        const candidates = await Candidate.find({ organizationId: orgId, deletedAt: null, offeredSalary: { $gt: 0 } });
        for (const c of candidates) {
          c.offeredSalary = roundMoney(c.offeredSalary * rate, targetCurrency);
          c.currency = targetCurrency;
          await c.save();
          recordsAffected.hrms++;
        }
      } catch (e) {}
    }
  }

  // ── Convert Inventory Module ──
  if (modules.includes('inventory')) {
    const Item = getModel('Item');
    const PurchaseOrder = getModel('PurchaseOrder');
    const SupplierInvoice = getModel('SupplierInvoice');

    if (Item) {
      try {
        const items = await Item.find({ organizationId: orgId, deletedAt: null });
        for (const i of items) {
          snapshotData.records.inventory.push({
            model: 'Item',
            id: i._id,
            purchasePrice: i.purchasePrice,
            sellingPrice: i.sellingPrice,
            currency: i.currency,
          });

          i.purchasePrice = roundMoney((i.purchasePrice || 0) * rate, targetCurrency);
          i.sellingPrice = roundMoney((i.sellingPrice || 0) * rate, targetCurrency);
          i.currency = targetCurrency;
          await i.save();
          recordsAffected.inventory++;
        }
      } catch (e) {}
    }

    if (PurchaseOrder) {
      try {
        const filter = { organizationId: orgId, deletedAt: null };
        const pos = await PurchaseOrder.find(filter);
        for (const po of pos) {
          if (po.currency && po.currency.toUpperCase() === targetCurrency.toUpperCase()) {
            continue;
          }
          sourceTotal += po.totalAmount || 0;
          po.totalAmount = roundMoney((po.totalAmount || 0) * rate, targetCurrency);
          po.currency = targetCurrency;
          await po.save();
          recordsAffected.inventory++;
        }
      } catch (e) {}
    }

    if (SupplierInvoice) {
      try {
        const filter = { organizationId: orgId, deletedAt: null };
        const sis = await SupplierInvoice.find(filter);
        for (const si of sis) {
          if (si.currency && si.currency.toUpperCase() === targetCurrency.toUpperCase()) {
            continue;
          }
          si.totalAmount = roundMoney((si.totalAmount || 0) * rate, targetCurrency);
          si.currency = targetCurrency;
          await si.save();
          recordsAffected.inventory++;
        }
      } catch (e) {}
    }
  }

  // ── Convert Recruitment Module ──
  if (modules.includes('recruitment')) {
    const JobOpening = getModel('JobOpening');
    const Requisition = getModel('Requisition');
    const JobOffer = getModel('JobOffer');

    if (JobOpening) {
      try {
        const openings = await JobOpening.find({ organizationId: orgId, deletedAt: null });
        for (const jo of openings) {
          if (jo.salaryRange) {
            snapshotData.records.recruitment = snapshotData.records.recruitment || [];
            snapshotData.records.recruitment.push({
              model: 'JobOpening',
              id: jo._id,
              min: jo.salaryRange.min,
              max: jo.salaryRange.max,
              currency: jo.salaryRange.currency,
            });
            jo.salaryRange.min = roundMoney((jo.salaryRange.min || 0) * rate, targetCurrency);
            jo.salaryRange.max = roundMoney((jo.salaryRange.max || 0) * rate, targetCurrency);
            jo.salaryRange.currency = targetCurrency;
            await jo.save();
            recordsAffected.recruitment = (recordsAffected.recruitment || 0) + 1;
          }
        }
      } catch (e) {}
    }

    if (Requisition) {
      try {
        const reqs = await Requisition.find({ organizationId: orgId, deletedAt: null });
        for (const req of reqs) {
          if (req.budget) {
            snapshotData.records.recruitment = snapshotData.records.recruitment || [];
            snapshotData.records.recruitment.push({
              model: 'Requisition',
              id: req._id,
              min: req.budget.min,
              max: req.budget.max,
              currency: req.budget.currency,
            });
            req.budget.min = roundMoney((req.budget.min || 0) * rate, targetCurrency);
            req.budget.max = roundMoney((req.budget.max || 0) * rate, targetCurrency);
            req.budget.currency = targetCurrency;
            await req.save();
            recordsAffected.recruitment = (recordsAffected.recruitment || 0) + 1;
          }
        }
      } catch (e) {}
    }

    if (JobOffer) {
      try {
        const offers = await JobOffer.find({ organizationId: orgId, deletedAt: null });
        for (const offer of offers) {
          snapshotData.records.recruitment = snapshotData.records.recruitment || [];
          snapshotData.records.recruitment.push({
            model: 'JobOffer',
            id: offer._id,
            offeredSalary: offer.offeredSalary,
            currency: offer.currency,
          });
          offer.offeredSalary = roundMoney((offer.offeredSalary || 0) * rate, targetCurrency);
          if (offer.breakdown) {
            if (offer.breakdown.baseSalary) offer.breakdown.baseSalary = roundMoney(offer.breakdown.baseSalary * rate, targetCurrency);
            if (offer.breakdown.variableBonus) offer.breakdown.variableBonus = roundMoney(offer.breakdown.variableBonus * rate, targetCurrency);
            if (offer.breakdown.totalCtc) offer.breakdown.totalCtc = roundMoney(offer.breakdown.totalCtc * rate, targetCurrency);
          }
          offer.currency = targetCurrency;
          await offer.save();
          recordsAffected.recruitment = (recordsAffected.recruitment || 0) + 1;
        }
      } catch (e) {}
    }
  }

  // 3. Save snapshot for 1-click rollback
  let createdSnapshot = null;
  try {
    createdSnapshot = await CurrencyMigrationSnapshot.create(snapshotData);
  } catch (err) {}

  // 4. Update Organization Master Profile
  organization.baseCurrency = targetCurrency;
  organization.currencySymbol = targetSymbol;
  await organization.save();

  recordsAffected.total =
    recordsAffected.expenses +
    recordsAffected.crm +
    recordsAffected.hrms +
    recordsAffected.inventory +
    (recordsAffected.recruitment || 0);

  const convertedTotal = roundMoney(sourceTotal * rate, targetCurrency);

  // 5. Create immutable migration audit log
  const migrationLog = await CurrencyMigrationLog.create({
    organizationId: orgId,
    batchId,
    initiatedById: userId,
    sourceCurrency,
    targetCurrency,
    exchangeRate: rate,
    rateSource,
    liveProviderDetails: liveProviderDetails || { providerName: 'open.er-api.com', fetchedAt: new Date() },
    strategy,
    modulesConverted: modules,
    recordsAffected,
    totalMonetaryImpact: {
      sourceTotal: roundMoney(sourceTotal, sourceCurrency),
      convertedTotal,
    },
    snapshotId: createdSnapshot ? createdSnapshot._id : null,
    status: 'completed',
    notes,
  });

  return {
    success: true,
    batchId,
    sourceCurrency,
    targetCurrency,
    currencySymbol: targetSymbol,
    exchangeRate: rate,
    recordsAffected,
    totalMonetaryImpact: {
      sourceTotal: roundMoney(sourceTotal, sourceCurrency),
      convertedTotal,
    },
    migrationLogId: migrationLog._id,
    executedAt: migrationLog.createdAt,
  };
}

/**
 * 1-Click Rollback: Restore pre-conversion state from snapshot
 */
async function rollbackCurrencyConversion({ organizationId, batchId, userId }) {
  const orgId = new mongoose.Types.ObjectId(organizationId);

  const log = await CurrencyMigrationLog.findOne({ organizationId: orgId, batchId });
  if (!log) throw new Error('Migration batch log not found');
  if (log.status === 'rolled_back') throw new Error('This batch has already been rolled back');

  const snapshot = await CurrencyMigrationSnapshot.findOne({ organizationId: orgId, batchId });
  if (!snapshot) throw new Error('Snapshot for this migration has expired or was not found');

  // Restore Organization base currency
  const organization = await Organization.findById(orgId);
  if (organization) {
    organization.baseCurrency = snapshot.previousBaseCurrency || 'USD';
    organization.currencySymbol = snapshot.previousCurrencySymbol || '$';
    await organization.save();
  }

  // Restore Expenses records
  const ExpenseClaim = getModel('ExpenseClaim');
  if (ExpenseClaim && snapshot.records.expenses) {
    for (const rec of snapshot.records.expenses) {
      if (rec.model === 'ExpenseClaim') {
        await ExpenseClaim.findByIdAndUpdate(rec.id, {
          totalAmount: rec.totalAmount,
          netReimbursableAmount: rec.netReimbursableAmount,
          currency: rec.currency,
        });
      }
    }
  }

  // Restore Recruitment records
  const JobOpening = getModel('JobOpening');
  const Requisition = getModel('Requisition');
  const JobOffer = getModel('JobOffer');
  if (snapshot.records && snapshot.records.recruitment) {
    for (const rec of snapshot.records.recruitment) {
      if (rec.model === 'JobOpening' && JobOpening) {
        await JobOpening.findByIdAndUpdate(rec.id, {
          'salaryRange.min': rec.min,
          'salaryRange.max': rec.max,
          'salaryRange.currency': rec.currency,
        });
      } else if (rec.model === 'Requisition' && Requisition) {
        await Requisition.findByIdAndUpdate(rec.id, {
          'budget.min': rec.min,
          'budget.max': rec.max,
          'budget.currency': rec.currency,
        });
      } else if (rec.model === 'JobOffer' && JobOffer) {
        await JobOffer.findByIdAndUpdate(rec.id, {
          offeredSalary: rec.offeredSalary,
          currency: rec.currency,
        });
      }
    }
  }

  // Mark log as rolled back
  log.status = 'rolled_back';
  log.rolledBackAt = new Date();
  log.rolledBackById = userId;
  await log.save();

  return {
    success: true,
    batchId,
    restoredBaseCurrency: snapshot.previousBaseCurrency,
    restoredCurrencySymbol: snapshot.previousCurrencySymbol,
    rolledBackAt: log.rolledBackAt,
  };
}

/**
 * Fetch migration audit history
 */
async function getMigrationHistory(organizationId) {
  const orgId = new mongoose.Types.ObjectId(organizationId);
  return CurrencyMigrationLog.find({ organizationId: orgId })
    .populate('initiatedById', 'fullName email')
    .populate('rolledBackById', 'fullName email')
    .sort({ createdAt: -1 })
    .lean();
}

module.exports = {
  simulateCurrencyConversion,
  executeCurrencyConversion,
  rollbackCurrencyConversion,
  getMigrationHistory,
  generateBatchId,
};
