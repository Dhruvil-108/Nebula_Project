const mongoose = require('mongoose');

const DEFAULT_DEAL_STAGES = ['new', 'contacted', 'qualified', 'proposal', 'negotiation', 'won', 'lost'];

const stageHistorySchema = new mongoose.Schema(
  {
    fromStage: {
      type: String,
      default: '',
    },
    toStage: {
      type: String,
      required: true,
    },
    changedAt: {
      type: Date,
      default: Date.now,
    },
    changedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    durationSeconds: {
      type: Number,
      default: 0,
    },
  },
  { _id: false }
);

const dealSchema = new mongoose.Schema(
  {
    organizationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Organization',
      required: [true, 'organizationId is required'],
      index: true,
    },
    pipelineId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Pipeline',
      default: null,
      index: true,
    },
    dealName: {
      type: String,
      required: [true, 'Deal name is required'],
      trim: true,
      maxlength: [200, 'Deal name cannot exceed 200 characters'],
    },
    companyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      default: null,
    },
    contactId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Contact',
      default: null,
    },
    amount: {
      type: Number,
      required: [true, 'Deal amount is required'],
      min: [0, 'Deal amount cannot be negative'],
    },
    probability: {
      type: Number,
      min: 0,
      max: 100,
      default: 10,
    },
    expectedCloseDate: {
      type: Date,
      default: null,
    },
    stage: {
      type: String,
      required: [true, 'Deal stage is required'],
      default: 'new',
      index: true,
    },
    stageHistory: {
      type: [stageHistorySchema],
      default: [],
    },
    lostReason: {
      type: String,
      trim: true,
      default: '',
    },
    competitor: {
      type: String,
      trim: true,
      default: '',
    },
    wonAt: {
      type: Date,
      default: null,
    },
    salesperson: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    // Tags & Extensibility
    tags: {
      type: [String],
      default: [],
    },
    customFields: {
      type: Map,
      of: mongoose.Schema.Types.Mixed,
      default: {},
    },
    // Marketing & Territory
    campaignId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Campaign',
      default: null,
    },
    salesTeamId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'SalesTeam',
      default: null,
    },
    territoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Territory',
      default: null,
    },
    // Soft Delete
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

// Indexes
dealSchema.index({ organizationId: 1, isDeleted: 1, pipelineId: 1, stage: 1 });
dealSchema.index({ organizationId: 1, isDeleted: 1, salesperson: 1 });
dealSchema.index({ organizationId: 1, isDeleted: 1, campaignId: 1 });
dealSchema.index({ organizationId: 1, isDeleted: 1, createdAt: -1 });

module.exports = mongoose.model('Deal', dealSchema);
module.exports.DEAL_STAGES = DEFAULT_DEAL_STAGES;
