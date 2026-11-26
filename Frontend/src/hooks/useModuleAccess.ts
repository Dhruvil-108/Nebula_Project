import { useQuery } from '@tanstack/react-query';
import { apiClient } from '../lib/apiClient';
import { useAuth } from '../contexts/AuthContext';
import type { Role } from '../types/user';
import {
  CHILD_TO_PARENT,
  PARENT_MODULES,
  type PermissionAction,
  type PermissionModule,
  type PermissionParentModule,
} from '../types/permissions';
import type { FocusArea } from '../types/organization';

export interface PermissionRowDto {
  role: string;
  module: string;
  enabled: boolean;
  actions: string[];
}

/**
 * Checks whether a module is enabled for an organization based on primaryFocus.
 * If primaryFocus is omitted, empty, or includes 'all', all modules are enabled.
 */
export const isModuleEnabledForOrg = (
  org: { primaryFocus?: FocusArea[] | string[] } | null | undefined,
  moduleName: PermissionModule | string
): boolean => {
  if (!org || !org.primaryFocus || org.primaryFocus.length === 0 || org.primaryFocus.includes('all')) {
    return true;
  }
  const root = moduleName.includes(':') ? moduleName.split(':')[0] : moduleName;
  return org.primaryFocus.includes(root as any);
};

/**
 * Default module access fallback matching backend permissionController
 * Strictly enforces: child submodule is inaccessible if parent module is disabled.
 */
export const hasDefaultAccess = (role: Role, module: string): boolean => {
  if (role === 'super_admin' || role === 'admin') return true;

  // If this is a child sub-module, check parent module access first
  const parentModule = CHILD_TO_PARENT[module as PermissionModule] || (module.includes(':') ? module.split(':')[0] : null);
  if (parentModule && parentModule !== module) {
    if (!hasDefaultAccess(role, parentModule)) {
      return false;
    }
  }

  // Manager
  if (role === 'manager') {
    if (PARENT_MODULES.includes(module as PermissionParentModule)) {
      return ['crm', 'hrms', 'recruitment', 'expenses', 'inventory', 'analytics'].includes(module);
    }
    // Sensitive data is restricted by default for manager
    if (module === 'hrms:sensitive') return false;
    return true;
  }

  // HR
  if (role === 'hr') {
    if (module === 'hrms' || module === 'recruitment') return true;
    if (module.startsWith('hrms:') || module.startsWith('recruitment:')) return true;
    if (module === 'expenses:my_claims') return true;
    if (module === 'analytics:hrms' || module === 'analytics:recruitment') return true;
    return false;
  }

  // Recruiter
  if (role === 'recruiter') {
    if (module === 'recruitment') return true;
    if (module.startsWith('recruitment:')) {
      return !['recruitment:compliance', 'recruitment:settings'].includes(module);
    }
    if (['hrms:attendance', 'hrms:leave', 'hrms:documents'].includes(module)) return true;
    if (module === 'expenses:my_claims') return true;
    return false;
  }

  // Sales
  if (role === 'sales') {
    if (module === 'crm' || module === 'analytics') return true;
    if (module.startsWith('crm:')) return true;
    if (module === 'analytics:crm') return true;
    if (['hrms:attendance', 'hrms:leave', 'hrms:documents'].includes(module)) return true;
    if (module === 'expenses:my_claims') return true;
    return false;
  }

  // Finance
  if (role === 'finance') {
    if (module === 'expenses' || module === 'analytics') return true;
    if (module.startsWith('expenses:')) return true;
    if (['hrms:payroll', 'hrms:employees', 'hrms:attendance', 'hrms:leave'].includes(module)) return true;
    if (['inventory:items', 'inventory:movements', 'inventory:procurement', 'inventory:analytics'].includes(module)) return true;
    if (['analytics:expenses', 'analytics:inventory', 'analytics:executive'].includes(module)) return true;
    return false;
  }

  // Inventory Manager / Admin
  if (role === 'inventory_manager') {
    if (module === 'inventory' || module === 'analytics') return true;
    if (module.startsWith('inventory:')) return true;
    if (module === 'analytics:inventory') return true;
    if (['hrms:attendance', 'hrms:leave', 'hrms:documents'].includes(module)) return true;
    if (module === 'expenses:my_claims') return true;
    return false;
  }

  // Employee / Intern
  if (role === 'employee' || role === 'intern') {
    if (module === 'hrms' || module === 'expenses') return true;
    if (['hrms:attendance', 'hrms:leave', 'hrms:holidays', 'hrms:documents'].includes(module)) return true;
    if (module === 'expenses:my_claims') return true;
    return false;
  }

  return false;
};

/**
 * Default action access fallback matching backend permissionController & moduleAccess
 */
export const hasDefaultAction = (role: Role, module: string, action: PermissionAction): boolean => {
  if (role === 'super_admin' || role === 'admin') return true;
  if (!hasDefaultAccess(role, module)) return false;

  if (role === 'manager') {
    return ['view', 'create', 'edit', 'approve', 'export'].includes(action);
  }

  if (role === 'hr') {
    return ['view', 'create', 'edit', 'approve', 'export'].includes(action);
  }

  if (role === 'recruiter') {
    return ['view', 'create', 'edit'].includes(action);
  }

  if (role === 'sales') {
    return ['view', 'create', 'edit'].includes(action);
  }

  if (role === 'finance') {
    return ['view', 'create', 'edit', 'delete', 'approve', 'export'].includes(action);
  }

  if (role === 'inventory_manager') {
    return ['view', 'create', 'edit', 'delete', 'approve', 'export'].includes(action);
  }

  if (role === 'employee' || role === 'intern') {
    if (action === 'view') return true;
    if (action === 'create' && (module === 'expenses' || module === 'expenses:my_claims')) return true;
    return false;
  }

  return false;
};

/**
 * Generic TanStack Query hook that provides dynamic RBAC permission checking
 * for all modules and child sub-modules based on the organization's stored permissions matrix.
 */
export const useModuleAccess = (targetModule?: PermissionModule | string) => {
  const { user, organization } = useAuth();
  const role = user?.role;

  const { data, isLoading } = useQuery<PermissionRowDto[]>({
    queryKey: ['moduleAccess', role, user?.id],
    queryFn: async () => {
      const res = await apiClient.get<{ matrix: PermissionRowDto[] }>('/permissions');
      return res.data.matrix;
    },
    enabled: !!role && role !== 'super_admin',
    staleTime: 1000 * 60 * 5,
  });

  /**
   * Internal helper to resolve permissions from fetched data or default fallbacks
   */
  const getPermissionItem = (moduleName: string): PermissionRowDto | undefined => {
    if (!data) return undefined;
    return data.find((row) => row.role === role && row.module === moduleName);
  };

  /**
   * Checks access to a module or child submodule.
   * STRICT CONDITION ENFORCEMENT:
   * To have access to any child sub-module, access to its parent module is required!
   */
  const checkAccess = (
    moduleName?: PermissionModule | string,
    subModuleName?: PermissionModule | string
  ): boolean => {
    if (!role) return false;
    if (role === 'super_admin') return true;

    const modToCheck = subModuleName || moduleName || targetModule;
    if (!modToCheck) return false;

    // Check organization subscription focus first
    if (!isModuleEnabledForOrg(organization, modToCheck)) {
      return false;
    }

    // Determine parent module if modToCheck is a child sub-module
    const parent = CHILD_TO_PARENT[modToCheck as PermissionModule] || (modToCheck.includes(':') ? modToCheck.split(':')[0] : null);

    // If it is a child sub-module, parent access MUST be verified first!
    if (parent && parent !== modToCheck) {
      const parentAllowed = checkAccess(parent);
      if (!parentAllowed) {
        return false;
      }
    }

    // Look up matrix record for this module/submodule
    const item = getPermissionItem(modToCheck);
    if (item !== undefined) {
      return item.enabled;
    }

    // Fall back to role default
    return hasDefaultAccess(role, modToCheck);
  };

  /**
   * Checks whether the current user's role can perform a specific action
   */
  const can = (
    action: PermissionAction,
    overrideModule?: PermissionModule | string,
    subModuleName?: PermissionModule | string
  ): boolean => {
    if (!role) return false;
    if (role === 'super_admin') return true;

    const modToCheck = subModuleName || overrideModule || targetModule;
    if (!modToCheck) return false;

    // Enforce parent-child access hierarchy
    if (!checkAccess(modToCheck)) {
      return false;
    }

    const item = getPermissionItem(modToCheck);
    if (item !== undefined) {
      return item.enabled && item.actions.includes(action);
    }

    return hasDefaultAction(role, modToCheck, action);
  };

  return {
    hasAccess: targetModule ? checkAccess(targetModule) : false,
    checkAccess,
    can,
    isLoading: role !== 'super_admin' && isLoading,
  };
};
