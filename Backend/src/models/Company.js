const mongoose = require('mongoose');

const companySchema = new mongoose.Schema(
  {
    organizationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Organization',
      required: [true, 'organizationId is required'],
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Company name is required'],
      trim: true,
      maxlength: [200, 'Company name cannot exceed 200 characters'],
    },
    industry: {
      type: String,
      trim: true,
      default: '',
    },
    website: {
      type: String,
      trim: true,
      default: '',
    },
    phone: {
      type: String,
      trim: true,
      default: '',
    },
    address: {
      type: String,
      trim: true,
      default: '',
    },
    parentCompanyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      default: null,
      index: true,
    },
    domain: {
      type: String,
      trim: true,
      default: '',
    },
    annualRevenue: {
      type: Number,
      default: 0,
      min: 0,
    },
    employeesCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    healthScore: {
      type: Number,
      default: 100,
      min: 0,
      max: 100,
    },
    healthStatus: {
      type: String,
      enum: ['healthy', 'neutral', 'at_risk', 'critical'],
      default: 'healthy',
      index: true,
    },
    tags: {
      type: [String],
      default: [],
    },
    customFields: {
      type: Map,
      of: mongoose.Schema.Types.Mixed,
      default: {},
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

// Indexes
companySchema.index({ organizationId: 1, isDeleted: 1, name: 1 });
companySchema.index({ organizationId: 1, isDeleted: 1, createdAt: -1 });

module.exports = mongoose.model('Company', companySchema);
