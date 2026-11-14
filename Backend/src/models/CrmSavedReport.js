const mongoose = require('mongoose');

const REPORT_TYPES = [
  'forecast',
  'quota_attainment',
  'funnel_velocity',
  'win_loss',
  'leaderboard',
  'deals_custom',
];

const SCHEDULE_FREQUENCIES = ['on_demand', 'daily', 'weekly', 'monthly'];

const crmSavedReportSchema = new mongoose.Schema(
  {
    organizationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Organization',
      required: [true, 'organizationId is required'],
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Report name is required'],
      trim: true,
      maxlength: [150, 'Report name cannot exceed 150 characters'],
    },
    description: {
      type: String,
      trim: true,
      default: '',
      maxlength: [500, 'Description cannot exceed 500 characters'],
    },
    reportType: {
      type: String,
      enum: REPORT_TYPES,
      required: [true, 'reportType is required'],
      index: true,
    },
    filters: {
      dateRange: {
        period: {
          type: String,
          enum: ['all', 'this_week', 'this_month', 'this_quarter', 'this_year', 'custom'],
          default: 'this_month',
        },
        startDate: { type: Date, default: null },
        endDate: { type: Date, default: null },
      },
      salesperson: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        default: null,
      },
      salesTeamId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'SalesTeam',
        default: null,
      },
      pipelineId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Pipeline',
        default: null,
      },
      stages: {
        type: [String],
        default: [],
      },
      minAmount: {
        type: Number,
        default: null,
      },
      maxAmount: {
        type: Number,
        default: null,
      },
      sources: {
        type: [String],
        default: [],
      },
      lostReasons: {
        type: [String],
        default: [],
      },
      competitors: {
        type: [String],
        default: [],
      },
    },
    frequency: {
      type: String,
      enum: SCHEDULE_FREQUENCIES,
      default: 'on_demand',
    },
    recipients: [
      {
        type: String,
        trim: true,
        lowercase: true,
      },
    ],
    isPublic: {
      type: Boolean,
      default: true,
    },
    isFavorite: {
      type: Boolean,
      default: false,
    },
    lastRunAt: {
      type: Date,
      default: null,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  { timestamps: true }
);

crmSavedReportSchema.index({ organizationId: 1, reportType: 1 });
crmSavedReportSchema.index({ organizationId: 1, createdBy: 1 });
crmSavedReportSchema.index({ organizationId: 1, isFavorite: -1, createdAt: -1 });

module.exports = mongoose.model('CrmSavedReport', crmSavedReportSchema);
module.exports.REPORT_TYPES = REPORT_TYPES;
module.exports.SCHEDULE_FREQUENCIES = SCHEDULE_FREQUENCIES;

