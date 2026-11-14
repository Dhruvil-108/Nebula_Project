const mongoose = require('mongoose');

const crmWorkflowRunLogSchema = new mongoose.Schema(
  {
    organizationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Organization',
      required: [true, 'organizationId is required'],
      index: true,
    },
    workflowId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'CrmWorkflow',
      required: true,
      index: true,
    },
    workflowName: {
      type: String,
      default: '',
    },
    targetEntity: {
      type: String,
      required: true,
    },
    targetId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      index: true,
    },
    triggerType: {
      type: String,
      required: true,
    },
    status: {
      type: String,
      enum: ['success', 'failed', 'skipped'],
      required: true,
      index: true,
    },
    conditionsEvaluated: [
      {
        field: String,
        operator: String,
        expectedValue: mongoose.Schema.Types.Mixed,
        actualValue: mongoose.Schema.Types.Mixed,
        matched: Boolean,
      },
    ],
    actionsExecuted: [
      {
        actionType: String,
        status: { type: String, enum: ['success', 'failed'], default: 'success' },
        resultDetails: mongoose.Schema.Types.Mixed,
        error: String,
      },
    ],
    executionDurationMs: {
      type: Number,
      default: 0,
    },
    errorMessage: {
      type: String,
      default: '',
    },
  },
  { timestamps: true }
);

crmWorkflowRunLogSchema.index({ organizationId: 1, workflowId: 1, createdAt: -1 });
crmWorkflowRunLogSchema.index({ organizationId: 1, targetId: 1, createdAt: -1 });

module.exports = {
  CrmWorkflowRunLog: mongoose.model('CrmWorkflowRunLog', crmWorkflowRunLogSchema),
};
