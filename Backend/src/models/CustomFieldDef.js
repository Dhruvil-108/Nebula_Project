const mongoose = require('mongoose');

const FIELD_TYPES = ['text', 'number', 'date', 'select', 'boolean'];
const ENTITY_TYPES = ['lead', 'deal', 'contact', 'company'];

const customFieldDefSchema = new mongoose.Schema(
  {
    organizationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Organization',
      required: [true, 'organizationId is required'],
      index: true,
    },
    entityType: {
      type: String,
      enum: {
        values: ENTITY_TYPES,
        message: '{VALUE} is not a valid entity type',
      },
      required: [true, 'entityType is required'],
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Field key name is required'],
      trim: true,
      lowercase: true,
      maxlength: [50, 'Field key name cannot exceed 50 characters'],
    },
    label: {
      type: String,
      required: [true, 'Field label is required'],
      trim: true,
      maxlength: [100, 'Field label cannot exceed 100 characters'],
    },
    type: {
      type: String,
      enum: {
        values: FIELD_TYPES,
        message: '{VALUE} is not a valid field type',
      },
      default: 'text',
    },
    options: {
      type: [String],
      default: [],
    },
    required: {
      type: Boolean,
      default: false,
    },
    order: {
      type: Number,
      default: 0,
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

customFieldDefSchema.index({ organizationId: 1, entityType: 1, isDeleted: 1, order: 1 });
customFieldDefSchema.index({ organizationId: 1, entityType: 1, name: 1 }, { unique: true });

module.exports = mongoose.model('CustomFieldDef', customFieldDefSchema);
module.exports.FIELD_TYPES = FIELD_TYPES;
module.exports.ENTITY_TYPES = ENTITY_TYPES;
