const mongoose = require('mongoose');
const { SalesOrder, SALES_ORDER_STATUSES } = require('../models/SalesOrder');
const { Invoice, INVOICE_STATUSES } = require('../models/Invoice');
const { Contract, CONTRACT_STATUSES } = require('../models/Contract');
const { scopedFilter } = require('../middleware/tenant');
const { createAuditLog } = require('../utils/audit');
const {
  confirmSalesOrder,
  cancelSalesOrder,
  createInvoice,
  recordPayment,
  createContract,
} = require('../services/crmOrderInvoiceService');

const escapeRegex = (str) => String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const USER_FIELDS = 'fullName email role';

// ─────────────────────────────────────────────────────────
// Sales Orders
// ─────────────────────────────────────────────────────────
const getSalesOrders = async (req, res) => {
  try {
    const { status, dealId, companyId, search, page = 1, limit = 50 } = req.query;
    const filter = { isDeleted: false };

    if (status && SALES_ORDER_STATUSES.includes(status)) filter.status = status;
    if (dealId && mongoose.Types.ObjectId.isValid(dealId)) filter.dealId = dealId;
    if (companyId && mongoose.Types.ObjectId.isValid(companyId)) filter.companyId = companyId;

    if (search && String(search).trim()) {
      const rx = new RegExp(escapeRegex(String(search).trim()), 'i');
      filter.$or = [{ orderNumber: rx }];
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 50));
    const skip = (pageNum - 1) * limitNum;

    const [orders, total] = await Promise.all([
      SalesOrder.find(scopedFilter(req, filter))
        .populate('quoteId', 'quoteNumber version grandTotal')
        .populate('dealId', 'dealName amount stage')
        .populate('companyId', 'name industry')
        .populate('contactId', 'fullName email')
        .populate('confirmedBy', USER_FIELDS)
        .populate('createdBy', USER_FIELDS)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum)
        .lean(),
      SalesOrder.countDocuments(scopedFilter(req, filter)),
    ]);

    return res.json({
      orders,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum),
      },
    });
  } catch (err) {
    console.error('[orderInvoiceController.getSalesOrders] Error:', err);
    return res.status(500).json({ error: 'Failed to fetch sales orders.' });
  }
};

const getSalesOrder = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: 'Invalid order ID.' });
    }

    const order = await SalesOrder.findOne(scopedFilter(req, { _id: id, isDeleted: false }))
      .populate('quoteId', 'quoteNumber version grandTotal')
      .populate('dealId', 'dealName amount stage')
      .populate('companyId', 'name industry phone address')
      .populate('contactId', 'fullName email phone')
      .populate('reservationIds')
      .populate('confirmedBy', USER_FIELDS)
      .populate('createdBy', USER_FIELDS)
      .lean();

    if (!order) return res.status(404).json({ error: 'Sales order not found.' });

    return res.json(order);
  } catch (err) {
    console.error('[orderInvoiceController.getSalesOrder] Error:', err);
    return res.status(500).json({ error: 'Failed to fetch sales order.' });
  }
};

const confirmOrder = async (req, res) => {
  try {
    const { id } = req.params;
    const order = await confirmSalesOrder(id, req.user._id, req.organizationId);

    createAuditLog({
      organizationId: req.organizationId,
      actor: req.user._id,
      action: 'sales_order_confirmed',
      entity: 'sales_order',
      entityId: id,
      metadata: { orderNumber: order.orderNumber, stockReserved: order.stockReserved },
      ip: req.ip,
    });

    return res.json({
      message: `Sales Order ${order.orderNumber} confirmed. Inventory stock reserved.`,
      order,
    });
  } catch (err) {
    console.error('[orderInvoiceController.confirmOrder] Error:', err);
    return res.status(500).json({ error: err.message || 'Failed to confirm sales order.' });
  }
};

const cancelOrder = async (req, res) => {
  try {
    const { id } = req.params;
    const { reason = 'Order cancelled by user' } = req.body;

    const order = await cancelSalesOrder(id, req.user._id, req.organizationId, reason);

    createAuditLog({
      organizationId: req.organizationId,
      actor: req.user._id,
      action: 'sales_order_cancelled',
      entity: 'sales_order',
      entityId: id,
      metadata: { orderNumber: order.orderNumber, reason },
      ip: req.ip,
    });

    return res.json({
      message: `Sales Order ${order.orderNumber} cancelled. Any reserved stock has been released.`,
      order,
    });
  } catch (err) {
    console.error('[orderInvoiceController.cancelOrder] Error:', err);
    return res.status(500).json({ error: err.message || 'Failed to cancel sales order.' });
  }
};

// ─────────────────────────────────────────────────────────
// Invoices & Payments
// ─────────────────────────────────────────────────────────
const getInvoices = async (req, res) => {
  try {
    const { status, dealId, companyId, search, page = 1, limit = 50 } = req.query;
    const filter = { isDeleted: false };

    if (status && INVOICE_STATUSES.includes(status)) filter.status = status;
    if (dealId && mongoose.Types.ObjectId.isValid(dealId)) filter.dealId = dealId;
    if (companyId && mongoose.Types.ObjectId.isValid(companyId)) filter.companyId = companyId;

    if (search && String(search).trim()) {
      const rx = new RegExp(escapeRegex(String(search).trim()), 'i');
      filter.$or = [{ invoiceNumber: rx }];
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 50));
    const skip = (pageNum - 1) * limitNum;

    // Evaluate dynamic overdue status for issued/partially_paid invoices past dueDate
    const now = new Date();
    await Invoice.updateMany(
      scopedFilter(req, {
        isDeleted: false,
        status: { $in: ['issued', 'partially_paid'] },
        dueDate: { $lt: now },
      }),
      { $set: { status: 'overdue' } }
    );

    const [invoices, total] = await Promise.all([
      Invoice.find(scopedFilter(req, filter))
        .populate('salesOrderId', 'orderNumber status')
        .populate('quoteId', 'quoteNumber version')
        .populate('dealId', 'dealName amount stage')
        .populate('companyId', 'name industry')
        .populate('contactId', 'fullName email')
        .populate('createdBy', USER_FIELDS)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum)
        .lean(),
      Invoice.countDocuments(scopedFilter(req, filter)),
    ]);

    return res.json({
      invoices,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum),
      },
    });
  } catch (err) {
    console.error('[orderInvoiceController.getInvoices] Error:', err);
    return res.status(500).json({ error: 'Failed to fetch invoices.' });
  }
};

const getInvoice = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: 'Invalid invoice ID.' });
    }

    const invoice = await Invoice.findOne(scopedFilter(req, { _id: id, isDeleted: false }))
      .populate('salesOrderId', 'orderNumber status lineItems')
      .populate('quoteId', 'quoteNumber version')
      .populate('dealId', 'dealName amount stage')
      .populate('companyId', 'name industry phone address')
      .populate('contactId', 'fullName email phone')
      .populate('payments.recordedBy', USER_FIELDS)
      .populate('createdBy', USER_FIELDS)
      .lean();

    if (!invoice) return res.status(404).json({ error: 'Invoice not found.' });

    return res.json(invoice);
  } catch (err) {
    console.error('[orderInvoiceController.getInvoice] Error:', err);
    return res.status(500).json({ error: 'Failed to fetch invoice.' });
  }
};

const createInvoiceEndpoint = async (req, res) => {
  try {
    const invoice = await createInvoice(req.body, req.user._id, req.organizationId);

    createAuditLog({
      organizationId: req.organizationId,
      actor: req.user._id,
      action: 'invoice_created',
      entity: 'invoice',
      entityId: invoice._id,
      metadata: { invoiceNumber: invoice.invoiceNumber, grandTotal: invoice.grandTotal },
      ip: req.ip,
    });

    return res.status(201).json({
      message: `Invoice ${invoice.invoiceNumber} created successfully.`,
      invoice,
    });
  } catch (err) {
    console.error('[orderInvoiceController.createInvoiceEndpoint] Error:', err);
    return res.status(500).json({ error: err.message || 'Failed to create invoice.' });
  }
};

const recordInvoicePaymentEndpoint = async (req, res) => {
  try {
    const { id } = req.params;
    const invoice = await recordPayment(id, req.body, req.user._id, req.organizationId);

    createAuditLog({
      organizationId: req.organizationId,
      actor: req.user._id,
      action: 'invoice_payment_recorded',
      entity: 'invoice',
      entityId: id,
      metadata: {
        invoiceNumber: invoice.invoiceNumber,
        amount: req.body.amount,
        status: invoice.status,
        remainingAmount: invoice.remainingAmount,
      },
      ip: req.ip,
    });

    return res.json({
      message:
        invoice.status === 'paid'
          ? `Payment recorded. Invoice ${invoice.invoiceNumber} is fully settled and linked deal moved to WON!`
          : `Partial payment recorded. Remaining balance: ${invoice.currency} ${invoice.remainingAmount.toFixed(2)}.`,
      invoice,
    });
  } catch (err) {
    console.error('[orderInvoiceController.recordInvoicePaymentEndpoint] Error:', err);
    return res.status(500).json({ error: err.message || 'Failed to record payment.' });
  }
};

// ─────────────────────────────────────────────────────────
// Contracts
// ─────────────────────────────────────────────────────────
const getContracts = async (req, res) => {
  try {
    const { status, companyId, search, expiringSoon } = req.query;
    const filter = { isDeleted: false };

    if (status && CONTRACT_STATUSES.includes(status)) filter.status = status;
    if (companyId && mongoose.Types.ObjectId.isValid(companyId)) filter.companyId = companyId;

    if (search && String(search).trim()) {
      const rx = new RegExp(escapeRegex(String(search).trim()), 'i');
      filter.$or = [{ contractNumber: rx }, { title: rx }];
    }

    if (expiringSoon === 'true') {
      const thirtyDaysAhead = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
      filter.renewalDate = { $lte: thirtyDaysAhead };
      filter.status = 'active';
    }

    const contracts = await Contract.find(scopedFilter(req, filter))
      .populate('dealId', 'dealName amount')
      .populate('companyId', 'name industry')
      .populate('salesOrderId', 'orderNumber grandTotal')
      .populate('quoteId', 'quoteNumber version')
      .populate('createdBy', USER_FIELDS)
      .sort({ renewalDate: 1 })
      .lean();

    return res.json(contracts);
  } catch (err) {
    console.error('[orderInvoiceController.getContracts] Error:', err);
    return res.status(500).json({ error: 'Failed to fetch contracts.' });
  }
};

const getContract = async (req, res) => {
  try {
    const { id } = req.params;
    const contract = await Contract.findOne(scopedFilter(req, { _id: id, isDeleted: false }))
      .populate('dealId', 'dealName amount stage')
      .populate('companyId', 'name industry phone address')
      .populate('salesOrderId', 'orderNumber lineItems')
      .populate('createdBy', USER_FIELDS)
      .lean();

    if (!contract) return res.status(404).json({ error: 'Contract not found.' });

    return res.json(contract);
  } catch (err) {
    console.error('[orderInvoiceController.getContract] Error:', err);
    return res.status(500).json({ error: 'Failed to fetch contract.' });
  }
};

const createContractEndpoint = async (req, res) => {
  try {
    const contract = await createContract(req.body, req.user._id, req.organizationId);

    createAuditLog({
      organizationId: req.organizationId,
      actor: req.user._id,
      action: 'contract_created',
      entity: 'contract',
      entityId: contract._id,
      metadata: { contractNumber: contract.contractNumber, value: contract.value, renewalDate: contract.renewalDate },
      ip: req.ip,
    });

    return res.status(201).json({
      message: `Contract ${contract.contractNumber} generated successfully.`,
      contract,
    });
  } catch (err) {
    console.error('[orderInvoiceController.createContractEndpoint] Error:', err);
    return res.status(500).json({ error: err.message || 'Failed to create contract.' });
  }
};

const updateContract = async (req, res) => {
  try {
    const { id } = req.params;
    const patch = { ...req.body };
    delete patch.organizationId;
    delete patch.isDeleted;

    const contract = await Contract.findOneAndUpdate(
      scopedFilter(req, { _id: id, isDeleted: false }),
      { $set: patch },
      { new: true }
    );

    if (!contract) return res.status(404).json({ error: 'Contract not found.' });

    return res.json(contract);
  } catch (err) {
    console.error('[orderInvoiceController.updateContract] Error:', err);
    return res.status(500).json({ error: 'Failed to update contract.' });
  }
};

const deleteContract = async (req, res) => {
  try {
    const { id } = req.params;
    const contract = await Contract.findOneAndUpdate(
      scopedFilter(req, { _id: id, isDeleted: false }),
      { $set: { isDeleted: true, deletedAt: new Date(), deletedBy: req.user._id } },
      { new: true }
    );

    if (!contract) return res.status(404).json({ error: 'Contract not found.' });

    return res.json({ message: 'Contract deleted successfully.' });
  } catch (err) {
    console.error('[orderInvoiceController.deleteContract] Error:', err);
    return res.status(500).json({ error: 'Failed to delete contract.' });
  }
};

module.exports = {
  getSalesOrders,
  getSalesOrder,
  confirmOrder,
  cancelOrder,
  getInvoices,
  getInvoice,
  createInvoiceEndpoint,
  recordInvoicePaymentEndpoint,
  getContracts,
  getContract,
  createContractEndpoint,
  updateContract,
  deleteContract,
};
