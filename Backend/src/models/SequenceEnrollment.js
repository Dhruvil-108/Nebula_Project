const mongoose = require('mongoose');

const ENROLLMENT_STATUSES = ['active', 'paused', 'completed', 'cancelled'];

const sequenceEnrollmentSchema = new mongoose.Schema(
  {
    organizationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Organization',
      required: [true, 'organizationId is required'],
      index: true,
    },
    sequenceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'FollowUpSequence',
      required: true,
      index: true,
    },
    targetEntityType: {
      type: String,
      enum: ['lead', 'contact', 'deal'],
      required: true,
    },
    targetEntityId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      index: true,
    },
    currentStepIndex: {
      type: Number,
      default: 0,
    },
    status: {
      type: String,
      enum: ENROLLMENT_STATUSES,
      default: 'active',
      index: true,
    },
    nextRunAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
    completedAt: {
      type: Date,
      default: null,
    },
    enrolledBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    history: [
      {
        stepNumber: Number,
        actionType: String,
        executedAt: { type: Date, default: Date.now },
        status: { type: String, enum: ['success', 'failed', 'skipped'], default: 'success' },
        note: String,
      },
    ],
  },
  { timestamps: true }
);

sequenceEnrollmentSchema.index({ organizationId: 1, targetEntityId: 1, sequenceId: 1 });
sequenceEnrollmentSchema.index({ organizationId: 1, status: 1, nextRunAt: 1 });

module.exports = {
  SequenceEnrollment: mongoose.model('SequenceEnrollment', sequenceEnrollmentSchema),
  ENROLLMENT_STATUSES,
};
