const mongoose = require('mongoose');
const { Permission } = require('../models/Permission');
const Organization = require('../models/Organization');
const { ROLES } = require('../config/roles');

/**
 * requireModuleAccess(module, action) — module-level RBAC middleware factory.
 *
 * Reads the organization's customizable permission matrix (Permission model).
 * Falls back to the same defaults as permissionController.getDefaultActions
 * when no explicit row exists for (organizationId, role, module).
 *
 * super_admin passes role checks — but ONLY for modules enabled in the
 * organization's primaryFocus (workspace module subscription).
 *
 * Usage:
 *   router.get('/leads', requireAuth, requireModuleAccess('crm', 'view'), handler)
 *
 * @param {string} moduleName - e.g. 'crm', 'hrms'
 * @param {string} action - 'view' | 'create' | 'edit' | 'delete' | 'approve'
 * @returns {Function} Express middleware
 */
const requireModuleAccess = (moduleName, action) => {
  return async (req, res, next) => {
    try {
      if (!req.user) {
        return res.status(401).json({ error: 'Not authenticated.' });
      }

      const orgId = req.organizationId;
      if (!orgId) {
        return res.status(401).json({ error: 'Organization context missing.' });
      }

      // 1. Workspace-level module subscription check:
      // If the workspace configured primaryFocus (e.g. ['crm', 'expenses', 'inventory'])
      // and it does NOT include 'all', modules not in primaryFocus are completely disabled
      // for the entire workspace — even for super_admin.
      const org = req.organization || (await Organization.findById(orgId).select('primaryFocus').lean());
      if (org && Array.isArray(org.primaryFocus) && org.primaryFocus.length > 0 && !org.primaryFocus.includes('all')) {
        if (!org.primaryFocus.includes(moduleName)) {
          return res.status(403).json({
            error: `The ${moduleName.toUpperCase()} module is not enabled for this workspace.`,
            code: 'MODULE_NOT_ENABLED',
          });
        }
      }

      // 2. super_admin bypasses role-based permission checks for enabled modules
      if (req.user.role === ROLES.SUPER_ADMIN) {
        return next();
      }

      const permission = await Permission.findOne({
        organizationId: orgId,
        role: req.user.role,
        module: moduleName,
      }).lean();

      let enabled = false;
      let actions = [];

      if (permission) {
        enabled = Boolean(permission.enabled);
        actions = permission.actions || [];
      } else {
        // Mirror permissionController.getDefaultActions for un-stored defaults.
        // Kept in sync intentionally — this file must not import the controller
        // (which imports User) to avoid a circular dependency.
        const role = req.user.role;
        if (role === ROLES.ADMIN) {
          enabled = true;
          actions = ['view', 'create', 'edit', 'delete', 'approve', 'export', 'manage_settings'];
        } else if (role === ROLES.MANAGER) {
          const isCore = ['crm', 'hrms', 'recruitment', 'expenses', 'inventory', 'analytics'].includes(moduleName);
          enabled = isCore;
          actions = isCore
            ? moduleName === 'crm'
              ? ['view', 'create', 'edit', 'approve', 'export', 'manage_settings']
              : ['view', 'create', 'edit', 'approve', 'export']
            : [];
        } else if (role === ROLES.HR) {
          enabled = moduleName === 'hrms' || moduleName === 'recruitment';
          actions = enabled ? ['view', 'create', 'edit', 'approve', 'export'] : [];
        } else if (role === ROLES.RECRUITER) {
          enabled = moduleName === 'recruitment';
          actions = enabled ? ['view', 'create', 'edit', 'export'] : [];
        } else if (role === ROLES.SALES) {
          // Kept in sync with permissionController.getDefaultActions
          enabled = moduleName === 'crm' || moduleName === 'analytics';
          actions =
            moduleName === 'crm'
              ? ['view', 'create', 'edit', 'export']
              : moduleName === 'analytics'
                ? ['view']
                : [];
        } else if (role === ROLES.FINANCE) {
          enabled = moduleName === 'expenses' || moduleName === 'analytics';
          actions =
            moduleName === 'expenses'
              ? ['view', 'create', 'edit', 'delete', 'approve']
              : moduleName === 'analytics'
                ? ['view']
                : [];
        } else if (role === ROLES.INVENTORY_MANAGER || role === ROLES.INVENTORY_ADMIN) {
          enabled = moduleName === 'inventory' || moduleName === 'analytics';
          actions = enabled ? (moduleName === 'inventory' ? ['view', 'create', 'edit', 'delete', 'approve'] : ['view']) : [];
        } else if (role === ROLES.WAREHOUSE_MANAGER) {
          enabled = moduleName === 'inventory';
          actions = enabled ? ['view', 'create', 'edit', 'approve'] : [];
        } else if (role === ROLES.STOREKEEPER) {
          enabled = moduleName === 'inventory';
          actions = enabled ? ['view', 'create', 'edit'] : [];
        } else if (role === ROLES.PROCUREMENT_OFFICER) {
          enabled = moduleName === 'inventory';
          actions = enabled ? ['view', 'create', 'edit'] : [];
        } else if (role === ROLES.AUDITOR) {
          enabled = ['inventory', 'expenses', 'analytics'].includes(moduleName);
          actions = enabled ? ['view'] : [];
        } else if (role === ROLES.EMPLOYEE || role === ROLES.INTERN) {
          enabled = moduleName === 'hrms' || moduleName === 'expenses' || moduleName === 'inventory';
          actions = enabled ? (moduleName === 'hrms' ? ['view'] : ['view', 'create']) : [];
        }
      }

      if (!enabled || !actions.includes(action)) {
        return res.status(403).json({
          error: `Access denied. Your role (${req.user.role}) does not have "${action}" permission on the ${moduleName} module.`,
        });
      }

      next();
    } catch (err) {
      console.error('[requireModuleAccess] Unexpected error:', err);
      res.status(500).json({ error: 'Permission check failed.' });
    }
  };
};

module.exports = { requireModuleAccess };
