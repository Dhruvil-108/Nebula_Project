const mongoose = require('mongoose');

const QUOTE_STATUSES = [
  'draft',
  'pending_approval',
  'sent',
  'accepted',
  'rejected',
  'overdue',
  'paid',
];

const quoteLineItemSchema = new mongoose.Schema(
  {
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      default: null,
    },
    inventoryItemId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Item',
      default: null,
    },
    inventoryAvailableQty: {
      type: Number,
      default: null,
    },
    description: {
      type: String,
      required: [true, 'Line item description is required'],
      trim: true,
    },
    quantity: {
      type: Number,
      required: [true, 'Line item quantity is required'],
      min: [1, 'Quantity must be at least 1'],
      default: 1,
    },
    unitPrice: {
      type: Number,
      required: [true, 'Unit price is required'],
      min: [0, 'Unit price must be non-negative'],
      default: 0,
    },
    discountPercent: {
      type: Number,
      default: 0,
      min: [0, 'Discount cannot be negative'],
      max: [100, 'Discount cannot exceed 100%'],
    },
    taxPercent: {
      type: Number,
      default: 0,
      min: [0, 'Tax cannot be negative'],
    },
    total: {
      type: Number,
      required: true,
      default: 0,
    },
  },
  { _id: false }
);

const quoteSchema = new mongoose.Schema(
  {
    organizationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Organization',
      required: [true, 'organizationId is required'],
      index: true,
    },
    quoteNumber: {
      type: String,
      required: [true, 'Quote number is required'],
      trim: true,
    },
    version: {
      type: Number,
      default: 1,
      min: 1,
    },
    parentQuoteId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Quote',
      default: null,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Quote title is required'],
      trim: true,
      maxlength: 250,
    },
    dealId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Deal',
      default: null,
      index: true,
    },
    companyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      default: null,
      index: true,
    },
    contactId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Contact',
      default: null,
    },
    status: {
      type: String,
      enum: QUOTE_STATUSES,
      default: 'draft',
      index: true,
    },
    issueDate: {
      type: Date,
      default: Date.now,
    },
    expiryDate: {
      type: Date,
      default: () => new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    },
    lineItems: {
      type: [quoteLineItemSchema],
      default: [],
    },
    subtotal: {
      type: Number,
      default: 0,
    },
    totalDiscount: {
      type: Number,
      default: 0,
    },
    totalTax: {
      type: Number,
      default: 0,
    },
    grandTotal: {
      type: Number,
      default: 0,
    },
    currency: {
      type: String,
      default: 'USD',
      trim: true,
    },
    // Offer band / role-based discount governance
    discountGovernance: {
      maxDiscountPercent: { type: Number, default: 0 },
      requestedDiscountPercent: { type: Number, default: 0 },
      thresholdPercent: { type: Number, default: 15 },
      isDeviation: { type: Boolean, default: false },
      approverRoleRequired: { type: String, default: 'sales_manager' },
      justification: { type: String, default: '', trim: true },
    },
    terms: {
      type: String,
      default: 'Net 30 days. Valid for 30 days from date of issue.',
      trim: true,
    },
    notes: {
      type: String,
      default: '',
      trim: true,
    },
    // Send tracking
    sentAt: {
      type: Date,
      default: null,
    },
    sentToEmail: {
      type: String,
      default: '',
      trim: true,
    },
    // E-Sign Acceptance
    eSign: {
      signedAt: { type: Date, default: null },
      signerName: { type: String, default: '', trim: true },
      signerEmail: { type: String, default: '', trim: true },
      signatureData: { type: String, default: '' },
      signerIp: { type: String, default: '', trim: true },
    },
    approvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    approvedAt: {
      type: Date,
      default: null,
    },
    rejectionReason: {
      type: String,
      default: '',
      trim: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    isDeleted: {
      type: Boolean,
      default: false,
      index: true,
    },
    deletedAt: {
      type: Date,
      default: null,
    },
    deletedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  { timestamps: true }
);

// Compound indexes strictly starting with organizationId
quoteSchema.index({ organizationId: 1, isDeleted: 1, createdAt: -1 });
quoteSchema.index({ organizationId: 1, status: 1 });
quoteSchema.index({ organizationId: 1, quoteNumber: 1, version: -1 });
quoteSchema.index({ organizationId: 1, dealId: 1 });
quoteSchema.index({ organizationId: 1, companyId: 1 });

module.exports = {
  Quote: mongoose.model('Quote', quoteSchema),
  QUOTE_STATUSES,
};
