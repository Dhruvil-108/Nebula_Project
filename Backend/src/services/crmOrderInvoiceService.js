const mongoose = require('mongoose');
const { SalesOrder } = require('../models/SalesOrder');
const { Invoice } = require('../models/Invoice');
const { Contract } = require('../models/Contract');
const { Quote } = require('../models/Quote');
const Deal = require('../models/Deal');
const Item = require('../models/Item');
const Product = require('../models/Product');
const StockReservation = require('../models/StockReservation');
const SalesTarget = require('../models/SalesTarget');
const Activity = require('../models/Activity');
const Warehouse = require('../models/Warehouse');
const counterService = require('./counterService');
const { runWithTransaction } = require('../utils/transactionRunner');
const { createAuditLog } = require('../utils/audit');

/**
 * Generate a sequential code (e.g. SO-2026-0001, INV-2026-0001, CTR-2026-0001)
 */
async function generateDocNumber(organizationId, prefix = 'SO') {
  const year = new Date().getFullYear();
  let count = 1;
  try {
    const seq = await counterService.getNextSequence(organizationId, prefix.toLowerCase());
    count = seq;
  } catch (_) {
    count = Math.floor(1000 + Math.random() * 9000);
  }
  return `${prefix}-${year}-${String(count).padStart(4, '0')}`;
}

/**
 * Creates a SalesOrder from an accepted Quote within a managed transaction.
 */
async function createOrderFromQuote(quoteIdOrOptions, userId, organizationId) {
  let quoteId = quoteIdOrOptions;
  if (quoteIdOrOptions && typeof quoteIdOrOptions === 'object' && !quoteIdOrOptions._bsontype) {
    quoteId = quoteIdOrOptions.quoteId;
    userId = quoteIdOrOptions.userId;
    organizationId = quoteIdOrOptions.organizationId;
  }

  return runWithTransaction(async (session) => {
    const quote = await Quote.findOne({
      _id: quoteId,
      organizationId,
      isDeleted: false,
    }).session(session);

    if (!quote) throw new Error('Quote not found.');
    if (quote.status !== 'accepted' && quote.status !== 'sent' && quote.status !== 'draft') {
      throw new Error(`Cannot create a Sales Order from a quote with status "${quote.status}".`);
    }

    const orderNumber = await generateDocNumber(organizationId, 'SO');

    const salesOrder = new SalesOrder({
      organizationId,
      orderNumber,
      quoteId: quote._id,
      dealId: quote.dealId,
      companyId: quote.companyId,
      contactId: quote.contactId,
      currency: quote.currency,
      status: 'draft',
      orderDate: new Date(),
      lineItems: quote.lineItems.map((li) => ({
        productId: li.productId || null,
        inventoryItemId: li.inventoryItemId || null,
        description: li.description,
        quantity: li.quantity,
        unitPrice: li.unitPrice,
        discountPercent: li.discountPercent || 0,
        taxPercent: li.taxPercent || 0,
        total: li.total !== undefined ? li.total : (li.lineTotal !== undefined ? li.lineTotal : 0),
      })),
      subtotal: quote.subtotal,
      totalDiscount: quote.totalDiscount,
      totalTax: quote.totalTax,
      grandTotal: quote.grandTotal,
      notes: `Generated from Quote ${quote.quoteNumber}. ${quote.notes || ''}`.trim(),
      createdBy: userId,
    });

    await salesOrder.save({ session });

    // Mark quote as accepted if not already
    if (quote.status !== 'accepted') {
      quote.status = 'accepted';
      await quote.save({ session });
    }

    return salesOrder;
  });
}

/**
 * Confirms a Sales Order and automatically creates stock reservations in the Inventory module.
 */
async function confirmSalesOrder(salesOrderIdOrOptions, userId, organizationId) {
  let salesOrderId = salesOrderIdOrOptions;
  if (salesOrderIdOrOptions && typeof salesOrderIdOrOptions === 'object' && !salesOrderIdOrOptions._bsontype) {
    salesOrderId = salesOrderIdOrOptions.salesOrderId;
    userId = salesOrderIdOrOptions.userId;
    organizationId = salesOrderIdOrOptions.organizationId;
  }

  return runWithTransaction(async (session) => {
    const order = await SalesOrder.findOne({
      _id: salesOrderId,
      organizationId,
      isDeleted: false,
    }).session(session);

    if (!order) throw new Error('Sales order not found.');
    if (order.status !== 'draft') {
      throw new Error(`Cannot confirm an order with status "${order.status}".`);
    }

    order.status = 'confirmed';
    order.confirmedAt = new Date();
    order.confirmedBy = userId;

    const reservationIds = [];
    for (const item of order.lineItems) {
      let invItemId = item.inventoryItemId;
      if (!invItemId && item.productId) {
        const prod = await Product.findOne({ _id: item.productId, organizationId }).session(session);
        if (prod && prod.inventoryItemId) {
          invItemId = prod.inventoryItemId;
        }
      }

      if (invItemId) {
        // Find default warehouse for item or fallback to organization warehouse
        const invItem = await Item.findOne({
          _id: invItemId,
          organizationId,
        }).session(session);

        if (invItem) {
          let warehouseId = invItem.defaultWarehouseId;
          if (!warehouseId) {
            let wh = await Warehouse.findOne({ organizationId, active: true }).session(session);
            if (!wh) {
              const createdWhs = await Warehouse.create(
                [
                  {
                    organizationId,
                    code: 'WH-MAIN-' + Date.now().toString().slice(-4),
                    name: 'Main Distribution Center',
                    isDefault: true,
                    active: true,
                  },
                ],
                { session }
              );
              wh = createdWhs[0];
            }
            warehouseId = wh._id;
          }

          const reservation = new StockReservation({
            organizationId,
            itemId: invItem._id,
            warehouseId,
            reservedQty: item.quantity,
            sourceType: 'sales_order',
            referenceId: order._id,
            status: 'active',
            reservedBy: userId,
          });
          await reservation.save({ session });
          reservationIds.push(reservation._id);
        }
      }
    }

    if (reservationIds.length > 0) {
      order.stockReserved = true;
      order.reservationIds = reservationIds;
    }

    await order.save({ session });
    return order;
  });
}

/**
 * Cancels a Sales Order and releases any active Inventory stock reservations.
 */
async function cancelSalesOrder(salesOrderIdOrOptions, userId, organizationId, cancelReason = '') {
  let salesOrderId = salesOrderIdOrOptions;
  if (salesOrderIdOrOptions && typeof salesOrderIdOrOptions === 'object' && !salesOrderIdOrOptions._bsontype) {
    salesOrderId = salesOrderIdOrOptions.salesOrderId;
    userId = salesOrderIdOrOptions.userId;
    organizationId = salesOrderIdOrOptions.organizationId;
    cancelReason = salesOrderIdOrOptions.reason || salesOrderIdOrOptions.cancelReason || '';
  }

  return runWithTransaction(async (session) => {
    const order = await SalesOrder.findOne({
      _id: salesOrderId,
      organizationId,
      isDeleted: false,
    }).session(session);

    if (!order) throw new Error('Sales order not found.');
    if (order.status === 'cancelled' || order.status === 'fulfilled') {
      throw new Error(`Order is already ${order.status}.`);
    }

    order.status = 'cancelled';
    order.cancelledAt = new Date();
    order.cancelledBy = userId;
    order.cancelReason = cancelReason;

    // Release any active stock reservations in Inventory
    if (order.reservationIds && order.reservationIds.length > 0) {
      await StockReservation.updateMany(
        {
          _id: { $in: order.reservationIds },
          organizationId,
          status: 'active',
        },
        { $set: { status: 'released' } },
        { session }
      );
      order.stockReserved = false;
    }

    await order.save({ session });
    return order;
  });
}

/**
 * Creates an Invoice from a Sales Order or Quote within a transaction.
 */
async function createInvoice(dataOrOptions, userId, organizationId) {
  let data = dataOrOptions;
  if (dataOrOptions && typeof dataOrOptions === 'object' && dataOrOptions.organizationId && !organizationId) {
    organizationId = dataOrOptions.organizationId;
    userId = dataOrOptions.userId;
    data = dataOrOptions;
  }

  return runWithTransaction(async (session) => {
    const { salesOrderId, quoteId, dueDate, paymentTermsDays = 30, notes } = data;

    let source = null;
    let dealId = null;
    let companyId = null;
    let contactId = null;
    let currency = 'USD';
    let lineItems = [];
    let subtotal = 0;
    let totalDiscount = 0;
    let totalTax = 0;
    let grandTotal = 0;

    if (salesOrderId) {
      source = await SalesOrder.findOne({ _id: salesOrderId, organizationId }).session(session);
      if (!source) throw new Error('Sales order not found.');
    } else if (quoteId) {
      source = await Quote.findOne({ _id: quoteId, organizationId }).session(session);
      if (!source) throw new Error('Quote not found.');
    } else {
      throw new Error('Either salesOrderId or quoteId is required to generate an invoice.');
    }

    dealId = source.dealId;
    companyId = source.companyId;
    contactId = source.contactId;
    currency = source.currency;
    lineItems = source.lineItems;
    subtotal = source.subtotal;
    totalDiscount = source.totalDiscount;
    totalTax = source.totalTax;
    grandTotal = source.grandTotal;

    const invoiceNumber = await generateDocNumber(organizationId, 'INV');
    const calculatedDueDate = dueDate
      ? new Date(dueDate)
      : new Date(Date.now() + paymentTermsDays * 24 * 60 * 60 * 1000);

    const invoice = new Invoice({
      organizationId,
      invoiceNumber,
      salesOrderId: salesOrderId || null,
      quoteId: quoteId || null,
      dealId,
      companyId,
      contactId,
      issueDate: new Date(),
      dueDate: calculatedDueDate,
      currency,
      lineItems: lineItems.map((li) => ({
        productId: li.productId || null,
        description: li.description,
        quantity: li.quantity,
        unitPrice: li.unitPrice,
        discountPercent: li.discountPercent || 0,
        taxPercent: li.taxPercent || 0,
        total: li.total,
      })),
      subtotal,
      totalDiscount,
      totalTax,
      grandTotal,
      paidAmount: 0,
      remainingAmount: grandTotal,
      status: 'issued',
      paymentTermsDays,
      notes: notes || '',
      createdBy: userId,
    });

    await invoice.save({ session });
    return invoice;
  });
}

/**
 * Record a Payment against an Invoice with partial payment tracking,
 * automatic transition to 'paid', auto-winning the linked Deal, and updating SalesTarget quotas.
 */
async function recordPayment(invoiceIdOrOptions, paymentData, userId, organizationId) {
  let invoiceId = invoiceIdOrOptions;
  if (invoiceIdOrOptions && typeof invoiceIdOrOptions === 'object' && !invoiceIdOrOptions._bsontype) {
    invoiceId = invoiceIdOrOptions.invoiceId;
    paymentData = invoiceIdOrOptions.paymentData || invoiceIdOrOptions.payment;
    userId = invoiceIdOrOptions.userId;
    organizationId = invoiceIdOrOptions.organizationId;
  }

  return runWithTransaction(async (session) => {
    const { amount, paymentMethod = 'bank_transfer', referenceNumber = '', notes = '' } = paymentData;
    const paymentAmount = Number(amount);

    if (!paymentAmount || paymentAmount <= 0) {
      throw new Error('Valid payment amount greater than 0 is required.');
    }

    const invoice = await Invoice.findOne({
      _id: invoiceId,
      organizationId,
      isDeleted: false,
    }).session(session);

    if (!invoice) throw new Error('Invoice not found.');
    if (invoice.status === 'paid') {
      throw new Error('Invoice is already fully paid.');
    }

    invoice.payments.push({
      amount: paymentAmount,
      paymentDate: new Date(),
      paymentMethod,
      referenceNumber,
      notes,
      recordedBy: userId,
    });

    invoice.paidAmount = Math.round((invoice.paidAmount + paymentAmount) * 100) / 100;
    invoice.remainingAmount = Math.max(0, Math.round((invoice.grandTotal - invoice.paidAmount) * 100) / 100);

    const wasAlreadyPaid = invoice.status === 'paid';
    if (invoice.remainingAmount <= 0) {
      invoice.status = 'paid';
    } else {
      invoice.status = 'partially_paid';
    }

    await invoice.save({ session });

    // ─────────────────────────────────────────────────────────
    // AUTOMATION REQUIREMENT:
    // "Deal moves to won automatically when its invoice is fully paid."
    // ─────────────────────────────────────────────────────────
    if (invoice.status === 'paid' && !wasAlreadyPaid && invoice.dealId) {
      const deal = await Deal.findOne({
        _id: invoice.dealId,
        organizationId,
        isDeleted: false,
      }).session(session);

      if (deal && deal.stage !== 'won') {
        const previousStage = deal.stage;
        deal.stage = 'won';
        deal.wonAt = new Date();
        deal.probability = 100;

        deal.stageHistory.push({
          fromStage: previousStage,
          toStage: 'won',
          changedAt: new Date(),
          changedBy: userId,
          durationSeconds: 0,
        });

        await deal.save({ session });

        // Timeline Activity
        await Activity.create(
          [
            {
              organizationId,
              type: 'note',
              relatedToType: 'deal',
              relatedToId: deal._id,
              content: `Deal automatically closed as WON upon full settlement of Invoice ${invoice.invoiceNumber} (${invoice.currency} ${invoice.grandTotal.toFixed(2)}).`,
              createdBy: userId,
            },
          ],
          { session }
        );

        // ─────────────────────────────────────────────────────────
        // HRMS INTEGRATION:
        // Update SalesTarget and quota attainment for deal salesperson
        // ─────────────────────────────────────────────────────────
        const salespersonId = deal.salesperson || deal.createdBy || userId;

        if (salespersonId) {
          const currentPeriod = `${new Date().getFullYear()}-Q${Math.floor(new Date().getMonth() / 3) + 1}`;
          let target = await SalesTarget.findOne({
            organizationId,
            employeeId: salespersonId,
            status: 'active',
            $or: [
              { period: currentPeriod },
              { period: `Q${Math.floor(new Date().getMonth() / 3) + 1} ${new Date().getFullYear()}` },
              { period: { $regex: new RegExp(`Q${Math.floor(new Date().getMonth() / 3) + 1}`, 'i') } },
            ],
          })
            .sort({ createdAt: -1 })
            .session(session);

          if (!target) {
            target = await SalesTarget.findOne({
              organizationId,
              employeeId: salespersonId,
              status: 'active',
            })
              .sort({ createdAt: -1 })
              .session(session);
          }

          if (target) {
            target.achievedAmount += deal.amount;
            const attainmentPercent = target.targetAmount > 0 ? (target.achievedAmount / target.targetAmount) * 100 : 0;

            // Calculate commission according to tiered rules
            let earnedCommission = 0;
            if (target.commissionTiers && target.commissionTiers.length > 0) {
              const sortedTiers = [...target.commissionTiers].sort((a, b) => b.minAttainmentPercent - a.minAttainmentPercent);
              const eligibleTier = sortedTiers.find((t) => attainmentPercent >= t.minAttainmentPercent);
              if (eligibleTier) {
                earnedCommission = Math.round((target.achievedAmount * (eligibleTier.commissionPercent / 100)) * 100) / 100;
              }
            }

            target.commissionEarned = earnedCommission;
            await target.save({ session });
          }
        }
      }
    }

    return invoice;
  });
}

/**
 * Creates a Contract with renewal date tracking.
 */
async function createContract(contractDataOrOptions, userId, organizationId) {
  let contractData = contractDataOrOptions;
  if (contractDataOrOptions && typeof contractDataOrOptions === 'object' && contractDataOrOptions.organizationId && !organizationId) {
    organizationId = contractDataOrOptions.organizationId;
    userId = contractDataOrOptions.userId;
    contractData = contractDataOrOptions;
  }

  return runWithTransaction(async (session) => {
    const contractNumber = await generateDocNumber(organizationId, 'CTR');

    const contract = new Contract({
      organizationId,
      contractNumber,
      title: contractData.title || `Contract ${contractNumber}`,
      dealId: contractData.dealId || null,
      companyId: contractData.companyId,
      salesOrderId: contractData.salesOrderId || null,
      quoteId: contractData.quoteId || null,
      startDate: contractData.startDate ? new Date(contractData.startDate) : new Date(),
      endDate: new Date(contractData.endDate),
      renewalDate: new Date(contractData.renewalDate || contractData.endDate),
      noticePeriodDays: contractData.noticePeriodDays || 30,
      autoRenew: contractData.autoRenew || false,
      value: Number(contractData.value) || 0,
      currency: contractData.currency || 'USD',
      status: contractData.status || 'active',
      terms: contractData.terms || '',
      notes: contractData.notes || '',
      createdBy: userId,
    });

    await contract.save({ session });
    return contract;
  });
}

module.exports = {
  createOrderFromQuote,
  confirmSalesOrder,
  cancelSalesOrder,
  createInvoice,
  recordPayment,
  createContract,
};
