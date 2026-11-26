const mongoose = require('mongoose');
const { INVITABLE_ROLES } = require('../config/roles');

const VALID_ROLES = INVITABLE_ROLES;

const PARENT_MODULES = [
  'crm',
  'hrms',
  'recruitment',
  'expenses',
  'inventory',
  'analytics',
  'settings',
];

const PARENT_TO_CHILDREN = {
  crm: [
    'crm:leads',
    'crm:pipeline',
    'crm:contacts',
    'crm:companies',
    'crm:deals',
    'crm:quotes',
    'crm:workflows',
    'crm:sequences',
    'crm:tickets',
    'crm:analytics',
    'crm:settings',
  ],
  hrms: [
    'hrms:employees',
    'hrms:org_chart',
    'hrms:attendance',
    'hrms:leave',
    'hrms:payroll',
    'hrms:performance',
    'hrms:lifecycle',
    'hrms:talent_planning',
    'hrms:departments',
    'hrms:holidays',
    'hrms:documents',
    'hrms:ai',
    'hrms:sensitive',
    'hrms:settings',
  ],
  recruitment: [
    'recruitment:requisitions',
    'recruitment:jobs',
    'recruitment:pipeline',
    'recruitment:candidates',
    'recruitment:talent_pools',
    'recruitment:referrals',
    'recruitment:interviews',
    'recruitment:offers',
    'recruitment:analytics',
    'recruitment:compliance',
    'recruitment:settings',
  ],
  expenses: [
    'expenses:my_claims',
    'expenses:approvals',
    'expenses:budgets',
    'expenses:categories',
  ],
  inventory: [
    'inventory:items',
    'inventory:warehouses',
    'inventory:movements',
    'inventory:procurement',
    'inventory:assets',
    'inventory:ai',
    'inventory:analytics',
    'inventory:suppliers',
  ],
  analytics: [
    'analytics:executive',
    'analytics:crm',
    'analytics:hrms',
    'analytics:recruitment',
    'analytics:expenses',
    'analytics:inventory',
    'analytics:ai',
  ],
  settings: [],
};

const CHILD_TO_PARENT = {};
for (const [parent, children] of Object.entries(PARENT_TO_CHILDREN)) {
  for (const child of children) {
    CHILD_TO_PARENT[child] = parent;
  }
}

const VALID_MODULES = [
  ...PARENT_MODULES,
  ...Object.values(PARENT_TO_CHILDREN).flat(),
];

const VALID_ACTIONS = ['view', 'create', 'edit', 'delete', 'approve', 'export', 'manage_settings'];

const permissionSchema = new mongoose.Schema(
  {
    organizationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Organization',
      required: [true, 'organizationId is required'],
      index: true,
    },
    role: {
      type: String,
      enum: VALID_ROLES,
      required: [true, 'Role is required'],
    },
    module: {
      type: String,
      enum: VALID_MODULES,
      required: [true, 'Module is required'],
    },
    enabled: {
      type: Boolean,
      default: true,
    },
    actions: {
      type: [String],
      enum: VALID_ACTIONS,
      default: ['view'],
    },
  },
  { timestamps: true }
);

// Ensure one entry per (organizationId, role, module)
permissionSchema.index({ organizationId: 1, role: 1, module: 1 }, { unique: true });

module.exports = {
  Permission: mongoose.model('Permission', permissionSchema),
  VALID_ROLES,
  PARENT_MODULES,
  PARENT_TO_CHILDREN,
  CHILD_TO_PARENT,
  VALID_MODULES,
  VALID_ACTIONS,
};
