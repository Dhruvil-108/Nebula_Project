const mongoose = require('mongoose');

const pipelineStageSchema = new mongoose.Schema(
  {
    organizationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Organization',
      required: [true, 'organizationId is required'],
      index: true,
    },
    pipelineId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Pipeline',
      required: [true, 'pipelineId is required'],
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Stage name is required'],
      trim: true,
      maxlength: [100, 'Stage name cannot exceed 100 characters'],
    },
    key: {
      type: String,
      required: [true, 'Stage key is required'],
      trim: true,
      lowercase: true,
      maxlength: [50, 'Stage key cannot exceed 50 characters'],
    },
    order: {
      type: Number,
      default: 0,
    },
    probability: {
      type: Number,
      min: [0, 'Probability cannot be negative'],
      max: [100, 'Probability cannot exceed 100'],
      default: 10,
    },
    isWon: {
      type: Boolean,
      default: false,
    },
    isLost: {
      type: Boolean,
      default: false,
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
    deletedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  { timestamps: true }
);

pipelineStageSchema.index({ organizationId: 1, pipelineId: 1, isDeleted: 1, order: 1 });
pipelineStageSchema.index({ organizationId: 1, pipelineId: 1, key: 1 });

module.exports = mongoose.model('PipelineStage', pipelineStageSchema);
