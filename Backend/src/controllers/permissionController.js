const {
  Permission,
  VALID_ROLES,
  PARENT_MODULES,
  PARENT_TO_CHILDREN,
  CHILD_TO_PARENT,
  VALID_MODULES,
  VALID_ACTIONS,
} = require('../models/Permission');
const User = require('../models/User');

/**
 * Returns default baseline permissions for any (role, module) pair
 * if not explicitly stored in the database.
 * Strictly adheres to: A child sub-module cannot be enabled if its parent is disabled.
 */
function getDefaultActions(role, module) {
  // If this is a child sub-module, enforce parent module dependency first
  const parentModule = CHILD_TO_PARENT[module];
  if (parentModule) {
    const parentDef = getDefaultActions(role, parentModule);
    if (!parentDef.enabled) {
      return { enabled: false, actions: [] };
    }
  }

  // 1. Admin: full access to everything
  if (role === 'admin') {
    return {
      enabled: true,
      actions: ['view', 'create', 'edit', 'delete', 'approve', 'export', 'manage_settings'],
    };
  }

  // 2. Manager
  if (role === 'manager') {
    // If it's a parent module
    if (PARENT_MODULES.includes(module)) {
      const isCore = ['crm', 'hrms', 'recruitment', 'expenses', 'inventory', 'analytics'].includes(module);
      return {
        enabled: isCore,
        actions: isCore ? ['view', 'create', 'edit', 'approve', 'export'] : [],
      };
    }

    // Child modules under permitted parents
    if (module === 'hrms:sensitive') {
      return { enabled: false, actions: [] }; // Sensitive data restricted
    }
    return {
      enabled: true,
      actions: ['view', 'create', 'edit', 'approve', 'export'],
    };
  }

  // 3. HR
  if (role === 'hr') {
    if (PARENT_MODULES.includes(module)) {
      const isAllowed = ['hrms', 'recruitment'].includes(module);
      return {
        enabled: isAllowed,
        actions: isAllowed ? ['view', 'create', 'edit', 'approve', 'export'] : [],
      };
    }
    if (module.startsWith('hrms:') || module.startsWith('recruitment:')) {
      return {
        enabled: true,
        actions: ['view', 'create', 'edit', 'approve', 'export'],
      };
    }
    return { enabled: false, actions: [] };
  }

  // 4. Recruiter
  if (role === 'recruiter') {
    if (module === 'recruitment') {
      return { enabled: true, actions: ['view', 'create', 'edit', 'export'] };
    }
    if (module.startsWith('recruitment:')) {
      const restricted = ['recruitment:compliance', 'recruitment:settings'];
      const allowed = !restricted.includes(module);
      return {
        enabled: allowed,
        actions: allowed ? ['view', 'create', 'edit'] : [],
      };
    }
    return { enabled: false, actions: [] };
  }

  // 5. Sales
  if (role === 'sales') {
    if (module === 'crm') {
      return { enabled: true, actions: ['view', 'create', 'edit', 'export'] };
    }
    if (module === 'analytics') {
      return { enabled: true, actions: ['view'] };
    }
    if (module.startsWith('crm:')) {
      const isSalesCrm = [
        'crm:leads',
        'crm:pipeline',
        'crm:contacts',
        'crm:companies',
        'crm:deals',
        'crm:quotes',
        'crm:sequences',
        'crm:analytics',
      ].includes(module);
      return {
        enabled: isSalesCrm,
        actions: isSalesCrm ? ['view', 'create', 'edit'] : [],
      };
    }
    if (module === 'analytics:crm') {
      return { enabled: true, actions: ['view'] };
    }
    return { enabled: false, actions: [] };
  }

  // 6. Finance
  if (role === 'finance') {
    if (module === 'expenses') {
      return { enabled: true, actions: ['view', 'create', 'edit', 'delete', 'approve', 'export'] };
    }
    if (module === 'analytics') {
      return { enabled: true, actions: ['view', 'export'] };
    }
    if (module.startsWith('expenses:')) {
      return { enabled: true, actions: ['view', 'create', 'edit', 'delete', 'approve'] };
    }
    if (['analytics:expenses', 'analytics:inventory', 'analytics:executive'].includes(module)) {
      return { enabled: true, actions: ['view'] };
    }
    return { enabled: false, actions: [] };
  }

  // 7. Inventory Manager / Admin
  if (role === 'inventory_manager' || role === 'inventory_admin') {
    if (module === 'inventory') {
      return { enabled: true, actions: ['view', 'create', 'edit', 'delete', 'approve', 'export'] };
    }
    if (module === 'analytics') {
      return { enabled: true, actions: ['view'] };
    }
    if (module.startsWith('inventory:')) {
      return { enabled: true, actions: ['view', 'create', 'edit', 'delete', 'approve'] };
    }
    if (module === 'analytics:inventory') {
      return { enabled: true, actions: ['view'] };
    }
    return { enabled: false, actions: [] };
  }

  if (role === 'warehouse_manager') {
    if (module === 'inventory') {
      return { enabled: true, actions: ['view', 'create', 'edit', 'approve'] };
    }
    if (module.startsWith('inventory:')) {
      const allowed = ['inventory:items', 'inventory:warehouses', 'inventory:movements', 'inventory:assets'].includes(module);
      return { enabled: allowed, actions: allowed ? ['view', 'create', 'edit', 'approve'] : [] };
    }
    return { enabled: false, actions: [] };
  }

  if (role === 'storekeeper' || role === 'procurement_officer') {
    if (module === 'inventory') {
      return { enabled: true, actions: ['view', 'create', 'edit'] };
    }
    if (module.startsWith('inventory:')) {
      const allowed = ['inventory:items', 'inventory:movements', 'inventory:procurement'].includes(module);
      return { enabled: allowed, actions: allowed ? ['view', 'create'] : [] };
    }
    return { enabled: false, actions: [] };
  }

  if (role === 'auditor') {
    if (['inventory', 'expenses', 'analytics'].includes(module)) {
      return { enabled: true, actions: ['view', 'export'] };
    }
    if (module.startsWith('inventory:') || module.startsWith('expenses:') || module.startsWith('analytics:')) {
      return { enabled: true, actions: ['view'] };
    }
    return { enabled: false, actions: [] };
  }

  // 8. Employee / Intern
  if (role === 'employee' || role === 'intern') {
    if (module === 'hrms') {
      return { enabled: true, actions: ['view'] };
    }
    if (module === 'expenses') {
      return { enabled: true, actions: ['view', 'create'] };
    }
    if (['hrms:attendance', 'hrms:leave', 'hrms:holidays', 'hrms:documents'].includes(module)) {
      return { enabled: true, actions: ['view'] };
    }
    if (module === 'expenses:my_claims') {
      return { enabled: true, actions: ['view', 'create'] };
    }
    return { enabled: false, actions: [] };
  }

  return { enabled: false, actions: [] };
}

/**
 * GET /api/v1/permissions/catalog
 * Retrieves the catalog of modules, actions, and roles available in the organization.
 */
const getCatalog = async (req, res) => {
  try {
    const orgId = req.organizationId;
    const userRoles = await User.distinct('role', {
      organizationId: orgId,
      status: { $ne: 'disabled' },
    });

    // Roles that currently have active user accounts in the organization
    const activeRoles = VALID_ROLES.filter((role) => userRoles.includes(role));

    // Return all configurable roles so Super Admin can pre-configure any role anytime
    const includeAll = req.query.all !== 'false';
    const roles = includeAll ? VALID_ROLES : (activeRoles.length > 0 ? activeRoles : VALID_ROLES);

    return res.json({
      modules: VALID_MODULES,
      parentModules: PARENT_MODULES,
      parentToChildren: PARENT_TO_CHILDREN,
      childToParent: CHILD_TO_PARENT,
      actions: VALID_ACTIONS,
      roles,
      activeRoles,
    });
  } catch (err) {
    console.error('[getCatalog Error]', err);
    return res.status(500).json({ error: 'Failed to retrieve permissions catalog.' });
  }
};

/**
 * GET /api/v1/permissions
 * Retrieves the organization's current permission matrix for roles with available accounts.
 * Always guarantees: if a parent module is disabled in DB, its child submodules return enabled: false.
 */
const getPermissions = async (req, res) => {
  try {
    const orgId = req.organizationId;

    const userRoles = await User.distinct('role', {
      organizationId: orgId,
      status: { $ne: 'disabled' },
    });
    const activeRoles = VALID_ROLES.filter((role) => userRoles.includes(role));

    const includeAll = req.query.all !== 'false';
    const targetRoles = includeAll ? VALID_ROLES : (activeRoles.length > 0 ? activeRoles : VALID_ROLES);

    const existing = await Permission.find({
      organizationId: orgId,
      role: { $in: targetRoles },
    }).lean();

    const existingMap = new Map();
    existing.forEach((p) => {
      existingMap.set(`${p.role}:${p.module}`, p);
    });

    const matrix = [];

    for (const role of targetRoles) {
      // First pass: resolve parent module enabled states for this role
      const parentEnabledState = {};
      for (const parent of PARENT_MODULES) {
        const key = `${role}:${parent}`;
        if (existingMap.has(key)) {
          parentEnabledState[parent] = existingMap.get(key).enabled;
        } else {
          parentEnabledState[parent] = getDefaultActions(role, parent).enabled;
        }
      }

      for (const module of VALID_MODULES) {
        const key = `${role}:${module}`;
        const parentModule = CHILD_TO_PARENT[module];

        // Strict condition: if this is a child module and its parent is disabled, child must be disabled
        if (parentModule && !parentEnabledState[parentModule]) {
          matrix.push({
            role,
            module,
            enabled: false,
            actions: [],
          });
          continue;
        }

        if (existingMap.has(key)) {
          const item = existingMap.get(key);
          matrix.push({
            role: item.role,
            module: item.module,
            enabled: item.enabled,
            actions: item.actions || [],
          });
        } else {
          const def = getDefaultActions(role, module);
          matrix.push({
            role,
            module,
            enabled: def.enabled,
            actions: def.actions,
          });
        }
      }
    }

    return res.json({ matrix, activeRoles });
  } catch (err) {
    console.error('[getPermissions Error]', err);
    return res.status(500).json({ error: 'Failed to retrieve permissions matrix.' });
  }
};

/**
 * PUT /api/v1/permissions
 * Bulk updates modified permission cells for the organization.
 * Strict conditions enforced:
 * 1. If a child sub-module is enabled, its parent module MUST be enabled.
 * 2. If a parent module is disabled, all its child sub-modules MUST be disabled.
 */
const updatePermissions = async (req, res) => {
  try {
    const orgId = req.organizationId;
    const { updates } = req.body;

    if (!Array.isArray(updates) || updates.length === 0) {
      return res.status(400).json({ error: 'No permission updates provided.' });
    }

    const bulkOps = [];
    const processedMap = new Map(); // key: `${role}:${module}`

    // First, collect explicit updates
    for (const item of updates) {
      const { role, module, enabled, actions } = item;

      if (!VALID_ROLES.includes(role)) {
        return res.status(400).json({ error: `Invalid role: ${role}` });
      }
      if (!VALID_MODULES.includes(module)) {
        return res.status(400).json({ error: `Invalid module: ${module}` });
      }

      const filteredActions = Array.isArray(actions)
        ? actions.filter((a) => VALID_ACTIONS.includes(a))
        : [];

      processedMap.set(`${role}:${module}`, {
        role,
        module,
        enabled: Boolean(enabled),
        actions: filteredActions,
      });
    }

    // Enforce condition 1: If child module is enabled, ensure parent module is enabled
    for (const [key, item] of Array.from(processedMap.entries())) {
      const { role, module, enabled } = item;
      const parentModule = CHILD_TO_PARENT[module];

      if (parentModule && enabled) {
        const parentKey = `${role}:${parentModule}`;
        const parentItem = processedMap.get(parentKey);

        if (!parentItem) {
          // Check DB if parent already enabled; if not, force parent to enabled
          const existingParent = await Permission.findOne({
            organizationId: orgId,
            role,
            module: parentModule,
          }).lean();

          if (!existingParent || !existingParent.enabled) {
            processedMap.set(parentKey, {
              role,
              module: parentModule,
              enabled: true,
              actions: existingParent?.actions?.length ? existingParent.actions : ['view'],
            });
          }
        } else if (!parentItem.enabled) {
          // If parent was explicitly set to false in the same payload, turn it on or keep consistency
          parentItem.enabled = true;
          if (parentItem.actions.length === 0) parentItem.actions = ['view'];
        }
      }
    }

    // Enforce condition 2: If parent module is disabled, cascade disable to all its child submodules
    for (const [key, item] of Array.from(processedMap.entries())) {
      const { role, module, enabled } = item;

      if (PARENT_MODULES.includes(module) && !enabled) {
        const children = PARENT_TO_CHILDREN[module] || [];
        for (const child of children) {
          processedMap.set(`${role}:${child}`, {
            role,
            module: child,
            enabled: false,
            actions: [],
          });
        }
      }
    }

    // Build Mongo bulk operations
    const validUpdates = Array.from(processedMap.values());
    for (const item of validUpdates) {
      bulkOps.push({
        updateOne: {
          filter: { organizationId: orgId, role: item.role, module: item.module },
          update: {
            $set: {
              organizationId: orgId,
              role: item.role,
              module: item.module,
              enabled: item.enabled,
              actions: item.actions,
            },
          },
          upsert: true,
        },
      });
    }

    if (bulkOps.length > 0) {
      await Permission.bulkWrite(bulkOps);
    }

    return res.status(200).json({
      message: 'Permissions saved successfully with parent-child cascade validation.',
      updates: validUpdates,
    });
  } catch (err) {
    console.error('[updatePermissions Error]', err);
    return res.status(500).json({ error: err.message || 'Failed to update permissions.' });
  }
};

module.exports = {
  getCatalog,
  getPermissions,
  updatePermissions,
  getDefaultActions,
};
