const mongoose = require('mongoose');

const TEMPLATE_CATEGORIES = [
  'general',
  'lead_nurture',
  'follow_up',
  'proposal',
  'contract_renewal',
  'support_ticket',
  'onboarding',
];

const emailTemplateSchema = new mongoose.Schema(
  {
    organizationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Organization',
      required: [true, 'organizationId is required'],
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Template name is required'],
      trim: true,
      maxlength: [150, 'Template name cannot exceed 150 characters'],
    },
    category: {
      type: String,
      enum: TEMPLATE_CATEGORIES,
      default: 'general',
      index: true,
    },
    subject: {
      type: String,
      required: [true, 'Subject line is required'],
      trim: true,
    },
    bodyHtml: {
      type: String,
      required: [true, 'HTML body content is required'],
    },
    bodyText: {
      type: String,
      default: '',
      trim: true,
    },
    mergeFields: {
      type: [String],
      default: [
        'contact.fullName',
        'contact.email',
        'contact.phone',
        'deal.dealName',
        'deal.amount',
        'company.name',
        'user.fullName',
        'quote.quoteNumber',
        'ticket.ticketNumber',
      ],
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

emailTemplateSchema.index({ organizationId: 1, name: 1 });
emailTemplateSchema.index({ organizationId: 1, category: 1, isActive: 1 });

module.exports = {
  EmailTemplate: mongoose.model('EmailTemplate', emailTemplateSchema),
  TEMPLATE_CATEGORIES,
};
