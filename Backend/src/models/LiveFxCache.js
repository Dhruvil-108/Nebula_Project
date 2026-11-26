const mongoose = require('mongoose');

const liveFxCacheSchema = new mongoose.Schema(
  {
    baseCurrency: {
      type: String,
      required: true,
      uppercase: true,
      trim: true,
      index: true,
    },
    rates: {
      type: Map,
      of: Number,
      required: true,
    },
    provider: {
      type: String,
      default: 'open.er-api.com',
    },
    lastFetchedAt: {
      type: Date,
      default: Date.now,
    },
    expiresAt: {
      type: Date,
      index: { expires: '1h' },
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('LiveFxCache', liveFxCacheSchema);
