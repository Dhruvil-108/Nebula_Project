const mongoose = require('mongoose');

const NOTIFICATION_TYPES = [
  'workflow',
  'escalation',
  'deal_won',
  'approval_requested',
  'approval_outcome',
  'sla_warning',
  'task_due',
  'sequence_step',
  'ticket_assigned',
];

const crmNotificationSchema = new mongoose.Schema(
  {
    organizationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Organization',
      required: [true, 'organizationId is required'],
      index: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    message: {
      type: String,
      required: true,
      trim: true,
    },
    type: {
      type: String,
      enum: NOTIFICATION_TYPES,
      default: 'workflow',
      index: true,
    },
    entityType: {
      type: String,
      default: '',
    },
    entityId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
    },
    linkUrl: {
      type: String,
      default: '',
    },
    isRead: {
      type: Boolean,
      default: false,
      index: true,
    },
    readAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

crmNotificationSchema.index({ organizationId: 1, userId: 1, isRead: 1, createdAt: -1 });

module.exports = {
  CrmNotification: mongoose.model('CrmNotification', crmNotificationSchema),
  NOTIFICATION_TYPES,
};
