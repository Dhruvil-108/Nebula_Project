import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Navigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { clsx } from 'clsx';
import {
  ShieldAlert,
  Search,
  RotateCcw,
  Sparkles,
  Lock,
  RefreshCw,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { usePermissionMatrix, useUpdatePermissions } from '../hooks/usePermissions';
import {
  PermissionGrid,
  PermissionGridSkeleton,
} from '../components/permissions/PermissionGrid';
import { PermissionAccordionView } from '../components/permissions/PermissionAccordionView';
import { UnsavedChangesBar } from '../components/permissions/UnsavedChangesBar';
import {
  PARENT_MODULES,
  PARENT_TO_CHILDREN,
  CHILD_TO_PARENT,
  type PermissionAction,
  type PermissionModule,
  type PermissionParentModule,
  type PermissionRole,
  type PermissionRow,
} from '../types/permissions';

/**
 * Utility to compare two action arrays regardless of order.
 */
function areActionsEqual(a: PermissionAction[], b: PermissionAction[]): boolean {
  if (a.length !== b.length) return false;
  const setB = new Set(b);
  return a.every((action) => setB.has(action));
}

export const ManagePermissionsPage: React.FC = () => {
  const { user, organization } = useAuth();
  const { data, isLoading, isError, error, refetch } = usePermissionMatrix();
  const updateMutation = useUpdatePermissions();

  // Search filter
  const [searchQuery, setSearchQuery] = useState('');

  // View mode: 'accordion' (Default, matching reference image) vs 'matrix'
  const [viewMode, setViewMode] = useState<'accordion' | 'matrix'>('accordion');

  // Currently focused role for the accordion structure
  const [selectedRole, setSelectedRole] = useState<PermissionRole>('manager');

  // Staged local grid state: key = `${role}-${module}`
  const [stagedGrid, setStagedGrid] = useState<Record<string, PermissionRow>>({});

  // Baseline state from the server
  const baselineMap = useMemo(() => {
    const map: Record<string, PermissionRow> = {};
    if (data?.matrix) {
      data.matrix.forEach((row) => {
        map[`${row.role}-${row.module}`] = {
          role: row.role,
          module: row.module,
          enabled: row.enabled,
          actions: [...row.actions],
        };
      });
    }
    return map;
  }, [data?.matrix]);

  // Sync staged grid with baseline whenever baseline loads or updates
  useEffect(() => {
    if (data?.matrix) {
      const initial: Record<string, PermissionRow> = {};
      data.matrix.forEach((row) => {
        initial[`${row.role}-${row.module}`] = {
          role: row.role,
          module: row.module,
          enabled: row.enabled,
          actions: [...row.actions],
        };
      });
      setStagedGrid(initial);
    }
  }, [data?.matrix]);

  // Determine dirty/modified cells by diffing staged against baseline
  const dirtyCells = useMemo(() => {
    const set = new Set<string>();
    Object.entries(stagedGrid).forEach(([key, staged]) => {
      const base = baselineMap[key];
      if (!base) {
        set.add(key);
        return;
      }
      if (staged.enabled !== base.enabled) {
        set.add(key);
        return;
      }
      if (!areActionsEqual(staged.actions, base.actions)) {
        set.add(key);
      }
    });
    return set;
  }, [stagedGrid, baselineMap]);

  // Diffed updates list for PUT payload
  const diffedUpdates = useMemo(() => {
    const updates: PermissionRow[] = [];
    dirtyCells.forEach((key) => {
      if (stagedGrid[key]) {
        updates.push(stagedGrid[key]);
      }
    });
    return updates;
  }, [dirtyCells, stagedGrid]);

  // Module scope filter: All vs Parent Only vs individual Parent Families
  const [moduleScope, setModuleScope] = useState<'all' | 'parents' | PermissionParentModule>('all');

  // Handlers for cell toggles
  // STRICT CONDITION ENFORCEMENT:
  // 1. If disabling a Parent Module, auto-disable all its Child Sub-Modules for this role.
  // 2. If enabling a Child Sub-Module, auto-enable its Parent Module for this role.
  const handleToggleEnabled = useCallback(
    (role: PermissionRole, module: PermissionModule, enabled: boolean) => {
      setStagedGrid((prev) => {
        const next = { ...prev };
        const key = `${role}-${module}`;
        const current = next[key] || { role, module, enabled: false, actions: [] };

        const nextActions =
          enabled && current.actions.length === 0
            ? (['view'] as PermissionAction[])
            : enabled
            ? current.actions
            : [];

        next[key] = {
          ...current,
          enabled,
          actions: nextActions,
        };

        // Rule 1: If disabling a Parent Module, disable all its children
        if (PARENT_MODULES.includes(module as PermissionParentModule) && !enabled) {
          const children = PARENT_TO_CHILDREN[module as PermissionParentModule] || [];
          children.forEach((child) => {
            const childKey = `${role}-${child}`;
            const childCurrent = next[childKey] || { role, module: child, enabled: false, actions: [] };
            next[childKey] = {
              ...childCurrent,
              enabled: false,
              actions: [],
            };
          });
        }

        // Rule 2: If enabling a Child Sub-Module, auto-enable its parent module
        const parentMod = CHILD_TO_PARENT[module];
        if (parentMod && enabled) {
          const parentKey = `${role}-${parentMod}`;
          const parentCurrent = next[parentKey] || { role, module: parentMod, enabled: false, actions: [] };
          next[parentKey] = {
            ...parentCurrent,
            enabled: true,
            actions: parentCurrent.actions.length > 0 ? parentCurrent.actions : (['view'] as PermissionAction[]),
          };
        }

        return next;
      });
    },
    []
  );

  const handleToggleAction = useCallback(
    (
      role: PermissionRole,
      module: PermissionModule,
      action: PermissionAction,
      active: boolean
    ) => {
      setStagedGrid((prev) => {
        const next = { ...prev };
        const key = `${role}-${module}`;
        const current = next[key] || { role, module, enabled: false, actions: [] };
        const currentActions = new Set(current.actions);
        if (active) {
          currentActions.add(action);
        } else {
          currentActions.delete(action);
        }
        const nextActions = Array.from(currentActions) as PermissionAction[];
        // If an action is activated, auto-enable module!
        // If all actions removed, turn off enabled
        const nextEnabled = active ? true : nextActions.length > 0;

        next[key] = {
          ...current,
          enabled: nextEnabled,
          actions: nextActions,
        };

        // If activating an action on a child module, ensure parent is enabled
        const parentMod = CHILD_TO_PARENT[module];
        if (parentMod && nextEnabled) {
          const parentKey = `${role}-${parentMod}`;
          const parentCurrent = next[parentKey] || { role, module: parentMod, enabled: false, actions: [] };
          next[parentKey] = {
            ...parentCurrent,
            enabled: true,
            actions: parentCurrent.actions.length > 0 ? parentCurrent.actions : (['view'] as PermissionAction[]),
          };
        }

        return next;
      });
    },
    []
  );

  // Batch toggle for an entire role row
  const handleBatchRow = useCallback(
    (role: PermissionRole, enableAll: boolean) => {
      if (!data?.catalog.modules) return;
      setStagedGrid((prev) => {
        const next = { ...prev };
        data.catalog.modules.forEach((mod) => {
          const key = `${role}-${mod}`;
          next[key] = {
            role,
            module: mod,
            enabled: enableAll,
            actions: enableAll
              ? ['view', 'create', 'edit', 'delete', 'approve']
              : [],
          };
        });
        return next;
      });
    },
    [data?.catalog.modules]
  );

  // Batch toggle for an entire module column
  const handleBatchColumn = useCallback(
    (module: PermissionModule, enableAll: boolean) => {
      if (!data?.catalog.roles) return;
      setStagedGrid((prev) => {
        const next = { ...prev };
        data.catalog.roles.forEach((r) => {
          const key = `${r}-${module}`;
          next[key] = {
            role: r,
            module,
            enabled: enableAll,
            actions: enableAll
              ? ['view', 'create', 'edit', 'delete', 'approve']
              : [],
          };

          // If turning off parent column, cascade turn off its children
          if (PARENT_MODULES.includes(module as PermissionParentModule) && !enableAll) {
            const children = PARENT_TO_CHILDREN[module as PermissionParentModule] || [];
            children.forEach((child) => {
              const childKey = `${r}-${child}`;
              next[childKey] = {
                role: r,
                module: child,
                enabled: false,
                actions: [],
              };
            });
          }

          // If turning on child column, ensure parent is turned on
          const parentMod = CHILD_TO_PARENT[module];
          if (parentMod && enableAll) {
            const parentKey = `${r}-${parentMod}`;
            const parentCurrent = next[parentKey] || { role: r, module: parentMod, enabled: false, actions: [] };
            next[parentKey] = {
              ...parentCurrent,
              enabled: true,
              actions: parentCurrent.actions.length > 0 ? parentCurrent.actions : (['view'] as PermissionAction[]),
            };
          }
        });
        return next;
      });
    },
    [data?.catalog.roles]
  );

  // Batch toggle for a parent module and all its children for a specific role
  const handleBatchParentModule = useCallback(
    (role: PermissionRole, parent: PermissionParentModule, enableAll: boolean) => {
      setStagedGrid((prev) => {
        const next = { ...prev };
        const parentKey = `${role}-${parent}`;
        next[parentKey] = {
          role,
          module: parent,
          enabled: enableAll,
          actions: enableAll ? ['view', 'create', 'edit', 'delete', 'approve'] : [],
        };
        const children = PARENT_TO_CHILDREN[parent] || [];
        children.forEach((child) => {
          const childKey = `${role}-${child}`;
          next[childKey] = {
            role,
            module: child,
            enabled: enableAll,
            actions: enableAll ? ['view', 'create', 'edit'] : [],
          };
        });
        return next;
      });
    },
    []
  );

  // Save changes
  const handleSave = () => {
    if (diffedUpdates.length === 0) return;
    updateMutation.mutate({ updates: diffedUpdates });
  };

  // Discard changes
  const handleDiscard = () => {
    setStagedGrid(baselineMap);
  };

  // Active vs all roles toggle
  const [roleFilter, setRoleFilter] = useState<'all' | 'active'>('all');

  // Filter roles and modules based on search, active toggle and scope
  const filteredRoles = useMemo(() => {
    if (!data?.catalog.roles) return [];
    let roles = data.catalog.roles;
    if (roleFilter === 'active' && data.activeRoles && data.activeRoles.length > 0) {
      roles = roles.filter((r) => data.activeRoles.includes(r));
    }
    if (!searchQuery.trim()) return roles;
    const q = searchQuery.toLowerCase();
    return roles.filter((r) => r.toLowerCase().includes(q));
  }, [data?.catalog.roles, data?.activeRoles, roleFilter, searchQuery]);

  const filteredModules = useMemo(() => {
    if (!data?.catalog.modules) return [];
    let modules = data.catalog.modules;

    // Apply module scope filter
    if (moduleScope === 'parents') {
      modules = modules.filter((m) => PARENT_MODULES.includes(m as PermissionParentModule));
    } else if (moduleScope !== 'all') {
      // Filter to parent and its child submodules
      const parent = moduleScope as PermissionParentModule;
      const children = PARENT_TO_CHILDREN[parent] || [];
      modules = modules.filter((m) => m === parent || children.includes(m));
    }

    if (!searchQuery.trim()) return modules;
    const q = searchQuery.toLowerCase();
    // If the query matches module names, filter columns as well
    const matched = modules.filter((m) => m.toLowerCase().includes(q));
    return matched.length > 0 ? matched : modules;
  }, [data?.catalog.modules, moduleScope, searchQuery]);

  // ── Guard: Super Admin only ──
  if (user && user.role !== 'super_admin') {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <div className="permissions-page px-4 sm:px-6 lg:px-8 py-6 max-w-[1850px] w-full mx-auto space-y-6 select-none">
      {/* ── Page Header ── */}
      <motion.div
        initial={{ opacity: 0, y: -16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 border-b border-[#ece0d6] pb-6"
      >
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#fff7ed] border border-[#fed7aa] text-[#ea580c] text-xs font-semibold">
              <Lock className="w-3 h-3 text-[#f97316]" />
              Super Admin Settings
            </span>
            {organization && (
              <span className="text-xs text-[#6b6b6b] font-mono">
                / {organization.name}
              </span>
            )}
          </div>

          <h1 className="text-2xl sm:text-3xl font-bold text-[#1a1a1a] tracking-tight flex items-center gap-3">
            Manage Permissions
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-mono font-medium">
              RBAC Matrix
            </span>
          </h1>

          <p className="text-sm text-[#6b6b6b] mt-1 max-w-2xl leading-relaxed">
            Control which roles can access each module across your organization.
            Granularly configure module availability and individual action rights.
          </p>
        </div>

        {/* Header Action Controls */}
        <div className="flex flex-wrap items-center gap-3">
          {/* Search box */}
          <div className="relative min-w-[220px]">
            <Search className="w-4 h-4 text-[#9b9b9b] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter roles or modules..."
              className="w-full bg-white border border-[#ece0d6] rounded-xl pl-9 pr-3 py-2 text-xs text-[#1a1a1a] placeholder-[#9b9b9b] focus:outline-none focus:ring-2 focus:ring-[#f0512f] transition-all shadow-xs"
            />
          </div>

          {/* View Mode Toggle Switcher */}
          <div className="flex items-center p-1 bg-white border border-[#ece0d6] rounded-xl shadow-2xs">
            <button
              type="button"
              onClick={() => setViewMode('accordion')}
              className={clsx(
                'px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer',
                viewMode === 'accordion'
                  ? 'bg-orange-600 text-white shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              )}
            >
              Tree Structure
            </button>
            <button
              type="button"
              onClick={() => setViewMode('matrix')}
              className={clsx(
                'px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer',
                viewMode === 'matrix'
                  ? 'bg-orange-600 text-white shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              )}
            >
              Matrix Table
            </button>
          </div>

          {/* Top Save Changes Button */}
          {dirtyCells.size > 0 && (
            <button
              type="button"
              onClick={handleSave}
              disabled={updateMutation.isPending}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-orange-600 to-orange-500 hover:from-orange-500 hover:to-orange-600 shadow-md shadow-orange-500/20 transition-all cursor-pointer disabled:opacity-50"
            >
              {updateMutation.isPending ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5" />
                  Save Changes ({dirtyCells.size})
                </>
              )}
            </button>
          )}

          {/* Reset Staged Button */}
          {dirtyCells.size > 0 && (
            <button
              type="button"
              onClick={handleDiscard}
              disabled={updateMutation.isPending}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-[#1a1a1a] hover:bg-[#fbf0e7] bg-white border border-[#ece0d6] transition-all shadow-xs cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5 text-[#6b6b6b]" />
              Discard
            </button>
          )}

          {/* Refresh Data button */}
          <button
            type="button"
            onClick={() => refetch()}
            disabled={isLoading || updateMutation.isPending}
            className="p-2 rounded-xl text-[#6b6b6b] hover:text-[#1a1a1a] bg-white border border-[#ece0d6] hover:bg-[#fbf0e7] transition-colors shadow-xs cursor-pointer"
            title="Refresh permissions matrix"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin text-[#f97316]' : ''}`} />
          </button>
        </div>
      </motion.div>

      {/* ── Super Admin Info Callout & Role Filter ── */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1, duration: 0.4 }}
        className="permissions-callout p-4 rounded-2xl bg-[#fbf0e7] border border-[#ece0d6] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-xs"
      >
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-xl bg-[#fff7ed] border border-[#fed7aa]/40 flex items-center justify-center text-[#f97316] flex-shrink-0 shadow-2xs">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <p className="text-xs font-bold text-[#1a1a1a]">
              Super Admin bypass is permanently active
            </p>
            <p className="text-[11px] text-[#6b6b6b]">
              The <span className="text-[#f97316] font-mono font-semibold">super_admin</span> role
              is the organization owner and is omitted from the grid because it always retains unrestricted access.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 flex-shrink-0">
          <div className="flex items-center gap-1 p-0.5 bg-white rounded-lg border border-[#ece0d6] shadow-2xs">
            <button
              type="button"
              onClick={() => setRoleFilter('all')}
              className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-all cursor-pointer ${
                roleFilter === 'all'
                  ? 'bg-[#f0512f] text-white shadow-xs'
                  : 'text-[#6b6b6b] hover:text-[#1a1a1a]'
              }`}
            >
              All Roles ({data?.catalog.roles.length ?? 0})
            </button>
            <button
              type="button"
              onClick={() => setRoleFilter('active')}
              className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-all cursor-pointer ${
                roleFilter === 'active'
                  ? 'bg-[#f0512f] text-white shadow-xs'
                  : 'text-[#6b6b6b] hover:text-[#1a1a1a]'
              }`}
            >
              Active Accounts ({data?.activeRoles?.length ?? 0})
            </button>
          </div>

          <div className="text-[11px] text-[#6b6b6b] font-mono bg-white px-3 py-1.5 rounded-lg border border-[#ece0d6] shadow-2xs">
            Staged Diffs: <span className={dirtyCells.size > 0 ? 'text-[#f97316] font-bold' : 'text-emerald-700 font-semibold'}>{dirtyCells.size}</span>
          </div>
        </div>
      </motion.div>

      {/* ── Content Area: Loading / Error / Grid ── */}
      {isLoading ? (
        <PermissionGridSkeleton />
      ) : isError ? (
        <div className="p-10 rounded-2xl bg-[#fff7ed] border border-[#fed7aa] text-center max-w-lg mx-auto my-8 shadow-xs">
          <div className="w-12 h-12 rounded-2xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-500 mx-auto mb-4">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <h3 className="text-base font-semibold text-[#1a1a1a] mb-2">
            Failed to load permissions
          </h3>
          <p className="text-xs text-[#6b6b6b] mb-6">
            {error?.message || 'An error occurred while fetching the permissions catalog and matrix.'}
          </p>
          <button
            type="button"
            onClick={() => refetch()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold text-white bg-[#f0512f] hover:bg-[#ff7a59] transition-colors shadow-md shadow-[#f0512f]/30 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Retry
          </button>
        </div>
      ) : data ? (
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2, duration: 0.4 }}
          className="space-y-4"
        >
          {viewMode === 'accordion' ? (
            /* ── Reference UI Structure: Accordion Tree View ── */
            <PermissionAccordionView
              selectedRole={selectedRole}
              roles={filteredRoles}
              onSelectRole={setSelectedRole}
              activeRoles={data.activeRoles}
              gridState={stagedGrid}
              dirtyCells={dirtyCells}
              searchQuery={searchQuery}
              onToggleEnabled={handleToggleEnabled}
              onToggleAction={handleToggleAction}
              onBatchRole={handleBatchRow}
              onBatchParentModule={handleBatchParentModule}
            />
          ) : (
            /* ── Alternate: Horizontal Matrix Grid ── */
            <>
              {/* Module Scope & Hierarchy Filter */}
              <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-2xl bg-white border border-[#ece0d6] shadow-2xs">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-slate-800">Module Scope:</span>
                  <span className="text-[11px] text-slate-500 hidden md:inline">
                    View & customize permissions for Parent and Child Sub-Modules:
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setModuleScope('all')}
                    className={clsx(
                      'px-2.5 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer border',
                      moduleScope === 'all'
                        ? 'bg-orange-600 text-white border-orange-600 shadow-2xs'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                    )}
                  >
                    All Modules
                  </button>
                  <button
                    type="button"
                    onClick={() => setModuleScope('parents')}
                    className={clsx(
                      'px-2.5 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer border',
                      moduleScope === 'parents'
                        ? 'bg-orange-600 text-white border-orange-600 shadow-2xs'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                    )}
                  >
                    Core Parents Only
                  </button>
                  {(['crm', 'hrms', 'recruitment', 'expenses', 'inventory', 'analytics'] as PermissionParentModule[]).map((p) => {
                    const childrenCount = PARENT_TO_CHILDREN[p]?.length || 0;
                    const isSelected = moduleScope === p;
                    return (
                      <button
                        key={p}
                        type="button"
                        onClick={() => setModuleScope(p)}
                        className={clsx(
                          'px-2.5 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer border flex items-center gap-1',
                          isSelected
                            ? 'bg-orange-600 text-white border-orange-600 shadow-2xs'
                            : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                        )}
                      >
                        <span>{p.toUpperCase()}</span>
                        <span
                          className={clsx(
                            'text-[10px] px-1 rounded-full font-mono',
                            isSelected ? 'bg-orange-700 text-white' : 'bg-slate-100 text-slate-500'
                          )}
                        >
                          +{childrenCount}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <PermissionGrid
                roles={filteredRoles}
                modules={filteredModules}
                gridState={stagedGrid}
                dirtyCells={dirtyCells}
                searchQuery={searchQuery}
                onClearSearch={() => setSearchQuery('')}
                onToggleEnabled={handleToggleEnabled}
                onToggleAction={handleToggleAction}
                onBatchRow={handleBatchRow}
                onBatchColumn={handleBatchColumn}
              />
            </>
          )}
        </motion.div>
      ) : null}

      {/* ── Unsaved Changes Persistent Action Bar ── */}
      <UnsavedChangesBar
        dirtyCount={dirtyCells.size}
        isSaving={updateMutation.isPending}
        onSave={handleSave}
        onDiscard={handleDiscard}
      />
    </div>
  );
};

export default ManagePermissionsPage;
