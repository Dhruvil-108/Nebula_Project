const mongoose = require('mongoose');

const crmSettingsSchema = new mongoose.Schema(
  {
    organizationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Organization',
      required: [true, 'organizationId is required'],
      unique: true,
      index: true,
    },
    currency: {
      type: String,
      default: 'USD',
      trim: true,
    },
    quoteDiscountApprovalThreshold: {
      type: Number,
      default: 15, // Any discount > 15% requires manager approval
      min: [0, 'Threshold cannot be negative'],
      max: [100, 'Threshold cannot exceed 100'],
    },
    defaultPaymentTermsDays: {
      type: Number,
      default: 30,
      min: [1, 'Payment terms must be at least 1 day'],
    },
    dealLossReasons: {
      type: [String],
      default: [
        'Competitor selected',
        'Budget constraints',
        'Feature gap',
        'Project postponed / cancelled',
        'No response / unresponsive',
        'Pricing too high',
      ],
    },
    aiEnabled: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

crmSettingsSchema.index({ organizationId: 1 });

module.exports = mongoose.model('CrmSettings', crmSettingsSchema);
