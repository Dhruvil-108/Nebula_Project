const mongoose = require('mongoose');

const analyticsDailyRollupSchema = new mongoose.Schema(
  {
    organizationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Organization',
      required: true,
      index: true,
    },
    date: {
      type: Date,
      required: true,
      index: true,
    },
    scope: {
      type: String,
      enum: ['tenant', 'company', 'user'],
      default: 'tenant',
      index: true,
    },
    entityId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
      index: true,
    },
    module: {
      type: String,
      enum: ['crm', 'recruitment', 'expenses', 'inventory', 'hrms', 'ai', 'executive'],
      required: true,
      index: true,
    },
    metrics: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  {
    timestamps: true,
  }
);

analyticsDailyRollupSchema.index(
  { organizationId: 1, date: 1, scope: 1, module: 1, entityId: 1 },
  { unique: true }
);

module.exports = mongoose.model('AnalyticsDailyRollup', analyticsDailyRollupSchema);
