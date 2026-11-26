const mongoose = require('mongoose');

const currencyMigrationSnapshotSchema = new mongoose.Schema(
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
      index: true,
    },
    previousBaseCurrency: {
      type: String,
      required: true,
    },
    previousCurrencySymbol: {
      type: String,
      default: '$',
    },
    // Backed up document records mapped by collection name
    records: {
      expenses: { type: Array, default: [] },
      crm: { type: Array, default: [] },
      hrms: { type: Array, default: [] },
      inventory: { type: Array, default: [] },
      recruitment: { type: Array, default: [] },
    },
    createdAt: {
      type: Date,
      default: Date.now,
      expires: '7d', // Snapshots retained for 7 days
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('CurrencyMigrationSnapshot', currencyMigrationSnapshotSchema);
