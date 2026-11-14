const mongoose = require('mongoose');

const LEAD_SOURCES = ['website', 'referral', 'cold_call', 'social', 'event', 'other'];
const LEAD_STATUSES = ['new', 'contacted', 'qualified', 'converted', 'disqualified'];
// Retained for backward-compatibility with existing legacy code imports
const PIPELINE_STAGES = LEAD_STATUSES;

const leadSchema = new mongoose.Schema(
  {
    organizationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Organization',
      required: [true, 'organizationId is required'],
      index: true,
    },
    leadName: {
      type: String,
      required: [true, 'Lead name is required'],
      trim: true,
      maxlength: [200, 'Lead name cannot exceed 200 characters'],
    },
    company: {
      type: String,
      trim: true,
      default: '',
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      default: '',
    },
    phone: {
      type: String,
      trim: true,
      default: '',
    },
    source: {
      type: String,
      enum: {
        values: LEAD_SOURCES,
        message: '{VALUE} is not a valid lead source',
      },
      default: 'other',
    },
    industry: {
      type: String,
      trim: true,
      default: '',
    },
    status: {
      type: String,
      enum: {
        values: LEAD_STATUSES,
        message: '{VALUE} is not a valid lead status',
      },
      default: 'new',
      index: true,
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    notes: {
      type: String,
      trim: true,
      default: '',
    },
    // Conversion tracking
    convertedDealId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Deal',
      default: null,
    },
    convertedContactId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Contact',
      default: null,
    },
    convertedCompanyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      default: null,
    },
    convertedAt: {
      type: Date,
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

// Compound tenant query indexes
leadSchema.index({ organizationId: 1, isDeleted: 1, status: 1 });
leadSchema.index({ organizationId: 1, isDeleted: 1, owner: 1 });
leadSchema.index({ organizationId: 1, isDeleted: 1, campaignId: 1 });
leadSchema.index({ organizationId: 1, isDeleted: 1, createdAt: -1 });

module.exports = mongoose.model('Lead', leadSchema);
module.exports.LEAD_SOURCES = LEAD_SOURCES;
module.exports.LEAD_STATUSES = LEAD_STATUSES;
module.exports.PIPELINE_STAGES = PIPELINE_STAGES;
