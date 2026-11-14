const mongoose = require('mongoose');

const INSIGHT_TYPES = [
  'lead_score',
  'deal_risk',
  'stalled_deal',
  'next_best_action',
  'email_assist',
  'meeting_notes_summary',
  'ask_crm_filter',
  'duplicate_merge',
  'lead_enrichment',
  'quote_builder',
  'forecast_narrative',
  'account_360_summary',
  'daily_briefing',
];

const ENTITY_TYPES = [
  'lead',
  'deal',
  'contact',
  'company',
  'quote',
  'forecast',
  'dashboard',
  'general',
];

const aiInsightSchema = new mongoose.Schema(
  {
    organizationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Organization',
      required: [true, 'organizationId is required'],
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    insightType: {
      type: String,
      enum: INSIGHT_TYPES,
      required: [true, 'insightType is required'],
      index: true,
    },
    entityType: {
      type: String,
      enum: ENTITY_TYPES,
      default: 'general',
      index: true,
    },
    entityId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    suggestion: {
      type: String,
      default: '',
      trim: true,
    },
    whyExplanation: {
      type: String,
      default: '',
      trim: true,
    },
    data: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    status: {
      type: String,
      enum: ['pending', 'accepted', 'dismissed', 'edited'],
      default: 'pending',
      index: true,
    },
    feedback: {
      action: {
        type: String,
        enum: ['accepted', 'dismissed', 'edited'],
      },
      actionAt: {
        type: Date,
      },
      actionBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
      notes: {
        type: String,
        trim: true,
      },
      editedPayload: {
        type: mongoose.Schema.Types.Mixed,
      },
    },
    inputHash: {
      type: String,
      index: true,
    },
    provider: {
      type: String,
      default: 'gemini',
    },
    model: {
      type: String,
      default: 'gemini-flash-latest',
    },
    isRulesFallback: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

aiInsightSchema.index({ organizationId: 1, insightType: 1, entityId: 1, status: 1 });
aiInsightSchema.index({ organizationId: 1, createdAt: -1 });

module.exports = mongoose.model('AIInsight', aiInsightSchema);
