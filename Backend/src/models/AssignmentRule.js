const mongoose = require('mongoose');

const ASSIGN_TO_TYPES = ['user', 'team', 'territory', 'round_robin'];

const assignmentRuleSchema = new mongoose.Schema(
  {
    organizationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Organization',
      required: [true, 'organizationId is required'],
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Rule name is required'],
      trim: true,
      maxlength: [100, 'Rule name cannot exceed 100 characters'],
    },
    entityType: {
      type: String,
      enum: ['lead', 'deal'],
      default: 'lead',
      index: true,
    },
    criteria: {
      sources: {
        type: [String],
        default: [],
      },
      industries: {
        type: [String],
        default: [],
      },
      countries: {
        type: [String],
        default: [],
      },
    },
    assignToType: {
      type: String,
      enum: {
        values: ASSIGN_TO_TYPES,
        message: '{VALUE} is not a valid assignment target',
      },
      default: 'round_robin',
    },
    targetUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    targetTeamId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'SalesTeam',
      default: null,
    },
    targetTerritoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Territory',
      default: null,
    },
    roundRobinUserIds: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
    lastAssignedIndex: {
      type: Number,
      default: -1,
    },
    priority: {
      type: Number,
      default: 0,
    },
    isActive: {
      type: Boolean,
      default: true,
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

assignmentRuleSchema.index({ organizationId: 1, entityType: 1, isDeleted: 1, isActive: 1, priority: 1 });

module.exports = mongoose.model('AssignmentRule', assignmentRuleSchema);
module.exports.ASSIGN_TO_TYPES = ASSIGN_TO_TYPES;
