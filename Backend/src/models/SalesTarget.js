const mongoose = require('mongoose');

const commissionTierSchema = new mongoose.Schema(
  {
    minAttainmentPercent: {
      type: Number,
      required: true,
      min: 0,
    },
    commissionPercent: {
      type: Number,
      required: true,
      min: 0,
    },
  },
  { _id: false }
);

const salesTargetSchema = new mongoose.Schema(
  {
    organizationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Organization',
      required: [true, 'organizationId is required'],
      index: true,
    },
    employeeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Employee / Salesperson is required'],
      index: true,
    },
    period: {
      type: String,
      required: [true, 'Target period is required (e.g. 2026-Q1, 2026-03)'],
      trim: true,
      index: true,
    },
    targetAmount: {
      type: Number,
      required: [true, 'Target quota amount is required'],
      min: [0, 'Target amount must be non-negative'],
    },
    achievedAmount: {
      type: Number,
      default: 0,
      min: 0,
    },
    currency: {
      type: String,
      default: 'USD',
      trim: true,
      uppercase: true,
    },
    commissionTiers: {
      type: [commissionTierSchema],
      default: [
        { minAttainmentPercent: 100, commissionPercent: 5 },
        { minAttainmentPercent: 120, commissionPercent: 8 },
      ],
    },
    commissionEarned: {
      type: Number,
      default: 0,
    },
    status: {
      type: String,
      enum: ['active', 'closed'],
      default: 'active',
      index: true,
    },
    notes: {
      type: String,
      default: '',
      trim: true,
    },
    isDeleted: {
      type: Boolean,
      default: false,
      index: true,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

salesTargetSchema.virtual('attainmentPercent').get(function () {
  if (!this.targetAmount || this.targetAmount <= 0) return 0;
  return Math.round((this.achievedAmount / this.targetAmount) * 1000) / 10;
});

salesTargetSchema.index({ organizationId: 1, employeeId: 1, period: 1 });
salesTargetSchema.index({ organizationId: 1, isDeleted: 1, status: 1 });

module.exports = mongoose.model('SalesTarget', salesTargetSchema);
