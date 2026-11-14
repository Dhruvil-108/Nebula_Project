const mongoose = require('mongoose');

const CONTRACT_STATUSES = [
  'draft',
  'active',
  'renewal_pending',
  'renewed',
  'expired',
  'terminated',
];

const contractSchema = new mongoose.Schema(
  {
    organizationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Organization',
      required: [true, 'organizationId is required'],
      index: true,
    },
    contractNumber: {
      type: String,
      required: [true, 'Contract number is required'],
      trim: true,
    },
    title: {
      type: String,
      required: [true, 'Contract title is required'],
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
      required: [true, 'Company is required'],
      index: true,
    },
    salesOrderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'SalesOrder',
      default: null,
    },
    quoteId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Quote',
      default: null,
    },
    startDate: {
      type: Date,
      required: true,
      default: Date.now,
    },
    endDate: {
      type: Date,
      required: true,
    },
    renewalDate: {
      type: Date,
      required: true,
      index: true,
    },
    noticePeriodDays: {
      type: Number,
      default: 30,
    },
    autoRenew: {
      type: Boolean,
      default: false,
    },
    value: {
      type: Number,
      required: true,
      min: 0,
    },
    currency: {
      type: String,
      default: 'USD',
      trim: true,
      uppercase: true,
    },
    status: {
      type: String,
      enum: CONTRACT_STATUSES,
      default: 'active',
      index: true,
    },
    terms: {
      type: String,
      default: '',
      trim: true,
    },
    notes: {
      type: String,
      default: '',
      trim: true,
    },
    signedAt: {
      type: Date,
      default: null,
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

contractSchema.index({ organizationId: 1, isDeleted: 1, createdAt: -1 });
contractSchema.index({ organizationId: 1, status: 1 });
contractSchema.index({ organizationId: 1, renewalDate: 1 });
contractSchema.index({ organizationId: 1, companyId: 1 });

module.exports = {
  Contract: mongoose.model('Contract', contractSchema),
  CONTRACT_STATUSES,
};
