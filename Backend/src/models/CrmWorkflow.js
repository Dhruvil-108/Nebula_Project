const mongoose = require('mongoose');

const WORKFLOW_TARGET_ENTITIES = [
  'lead',
  'deal',
  'contact',
  'company',
  'quote',
  'sales_order',
  'invoice',
  'ticket',
  'task',
];

const TRIGGER_TYPES = [
  'record_created',
  'record_updated',
  'stage_changed',
  'time_based',
];

const CONDITION_OPERATORS = [
  'equals',
  'not_equals',
  'greater_than',
  'less_than',
  'contains',
  'in',
  'not_in',
  'is_empty',
  'is_not_empty',
];

const ACTION_TYPES = [
  'create_task',
  'send_email',
  'notify',
  'assign_owner',
  'update_field',
];

const conditionSchema = new mongoose.Schema(
  {
    field: {
      type: String,
      required: true,
      trim: true,
    },
    operator: {
      type: String,
      enum: CONDITION_OPERATORS,
      default: 'equals',
    },
    value: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
  },
  { _id: false }
);

const actionSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ACTION_TYPES,
      required: true,
    },
    // Configuration for "create_task"
    taskTitle: { type: String, default: '', trim: true },
    taskDueDays: { type: Number, default: 2 },
    taskPriority: { type: String, enum: ['low', 'medium', 'high', 'urgent'], default: 'medium' },
    taskAssignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },

    // Configuration for "send_email"
    emailTemplateId: { type: mongoose.Schema.Types.ObjectId, ref: 'EmailTemplate', default: null },
    emailSubject: { type: String, default: '', trim: true },
    emailBody: { type: String, default: '', trim: true },
    recipientType: {
      type: String,
      enum: ['contact', 'owner', 'manager', 'custom_email'],
      default: 'contact',
    },
    customRecipientEmail: { type: String, default: '', trim: true },

    // Configuration for "notify"
    notifyTitle: { type: String, default: '', trim: true },
    notifyMessage: { type: String, default: '', trim: true },
    notifyTarget: {
      type: String,
      enum: ['owner', 'assigned_rep', 'manager', 'specific_user'],
      default: 'owner',
    },
    notifyUserId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },

    // Configuration for "assign_owner"
    assignMethod: {
      type: String,
      enum: ['specific_user', 'round_robin_team', 'territory_rule'],
      default: 'specific_user',
    },
    assignedUserId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    assignedTeamId: { type: mongoose.Schema.Types.ObjectId, ref: 'SalesTeam', default: null },

    // Configuration for "update_field"
    updateField: { type: String, default: '', trim: true },
    updateValue: { type: mongoose.Schema.Types.Mixed, default: null },
  },
  { _id: false }
);

const crmWorkflowSchema = new mongoose.Schema(
  {
    organizationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Organization',
      required: [true, 'organizationId is required'],
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Workflow name is required'],
      trim: true,
      maxlength: [150, 'Workflow name cannot exceed 150 characters'],
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
    targetEntity: {
      type: String,
      enum: WORKFLOW_TARGET_ENTITIES,
      required: true,
      index: true,
    },
    trigger: {
      type: {
        type: String,
        enum: TRIGGER_TYPES,
        required: true,
        default: 'record_created',
      },
      // For stage_changed or record_updated triggers
      field: { type: String, default: '' },
      fromValue: { type: mongoose.Schema.Types.Mixed, default: null },
      toValue: { type: mongoose.Schema.Types.Mixed, default: null },
      // For time_based triggers
      hoursAfter: { type: Number, default: 0 },
      timeReferenceField: { type: String, default: 'createdAt' }, // e.g., 'dueDate', 'createdAt', 'lastActivityAt'
    },
    conditions: {
      type: [conditionSchema],
      default: [],
    },
    actions: {
      type: [actionSchema],
      default: [],
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    runCount: {
      type: Number,
      default: 0,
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
    isDeleted: {
      type: Boolean,
      default: false,
      index: true,
    },
    deletedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

crmWorkflowSchema.index({ organizationId: 1, targetEntity: 1, isActive: 1 });
crmWorkflowSchema.index({ organizationId: 1, 'trigger.type': 1, isActive: 1 });

module.exports = {
  CrmWorkflow: mongoose.model('CrmWorkflow', crmWorkflowSchema),
  WORKFLOW_TARGET_ENTITIES,
  TRIGGER_TYPES,
  ACTION_TYPES,
};
