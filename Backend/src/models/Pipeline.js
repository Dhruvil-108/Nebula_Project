const mongoose = require('mongoose');

const pipelineSchema = new mongoose.Schema(
  {
    organizationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Organization',
      required: [true, 'organizationId is required'],
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Pipeline name is required'],
      trim: true,
      maxlength: [100, 'Pipeline name cannot exceed 100 characters'],
    },
    isDefault: {
      type: Boolean,
      default: false,
    },
    description: {
      type: String,
      trim: true,
      default: '',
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

pipelineSchema.index({ organizationId: 1, isDeleted: 1, isDefault: -1 });
pipelineSchema.index({ organizationId: 1, isDeleted: 1, name: 1 });

module.exports = mongoose.model('Pipeline', pipelineSchema);
