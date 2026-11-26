import React from 'react';
import { Eye, Plus, Pencil, Trash2, CheckCheck, Lock } from 'lucide-react';
import { clsx } from 'clsx';
import {
  CHILD_TO_PARENT,
  type PermissionAction,
  type PermissionModule,
  type PermissionRole,
  type PermissionRow,
} from '../../types/permissions';

interface PermissionCellProps {
  role: PermissionRole;
  module: PermissionModule;
  value: PermissionRow;
  isDirty: boolean;
  parentEnabled?: boolean;
  onToggleEnabled: (role: PermissionRole, module: PermissionModule, enabled: boolean) => void;
  onToggleAction: (
    role: PermissionRole,
    module: PermissionModule,
    action: PermissionAction,
    active: boolean
  ) => void;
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

export const PermissionCell: React.FC<PermissionCellProps> = ({
  role,
  module,
  value,
  isDirty,
  parentEnabled = true,
  onToggleEnabled,
  onToggleAction,
}) => {
  const { enabled, actions = [] } = value;
  const parentName = CHILD_TO_PARENT[module];
  const isChild = !!parentName;
  const isParentLocked = isChild && !parentEnabled;

  return (
    <div
      className={clsx(
        'relative p-3 rounded-xl border transition-all duration-200 flex flex-col gap-2.5 select-none',
        enabled && !isParentLocked
          ? 'bg-white border-[#ece0d6] shadow-xs hover:border-[#fed7aa] hover:shadow-sm'
          : isParentLocked
          ? 'bg-amber-50/40 border-amber-200/60 opacity-60 hover:opacity-90'
          : 'bg-[#faf8f6] border-[#f0e6de] opacity-75 hover:opacity-100',
        isDirty && 'ring-2 ring-orange-500/40 border-orange-300 bg-orange-50/20'
      )}
    >
      {/* Unsaved change indicator dot */}
      {isDirty && (
        <span
          className="absolute -top-1.5 -right-1.5 w-3 h-3 rounded-full bg-orange-600 ring-2 ring-white shadow-xs flex items-center justify-center animate-pulse z-10"
          title="Unsaved modification"
        />
      )}

      {/* Parent lock indicator banner if parent module is disabled */}
      {isParentLocked && (
        <div
          className="flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-100/80 border border-amber-300 text-amber-900 text-[10px] font-semibold tracking-tight"
          title={`Parent module ${parentName?.toUpperCase()} is currently disabled for this role. Enabling this submodule will also activate ${parentName?.toUpperCase()}.`}
        >
          <Lock className="w-2.5 h-2.5 text-amber-700 flex-shrink-0" />
          <span className="truncate">Requires {parentName?.toUpperCase()}</span>
        </div>
      )}

      {/* Module Master Switch row */}
      <div className="flex items-center justify-between gap-2 border-b border-[#ece0d6] pb-2">
        <button
          type="button"
          onClick={() => onToggleEnabled(role, module, !enabled)}
          className="flex items-center gap-1.5 focus:outline-none cursor-pointer group text-left"
          title={
            isParentLocked
              ? `Click to activate ${module} and auto-enable ${parentName?.toUpperCase()}`
              : enabled
              ? 'Click to disable module access'
              : 'Click to enable module access'
          }
        >
          <span className="text-[11px] font-bold text-slate-700 uppercase tracking-wider group-hover:text-orange-600 transition-colors">
            Access
          </span>
          <span
            className={clsx(
              'px-1.5 py-0.2 rounded text-[9px] font-bold uppercase transition-colors',
              enabled && !isParentLocked
                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                : isParentLocked
                ? 'bg-amber-100 text-amber-800 border border-amber-300'
                : 'bg-slate-100 text-slate-500 border border-slate-200'
            )}
          >
            {enabled && !isParentLocked ? 'Active' : isParentLocked ? 'Parent Off' : 'Off'}
          </span>
        </button>

        {/* Working, visible iOS-style switch */}
        <button
          type="button"
          role="switch"
          aria-checked={enabled && !isParentLocked}
          onClick={() => onToggleEnabled(role, module, !enabled)}
          style={{
            backgroundColor: enabled && !isParentLocked ? '#ea580c' : '#cbd5e1',
          }}
          className={clsx(
            'w-9 h-5 rounded-full transition-colors relative cursor-pointer flex items-center p-0.5 focus:outline-none focus:ring-2 focus:ring-orange-500/30',
            enabled && !isParentLocked ? '!bg-orange-600' : '!bg-slate-300 hover:!bg-slate-400'
          )}
          aria-label={`Toggle ${module} module for ${role}`}
          title={
            isParentLocked
              ? `Enable this submodule (will also enable parent ${parentName?.toUpperCase()})`
              : enabled
              ? 'Click to turn off module'
              : 'Click to turn on module'
          }
        >
          <span
            className={clsx(
              'w-4 h-4 rounded-full bg-white shadow-xs transition-transform transform',
              enabled && !isParentLocked ? 'translate-x-4' : 'translate-x-0'
            )}
          />
        </button>
      </div>

      {/* Action Checkboxes / Icon Toggles */}
      <div className="grid grid-cols-5 gap-1 transition-all duration-200">
        {ACTION_CONFIG.map(({ action, label, icon: Icon }) => {
          const isChecked = enabled && !isParentLocked && actions.includes(action);

          return (
            <button
              key={action}
              type="button"
              onClick={() => {
                if (!enabled || isParentLocked) {
                  // If module is currently off or parent locked, activating an action auto-activates the module and parent
                  onToggleAction(role, module, action, true);
                } else {
                  onToggleAction(role, module, action, !actions.includes(action));
                }
              }}
              title={`${label} (${action}): ${
                isChecked ? 'Allowed (click to revoke)' : 'Disabled (click to grant)'
              }`}
              aria-label={`${role} ${module} ${label}`}
              className={clsx(
                'group relative flex flex-col items-center justify-center p-1.5 rounded-lg border text-[10px] font-medium transition-all duration-150 select-none cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-orange-500',
                isChecked
                  ? 'bg-orange-50 text-orange-600 border-orange-200 font-semibold shadow-2xs'
                  : 'bg-white text-slate-400 border-slate-200 hover:text-slate-900 hover:bg-orange-50/50 hover:border-orange-200'
              )}
            >
              <Icon
                className={clsx(
                  'w-3.5 h-3.5 mb-0.5 transition-transform group-hover:scale-110',
                  isChecked ? 'text-orange-600' : 'text-slate-400 group-hover:text-slate-700'
                )}
              />
              <span className="leading-tight text-[9px] capitalize tracking-tight font-mono">
                {label.slice(0, 3)}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
