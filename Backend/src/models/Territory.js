const mongoose = require('mongoose');

const territorySchema = new mongoose.Schema(
  {
    organizationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Organization',
      required: [true, 'organizationId is required'],
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Territory name is required'],
      trim: true,
      maxlength: [100, 'Territory name cannot exceed 100 characters'],
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
    criteria: {
      countries: {
        type: [String],
        default: [],
      },
      states: {
        type: [String],
        default: [],
      },
      industries: {
        type: [String],
        default: [],
      },
    },
    salesTeamId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'SalesTeam',
      default: null,
    },
    assignedUserIds: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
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

territorySchema.index({ organizationId: 1, isDeleted: 1, name: 1 });

module.exports = mongoose.model('Territory', territorySchema);
