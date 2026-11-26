import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Shield,
  Search,
  CheckCheck,
  XCircle,
  Eye,
  Plus,
  Pencil,
  Trash2,
  Lock,
  SlidersHorizontal,
} from 'lucide-react';
import { clsx } from 'clsx';
import { ROLE_LABELS, ROLE_COLORS, type Role } from '../../types/user';
import {
  MODULE_METADATA,
  PARENT_MODULES,
  PARENT_TO_CHILDREN,
  CHILD_TO_PARENT,
  type PermissionAction,
  type PermissionModule,
  type PermissionParentModule,
  type PermissionRole,
  type PermissionRow,
} from '../../types/permissions';

interface PermissionAccordionViewProps {
  selectedRole: PermissionRole;
  roles: PermissionRole[];
  onSelectRole: (role: PermissionRole) => void;
  activeRoles?: PermissionRole[];
  gridState: Record<string, PermissionRow>;
  dirtyCells: Set<string>;
  searchQuery?: string;
  onToggleEnabled: (role: PermissionRole, module: PermissionModule, enabled: boolean) => void;
  onToggleAction: (
    role: PermissionRole,
    module: PermissionModule,
    action: PermissionAction,
    active: boolean
  ) => void;
  onBatchRole: (role: PermissionRole, enableAll: boolean) => void;
  onBatchParentModule: (role: PermissionRole, parent: PermissionParentModule, enableAll: boolean) => void;
}

const ACTION_CONFIG: Array<{
  action: PermissionAction;
  label: string;
  icon: React.FC<{ className?: string }>;
}> = [
  { action: 'view', label: 'View', icon: Eye },
  { action: 'create', label: 'Create', icon: Plus },
  { action: 'edit', label: 'Edit', icon: Pencil },
  { action: 'delete', label: 'Delete', icon: Trash2 },
  { action: 'approve', label: 'Approve', icon: CheckCheck },
];

export const PermissionAccordionView: React.FC<PermissionAccordionViewProps> = ({
  selectedRole,
  roles,
  onSelectRole,
  activeRoles = [],
  gridState,
  dirtyCells,
  searchQuery = '',
  onToggleEnabled,
  onToggleAction,
  onBatchRole,
  onBatchParentModule,
}) => {
  // State for which parent accordion groups are expanded (all open by default)
  const [expandedParents, setExpandedParents] = useState<Record<string, boolean>>({
    crm: true,
    hrms: true,
    recruitment: true,
    expenses: true,
    inventory: true,
    analytics: true,
    settings: true,
  });

  // State for showing granular actions per sub-module
  const [expandedActions, setExpandedActions] = useState<Record<string, boolean>>({});

  const toggleParentAccordion = (parent: string) => {
    setExpandedParents((prev) => ({
      ...prev,
      [parent]: !prev[parent],
    }));
  };

  const toggleAllAccordions = (expand: boolean) => {
    const updated: Record<string, boolean> = {};
    PARENT_MODULES.forEach((p) => {
      updated[p] = expand;
    });
    setExpandedParents(updated);
  };

  const toggleActionExpansion = (childMod: string) => {
    setExpandedActions((prev) => ({
      ...prev,
      [childMod]: !prev[childMod],
    }));
  };

  const normalizedQuery = searchQuery.trim().toLowerCase();

  return (
    <div className="space-y-4">
      {/* ── Top Role Selector Bar ── */}
      <div className="p-3.5 rounded-2xl bg-white border border-[#ece0d6] shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-orange-50 border border-orange-200/80 flex items-center justify-center text-orange-600 shadow-2xs">
            <Shield className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-xs font-bold text-slate-900">Configuring Permissions for Role:</h3>
            <p className="text-[11px] text-slate-500">
              Select any role below to view and customize its module access
            </p>
          </div>
        </div>

        {/* Role Pill Switcher */}
        <div className="flex flex-wrap items-center gap-1.5">
          {roles.map((r) => {
            const isSelected = selectedRole === r;
            const hasActiveAccounts = activeRoles.includes(r);
            const label = (ROLE_LABELS as Record<string, string>)[r] || r;

            return (
              <button
                key={r}
                type="button"
                onClick={() => onSelectRole(r)}
                style={
                  isSelected
                    ? { backgroundColor: '#ea580c', borderColor: '#ea580c', color: '#ffffff' }
                    : undefined
                }
                className={clsx(
                  'px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer border flex items-center gap-1.5 shadow-2xs',
                  isSelected
                    ? '!bg-orange-600 !text-white !border-orange-600 ring-2 ring-orange-500/25 shadow-sm'
                    : 'bg-white hover:bg-orange-50/50 text-slate-700 border-slate-200 hover:border-orange-300'
                )}
              >
                <span className={clsx(isSelected ? '!text-white' : 'text-slate-700')}>{label}</span>
                {hasActiveAccounts && (
                  <span
                    className={clsx(
                      'w-1.5 h-1.5 rounded-full',
                      isSelected ? 'bg-white shadow-xs' : 'bg-emerald-500'
                    )}
                    title="Active accounts present for this role"
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* ── Global Quick Actions Bar ── */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-1 text-xs">
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-semibold text-slate-500 font-mono">
            Role: <strong className="text-slate-800">{(ROLE_LABELS as Record<string, string>)[selectedRole] || selectedRole}</strong>
          </span>
          <span className="text-slate-300">•</span>
          <button
            type="button"
            onClick={() => toggleAllAccordions(true)}
            className="text-[11px] font-medium text-orange-600 hover:text-orange-700 hover:underline cursor-pointer"
          >
            Expand All
          </button>
          <span className="text-slate-300">•</span>
          <button
            type="button"
            onClick={() => toggleAllAccordions(false)}
            className="text-[11px] font-medium text-slate-500 hover:text-slate-700 hover:underline cursor-pointer"
          >
            Collapse All
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onBatchRole(selectedRole, true)}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 transition-colors cursor-pointer"
            title="Grant access to all modules and submodules for this role"
          >
            <CheckCheck className="w-3.5 h-3.5" />
            Enable All For Role
          </button>
          <button
            type="button"
            onClick={() => onBatchRole(selectedRole, false)}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 transition-colors cursor-pointer"
            title="Revoke access to all modules and submodules for this role"
          >
            <XCircle className="w-3.5 h-3.5" />
            Disable All For Role
          </button>
        </div>
      </div>

      {/* ── Main Accordion List Matching Reference Structure ── */}
      <div className="space-y-3">
        {PARENT_MODULES.map((parentMod) => {
          const parentMeta = MODULE_METADATA[parentMod];
          const parentKey = `${selectedRole}-${parentMod}`;
          const parentRow = gridState[parentKey] || {
            role: selectedRole,
            module: parentMod,
            enabled: false,
            actions: [],
          };
          const isParentEnabled = parentRow.enabled;
          const isParentDirty = dirtyCells.has(parentKey);

          const children = PARENT_TO_CHILDREN[parentMod] || [];

          // Filter children based on search query
          const matchingChildren = children.filter((childMod) => {
            if (!normalizedQuery) return true;
            const childMeta = MODULE_METADATA[childMod];
            return (
              childMod.toLowerCase().includes(normalizedQuery) ||
              childMeta?.label.toLowerCase().includes(normalizedQuery) ||
              childMeta?.description.toLowerCase().includes(normalizedQuery) ||
              parentMeta?.label.toLowerCase().includes(normalizedQuery)
            );
          });

          // Skip this parent block if search doesn't match parent or any children
          if (
            normalizedQuery &&
            !parentMod.toLowerCase().includes(normalizedQuery) &&
            !parentMeta?.label.toLowerCase().includes(normalizedQuery) &&
            matchingChildren.length === 0
          ) {
            return null;
          }

          // Count of active children
          const allowedChildrenCount = children.filter((childMod) => {
            const row = gridState[`${selectedRole}-${childMod}`];
            return isParentEnabled && row?.enabled;
          }).length;
          const totalChildrenCount = children.length;

          const isExpanded = expandedParents[parentMod] ?? true;

          return (
            <div
              key={parentMod}
              className="rounded-2xl border border-[#ece0d6] bg-white shadow-2xs overflow-hidden transition-all"
            >
              {/* ── Parent Header Row (Matching Reference) ── */}
              <div
                onClick={() => toggleParentAccordion(parentMod)}
                className={clsx(
                  'flex items-center justify-between px-5 py-3.5 border-b border-[#ece0d6] transition-colors cursor-pointer select-none',
                  isParentEnabled ? 'bg-[#fbf5f0]/80 hover:bg-[#fbf5f0]' : 'bg-slate-50/90 hover:bg-slate-100/90'
                )}
              >
                {/* Left: Chevron + Parent Name + Count Badge */}
                <div className="flex items-center gap-3">
                  <span className="text-slate-500 hover:text-slate-800 transition-transform">
                    {isExpanded ? (
                      <ChevronDown className="w-4 h-4" />
                    ) : (
                      <ChevronDown className="w-4 h-4 -rotate-90" />
                    )}
                  </span>

                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-slate-900 tracking-tight">
                      {parentMeta?.label || parentMod.toUpperCase()}
                    </span>
                    {isParentDirty && (
                      <span
                        className="w-2 h-2 rounded-full bg-orange-600 animate-pulse"
                        title="Unsaved modification"
                      />
                    )}
                  </div>

                  {totalChildrenCount > 0 && (
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-white text-slate-700 border border-[#ece0d6] font-mono shadow-2xs">
                      {allowedChildrenCount}/{totalChildrenCount}
                    </span>
                  )}
                </div>

                {/* Right: Master Switch + Status Badge + Caret */}
                <div
                  className="flex items-center gap-3"
                  onClick={(e) => e.stopPropagation()}
                >
                  {/* Master Switch */}
                  <button
                    type="button"
                    role="switch"
                    aria-checked={isParentEnabled}
                    onClick={() => onToggleEnabled(selectedRole, parentMod, !isParentEnabled)}
                    style={{
                      backgroundColor: isParentEnabled ? '#ea580c' : '#cbd5e1',
                    }}
                    className={clsx(
                      'w-11 h-6 rounded-full transition-colors relative cursor-pointer flex items-center p-0.5 focus:outline-none focus:ring-2 focus:ring-orange-500/30 shadow-2xs',
                      isParentEnabled ? '!bg-orange-600 hover:!bg-orange-500' : '!bg-slate-300 hover:!bg-slate-400'
                    )}
                    aria-label={`Toggle ${parentMod} for ${selectedRole}`}
                    title={
                      isParentEnabled
                        ? `Click to disable ${parentMeta?.label} (disables all child submodules)`
                        : `Click to enable ${parentMeta?.label}`
                    }
                  >
                    <span
                      className={clsx(
                        'w-5 h-5 rounded-full bg-white shadow-xs transition-transform transform',
                        isParentEnabled ? 'translate-x-5' : 'translate-x-0'
                      )}
                    />
                  </button>

                  {/* Status Badge (Matching Reference) */}
                  <span
                    className={clsx(
                      'px-2.5 py-0.5 rounded-full text-[11px] font-extrabold transition-colors min-w-[66px] text-center shadow-2xs',
                      isParentEnabled
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-slate-100 text-slate-500 border border-slate-200'
                    )}
                  >
                    {isParentEnabled ? 'Allowed' : 'Denied'}
                  </span>

                  {/* Caret Button */}
                  <button
                    type="button"
                    onClick={() => toggleParentAccordion(parentMod)}
                    className="p-1 text-slate-400 hover:text-slate-700 transition-colors ml-1"
                    title={isExpanded ? 'Collapse' : 'Expand'}
                  >
                    {isExpanded ? (
                      <ChevronUp className="w-4 h-4 text-slate-500" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-slate-500" />
                    )}
                  </button>
                </div>
              </div>

              {/* ── Children Sub-Modules (Indented rows matching reference) ── */}
              {isExpanded && children.length > 0 && (
                <div className="divide-y divide-[#ece0d6]/70 bg-white">
                  {matchingChildren.map((childMod) => {
                    const childMeta = MODULE_METADATA[childMod];
                    const childKey = `${selectedRole}-${childMod}`;
                    const childRow = gridState[childKey] || {
                      role: selectedRole,
                      module: childMod,
                      enabled: false,
                      actions: [],
                    };
                    const isChildEnabled = isParentEnabled && childRow.enabled;
                    const isChildDirty = dirtyCells.has(childKey);
                    const showActions = expandedActions[childMod] ?? false;

                    // Clean label: remove "CRM · " prefix if present for clean child display
                    const cleanLabel = childMeta?.label?.includes('·')
                      ? childMeta.label.split('·')[1].trim()
                      : childMeta?.label || childMod;

                    return (
                      <div
                        key={childMod}
                        className={clsx(
                          'flex flex-col transition-colors',
                          !isParentEnabled
                            ? 'bg-slate-50/50 opacity-60'
                            : isChildEnabled
                            ? 'hover:bg-orange-50/20'
                            : 'hover:bg-slate-50'
                        )}
                      >
                        {/* Main Sub-Module Row */}
                        <div className="flex items-center justify-between px-5 pl-11 py-3">
                          {/* Left: Sub-Module Name & Description */}
                          <div className="flex flex-col min-w-0 pr-4">
                            <div className="flex items-center gap-2">
                              <span
                                className={clsx(
                                  'text-xs tracking-tight',
                                  !isParentEnabled
                                    ? 'text-slate-400 font-normal'
                                    : isChildEnabled
                                    ? 'text-slate-900 font-semibold'
                                    : 'text-slate-600 font-medium'
                                )}
                              >
                                {cleanLabel}
                              </span>

                              {isChildDirty && (
                                <span
                                  className="w-2 h-2 rounded-full bg-orange-600 animate-pulse"
                                  title="Unsaved modification"
                                />
                              )}

                              {!isParentEnabled && (
                                <span className="inline-flex items-center gap-1 text-[10px] text-amber-700 bg-amber-50 px-1.5 py-0.2 rounded border border-amber-200">
                                  <Lock className="w-2.5 h-2.5" />
                                  Requires {parentMeta?.label || parentMod.toUpperCase()}
                                </span>
                              )}
                            </div>

                            {childMeta?.description && (
                              <span className="text-[11px] text-slate-400 truncate mt-0.5">
                                {childMeta.description}
                              </span>
                            )}
                          </div>

                          {/* Right: Switch + Status Badge (Matching Reference) */}
                          <div className="flex items-center gap-3 flex-shrink-0">
                            {/* Granular Actions Button */}
                            <button
                              type="button"
                              onClick={() => toggleActionExpansion(childMod)}
                              className={clsx(
                                'inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-medium border transition-colors cursor-pointer',
                                showActions
                                  ? 'bg-orange-50 text-orange-700 border-orange-200 font-semibold'
                                  : 'bg-white text-slate-500 border-slate-200 hover:text-slate-700 hover:bg-slate-50'
                              )}
                              title="Configure granular CRUD actions for this sub-module"
                            >
                              <SlidersHorizontal className="w-3 h-3" />
                              <span className="hidden sm:inline">Actions</span>
                              <span className="font-mono text-[9px] text-slate-400">
                                ({childRow.actions?.length || 0})
                              </span>
                            </button>

                            {/* Switch */}
                            <button
                              type="button"
                              role="switch"
                              aria-checked={isChildEnabled}
                              onClick={() => onToggleEnabled(selectedRole, childMod, !isChildEnabled)}
                              style={{
                                backgroundColor: !isParentEnabled
                                  ? '#e2e8f0'
                                  : isChildEnabled
                                  ? '#ea580c'
                                  : '#cbd5e1',
                              }}
                              className={clsx(
                                'w-11 h-6 rounded-full transition-colors relative cursor-pointer flex items-center p-0.5 focus:outline-none focus:ring-2 focus:ring-orange-500/30 shadow-2xs',
                                !isParentEnabled
                                  ? '!bg-slate-200 cursor-not-allowed opacity-60'
                                  : isChildEnabled
                                  ? '!bg-orange-600 hover:!bg-orange-500'
                                  : '!bg-slate-300 hover:!bg-slate-400'
                              )}
                              aria-label={`Toggle ${childMod} for ${selectedRole}`}
                              title={
                                !isParentEnabled
                                  ? `Enable this submodule (will also enable parent ${parentMeta?.label})`
                                  : isChildEnabled
                                  ? 'Click to revoke access'
                                  : 'Click to grant access'
                              }
                            >
                              <span
                                className={clsx(
                                  'w-5 h-5 rounded-full bg-white shadow-xs transition-transform transform',
                                  isChildEnabled ? 'translate-x-5' : 'translate-x-0'
                                )}
                              />
                            </button>

                            {/* Status Badge */}
                            <span
                              className={clsx(
                                'px-2.5 py-0.5 rounded-full text-[11px] font-extrabold transition-colors min-w-[66px] text-center shadow-2xs',
                                !isParentEnabled
                                  ? 'bg-slate-100 text-slate-400 border border-slate-200'
                                  : isChildEnabled
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                  : 'bg-slate-100 text-slate-500 border border-slate-200'
                              )}
                            >
                              {!isParentEnabled ? 'Denied' : isChildEnabled ? 'Allowed' : 'Denied'}
                            </span>
                          </div>
                        </div>

                        {/* Granular Actions Drawer (If expanded) */}
                        {showActions && (
                          <div className="px-5 pl-14 py-2.5 bg-orange-50/30 border-t border-dashed border-[#ece0d6] flex flex-wrap items-center gap-2">
                            <span className="text-[10.5px] font-bold text-slate-600 uppercase tracking-wider mr-1">
                              Action Permissions:
                            </span>

                            {ACTION_CONFIG.map(({ action, label, icon: Icon }) => {
                              const isChecked = isChildEnabled && childRow.actions.includes(action);

                              return (
                                <button
                                  key={action}
                                  type="button"
                                  onClick={() => {
                                    if (!isChildEnabled) {
                                      onToggleAction(selectedRole, childMod, action, true);
                                    } else {
                                      onToggleAction(selectedRole, childMod, action, !childRow.actions.includes(action));
                                    }
                                  }}
                                  className={clsx(
                                    'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10.5px] font-semibold border transition-all cursor-pointer',
                                    isChecked
                                      ? 'bg-white text-orange-700 border-orange-300 shadow-2xs'
                                      : 'bg-white/60 text-slate-400 border-slate-200 hover:text-slate-700 hover:bg-white'
                                  )}
                                  title={`${label} action: ${isChecked ? 'Allowed' : 'Denied'}`}
                                >
                                  <Icon className={clsx('w-3 h-3', isChecked ? 'text-orange-600' : 'text-slate-400')} />
                                  <span>{label}</span>
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
