const mongoose = require('mongoose');

const currencyMigrationLogSchema = new mongoose.Schema(
  {
    organizationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Organization',
      required: true,
      index: true,
    },
    batchId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    initiatedById: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    sourceCurrency: {
      type: String,
      required: true,
      uppercase: true,
      trim: true,
    },
    targetCurrency: {
      type: String,
      required: true,
      uppercase: true,
      trim: true,
    },
    exchangeRate: {
      type: Number,
      required: true,
      min: 0.000001,
    },
    rateSource: {
      type: String,
      enum: ['live_market', 'manual_override', 'benchmark'],
      default: 'live_market',
    },
    liveProviderDetails: {
      providerName: { type: String, default: 'open.er-api.com' },
      fetchedAt: { type: Date, default: Date.now },
    },
    strategy: {
      type: String,
      enum: ['active_records_only', 'full_historical'],
      default: 'active_records_only',
    },
    modulesConverted: [
      {
        type: String,
        enum: ['expenses', 'crm', 'hrms', 'inventory', 'recruitment'],
      },
    ],
    recordsAffected: {
      expenses: { type: Number, default: 0 },
      crm: { type: Number, default: 0 },
      hrms: { type: Number, default: 0 },
      inventory: { type: Number, default: 0 },
      recruitment: { type: Number, default: 0 },
      total: { type: Number, default: 0 },
    },
    totalMonetaryImpact: {
      sourceTotal: { type: Number, default: 0 },
      convertedTotal: { type: Number, default: 0 },
    },
    snapshotId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'CurrencyMigrationSnapshot',
    },
    status: {
      type: String,
      enum: ['completed', 'rolled_back', 'failed'],
      default: 'completed',
    },
    rolledBackAt: {
      type: Date,
      default: null,
    },
    rolledBackById: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    notes: {
      type: String,
      default: '',
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('CurrencyMigrationLog', currencyMigrationLogSchema);
