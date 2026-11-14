const mongoose = require('mongoose');

const CAMPAIGN_TYPES = ['email', 'webinar', 'ad', 'event', 'referral', 'other'];
const CAMPAIGN_STATUSES = ['planning', 'active', 'completed', 'cancelled'];

const campaignSchema = new mongoose.Schema(
  {
    organizationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Organization',
      required: [true, 'organizationId is required'],
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Campaign name is required'],
      trim: true,
      maxlength: [150, 'Campaign name cannot exceed 150 characters'],
    },
    type: {
      type: String,
      enum: {
        values: CAMPAIGN_TYPES,
        message: '{VALUE} is not a valid campaign type',
      },
      default: 'email',
    },
    status: {
      type: String,
      enum: {
        values: CAMPAIGN_STATUSES,
        message: '{VALUE} is not a valid campaign status',
      },
      default: 'planning',
      index: true,
    },
    budget: {
      type: Number,
      min: 0,
      default: 0,
    },
    actualCost: {
      type: Number,
      min: 0,
      default: 0,
    },
    expectedRevenue: {
      type: Number,
      min: 0,
      default: 0,
    },
    startDate: {
      type: Date,
      default: null,
    },
    endDate: {
      type: Date,
      default: null,
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
    leadsCount: {
      type: Number,
      default: 0,
    },
    dealsCount: {
      type: Number,
      default: 0,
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

campaignSchema.index({ organizationId: 1, isDeleted: 1, status: 1 });
campaignSchema.index({ organizationId: 1, isDeleted: 1, createdAt: -1 });

module.exports = mongoose.model('Campaign', campaignSchema);
module.exports.CAMPAIGN_TYPES = CAMPAIGN_TYPES;
module.exports.CAMPAIGN_STATUSES = CAMPAIGN_STATUSES;
