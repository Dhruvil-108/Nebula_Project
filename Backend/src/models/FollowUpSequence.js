const mongoose = require('mongoose');

const sequenceStepSchema = new mongoose.Schema(
  {
    stepNumber: {
      type: Number,
      required: true,
      min: 1,
    },
    delayDays: {
      type: Number,
      default: 0,
      min: 0,
    },
    delayHours: {
      type: Number,
      default: 0,
      min: 0,
    },
    actionType: {
      type: String,
      enum: ['send_email', 'create_task', 'notify_rep'],
      required: true,
      default: 'send_email',
    },
    templateId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'EmailTemplate',
      default: null,
    },
    taskTitle: {
      type: String,
      default: '',
      trim: true,
    },
    taskPriority: {
      type: String,
      enum: ['low', 'medium', 'high', 'urgent'],
      default: 'medium',
    },
    isAutomated: {
      type: Boolean,
      default: true,
    },
  },
  { _id: false }
);

const followUpSequenceSchema = new mongoose.Schema(
  {
    organizationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Organization',
      required: [true, 'organizationId is required'],
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Sequence name is required'],
      trim: true,
      maxlength: [150, 'Sequence name cannot exceed 150 characters'],
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
    targetEntityType: {
      type: String,
      enum: ['lead', 'contact', 'deal'],
      required: true,
      default: 'lead',
      index: true,
    },
    triggerType: {
      type: String,
      enum: ['manual', 'stage_change', 'lead_created'],
      default: 'manual',
    },
    steps: {
      type: [sequenceStepSchema],
      default: [],
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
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

followUpSequenceSchema.index({ organizationId: 1, targetEntityType: 1, isActive: 1 });

module.exports = {
  FollowUpSequence: mongoose.model('FollowUpSequence', followUpSequenceSchema),
};
