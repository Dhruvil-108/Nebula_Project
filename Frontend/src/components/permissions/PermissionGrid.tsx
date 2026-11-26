import React, { useRef, useState, useEffect } from 'react';
import {
  ShieldCheck,
  CheckCheck,
  XCircle,
  Users,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  ArrowLeftRight,
} from 'lucide-react';
import { clsx } from 'clsx';
import {
  MODULE_METADATA,
  type PermissionAction,
  type PermissionModule,
  type PermissionRole,
  type PermissionRow,
} from '../../types/permissions';
import { PermissionGridRow } from './PermissionGridRow';

interface PermissionGridProps {
  roles: PermissionRole[];
  modules: PermissionModule[];
  gridState: Record<string, PermissionRow>;
  dirtyCells: Set<string>;
  searchQuery?: string;
  onClearSearch?: () => void;
  onToggleEnabled: (role: PermissionRole, module: PermissionModule, enabled: boolean) => void;
  onToggleAction: (
    role: PermissionRole,
    module: PermissionModule,
    action: PermissionAction,
    active: boolean
  ) => void;
  onBatchRow: (role: PermissionRole, enableAll: boolean) => void;
  onBatchColumn: (module: PermissionModule, enableAll: boolean) => void;
}

export const PermissionGridSkeleton: React.FC = () => {
  return (
    <div className="w-full overflow-hidden rounded-2xl border border-[#ece0d6] bg-white shadow-xs animate-pulse">
      <div className="h-16 bg-[#fbf5f0] border-b border-[#ece0d6]" />
      <div className="divide-y divide-[#ece0d6]">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="flex items-center gap-4 px-6 py-5">
            <div className="w-44 h-9 bg-[#fbf0e7] rounded-xl" />
            <div className="flex-1 grid grid-cols-4 gap-4">
              <div className="h-16 bg-[#faf8f6] rounded-xl border border-[#ece0d6]/50" />
              <div className="h-16 bg-[#faf8f6] rounded-xl border border-[#ece0d6]/50" />
              <div className="h-16 bg-[#faf8f6] rounded-xl border border-[#ece0d6]/50" />
              <div className="h-16 bg-[#faf8f6] rounded-xl border border-[#ece0d6]/50" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export const PermissionGrid: React.FC<PermissionGridProps> = ({
  roles,
  modules,
  gridState,
  dirtyCells,
  searchQuery,
  onClearSearch,
  onToggleEnabled,
  onToggleAction,
  onBatchRow,
  onBatchColumn,
}) => {
  const tableContainerRef = useRef<HTMLDivElement>(null);
  const topScrollRef = useRef<HTMLDivElement>(null);

  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);
  const [scrollProgress, setScrollProgress] = useState(0);

  const totalTableWidth = Math.max(1400, 260 + modules.length * 220);

  // Measure and update horizontal scroll state
  const checkScrollState = () => {
    if (!tableContainerRef.current) return;
    const { scrollLeft, scrollWidth, clientWidth } = tableContainerRef.current;
    setCanScrollLeft(scrollLeft > 15);
    setCanScrollRight(scrollLeft + clientWidth < scrollWidth - 15);
    const maxScroll = scrollWidth - clientWidth;
    setScrollProgress(maxScroll > 0 ? Math.round((scrollLeft / maxScroll) * 100) : 0);
  };

  useEffect(() => {
    checkScrollState();
    window.addEventListener('resize', checkScrollState);
    return () => window.removeEventListener('resize', checkScrollState);
  }, [modules, roles]);

  // Synchronize Top Mirror Scrollbar with Main Grid Scrollbar
  const handleTopScroll = () => {
    if (topScrollRef.current && tableContainerRef.current) {
      tableContainerRef.current.scrollLeft = topScrollRef.current.scrollLeft;
    }
  };

  const handleTableScroll = () => {
    if (topScrollRef.current && tableContainerRef.current) {
      topScrollRef.current.scrollLeft = tableContainerRef.current.scrollLeft;
    }
    checkScrollState();
  };

  const scrollByAmount = (amount: number) => {
    if (tableContainerRef.current) {
      tableContainerRef.current.scrollBy({ left: amount, behavior: 'smooth' });
    }
  };

  const scrollToEdge = (edge: 'start' | 'end') => {
    if (tableContainerRef.current) {
      tableContainerRef.current.scrollTo({
        left: edge === 'start' ? 0 : tableContainerRef.current.scrollWidth,
        behavior: 'smooth',
      });
    }
  };

  return (
    <div className="space-y-3">
      {/* ── Top Horizontal Navigation & Quick Scroll Bar ── */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl bg-orange-50/70 border border-orange-200/80 shadow-2xs">
        <div className="flex items-center gap-2.5 text-xs text-slate-800">
          <div className="w-2.5 h-2.5 rounded-full bg-orange-500 animate-pulse" />
          <div className="flex items-center gap-1.5 font-bold text-slate-900">
            <ArrowLeftRight className="w-3.5 h-3.5 text-orange-600" />
            <span>Horizontal Matrix Scroller:</span>
          </div>
          <span className="text-slate-600 text-[11px] hidden sm:inline">
            Showing all <strong className="text-slate-900 font-semibold">{modules.length} modules</strong> across <strong className="text-slate-900 font-semibold">{roles.length} roles</strong>
          </span>
          <span className="px-2 py-0.5 rounded-full bg-white text-orange-700 text-[10px] font-extrabold border border-orange-200 shadow-2xs font-mono">
            {scrollProgress}% Scrolled
          </span>
        </div>

        {/* Quick Horizontal Jump Controls */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => scrollToEdge('start')}
            disabled={!canScrollLeft}
            className="p-1.5 rounded-lg text-slate-600 bg-white border border-slate-200 hover:border-orange-300 hover:bg-orange-50 disabled:opacity-40 transition-colors cursor-pointer disabled:cursor-not-allowed"
            title="Scroll to first column"
          >
            <ChevronsLeft className="w-4 h-4 text-slate-700" />
          </button>

          <button
            type="button"
            onClick={() => scrollByAmount(-450)}
            disabled={!canScrollLeft}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold text-slate-700 bg-white border border-slate-200 hover:border-orange-300 hover:bg-orange-50 disabled:opacity-40 transition-all shadow-2xs cursor-pointer disabled:cursor-not-allowed"
            title="Scroll left by columns"
          >
            <ChevronLeft className="w-4 h-4 text-orange-600" />
            <span>Scroll Left</span>
          </button>

          <button
            type="button"
            onClick={() => scrollByAmount(450)}
            disabled={!canScrollRight}
            className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-lg text-xs font-bold text-white bg-gradient-to-r from-orange-600 to-orange-500 hover:from-orange-500 hover:to-orange-600 disabled:opacity-40 shadow-xs shadow-orange-500/20 transition-all cursor-pointer disabled:cursor-not-allowed"
            title="Scroll right by columns"
          >
            <span>Scroll Right</span>
            <ChevronRight className="w-4 h-4 text-white" />
          </button>

          <button
            type="button"
            onClick={() => scrollToEdge('end')}
            disabled={!canScrollRight}
            className="p-1.5 rounded-lg text-slate-600 bg-white border border-slate-200 hover:border-orange-300 hover:bg-orange-50 disabled:opacity-40 transition-colors cursor-pointer disabled:cursor-not-allowed"
            title="Scroll to last column"
          >
            <ChevronsRight className="w-4 h-4 text-slate-700" />
          </button>
        </div>
      </div>

      {/* ── Top Mirror Scrollbar (Directly above the table) ── */}
      <div
        ref={topScrollRef}
        onScroll={handleTopScroll}
        className="w-full overflow-x-auto rounded-lg bg-orange-100/50 border border-orange-200/80 h-3.5 permissions-grid-top-scrollbar"
        title="Scroll table horizontally"
      >
        <div style={{ width: `${totalTableWidth}px`, height: '1px' }} />
      </div>

      {/* ── Main Permissions Grid Table Container ── */}
      <div
        ref={tableContainerRef}
        onScroll={handleTableScroll}
        className="permissions-grid w-full overflow-x-auto rounded-2xl border border-[#ece0d6] bg-white shadow-sm"
      >
        <table
          className="border-collapse text-left"
          style={{ minWidth: `${totalTableWidth}px`, width: '100%' }}
        >
          {/* Table Header */}
          <thead>
            <tr className="border-b border-[#ece0d6] bg-[#fbf5f0] text-[#6b6b6b]">
              {/* Pinned Sticky Header for Role Column */}
              <th className="sticky left-0 z-30 bg-[#fbf5f0] px-4 py-4 text-xs font-semibold tracking-wider uppercase min-w-[240px] max-w-[260px] border-r border-[#ece0d6] shadow-[4px_0_12px_rgba(0,0,0,0.06)]">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-[#f97316]" />
                  <span className="text-[#1a1a1a] font-bold">Role / Module Matrix</span>
                </div>
                <p className="text-[10px] text-[#6b6b6b] font-normal lowercase tracking-normal mt-0.5 font-mono">
                  {roles.length} {roles.length === 1 ? 'available role' : 'available roles'}
                </p>
              </th>

              {/* Module Column Headers */}
              {modules.map((mod) => {
                const meta = MODULE_METADATA[mod];
                return (
                  <th key={mod} className="px-3 py-3 min-w-[210px] align-top bg-[#fbf5f0]">
                    <div className="flex flex-col gap-1.5 p-2.5 rounded-xl bg-white border border-[#ece0d6] shadow-2xs">
                      <div className="flex items-center justify-between">
                        <span
                          className={clsx(
                            'inline-flex items-center px-2 py-0.5 rounded-lg text-xs font-bold border shadow-2xs',
                            meta?.badgeBg || 'bg-[#fff7ed]',
                            meta?.color || 'text-[#ea580c]',
                            meta?.badgeBorder || 'border-[#fed7aa]'
                          )}
                        >
                          {meta?.label || mod.toUpperCase()}
                        </span>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onBatchColumn(mod, true)}
                            title={`Enable ${meta?.label || mod} for all roles`}
                            className="p-1 rounded-md text-[#6b6b6b] hover:text-emerald-700 hover:bg-emerald-50 transition-colors cursor-pointer"
                          >
                            <CheckCheck className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onBatchColumn(mod, false)}
                            title={`Disable ${meta?.label || mod} for all roles`}
                            className="p-1 rounded-md text-[#6b6b6b] hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="flex items-center gap-1">
                        {meta?.isParent ? (
                          <span className="text-[9px] uppercase font-mono font-extrabold text-orange-700 bg-orange-100/80 px-1.5 py-0.5 rounded border border-orange-200">
                            Parent Module
                          </span>
                        ) : meta?.parent ? (
                          <span className="text-[9px] uppercase font-mono font-medium text-slate-600 bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200">
                            ↳ Sub-Module of {meta.parent.toUpperCase()}
                          </span>
                        ) : null}
                      </div>

                      <p
                        className="text-[11px] text-[#6b6b6b] line-clamp-1 font-normal leading-tight"
                        title={meta?.description}
                      >
                        {meta?.description}
                      </p>
                    </div>
                  </th>
                );
              })}
            </tr>
          </thead>

          {/* Table Body */}
          <tbody className="divide-y divide-[#ece0d6] bg-white">
            {roles.length === 0 ? (
              <tr>
                <td
                  colSpan={modules.length + 1}
                  className="px-6 py-16 text-center text-[#6b6b6b] bg-[#faf8f6]/50"
                >
                  <div className="flex flex-col items-center justify-center gap-3 max-w-md mx-auto">
                    <div className="w-12 h-12 rounded-2xl bg-[#fbf0e7] border border-[#ece0d6] flex items-center justify-center text-[#f97316]">
                      <Users className="w-6 h-6 text-[#f97316]" />
                    </div>
                    <h4 className="text-base font-semibold text-[#1a1a1a]">
                      {searchQuery ? 'No matching roles found' : 'No Role Accounts Available'}
                    </h4>
                    <p className="text-xs text-[#6b6b6b] leading-relaxed">
                      {searchQuery ? (
                        <>
                          No active role accounts match &ldquo;{searchQuery}&rdquo;. Try clearing your search query.
                        </>
                      ) : (
                        'Only roles with active user accounts in your organization are shown in this matrix. Once accounts with designated roles (e.g. Employee, Manager, HR) are created, their permission controls will appear here automatically.'
                      )}
                    </p>
                    {searchQuery && onClearSearch && (
                      <button
                        type="button"
                        onClick={onClearSearch}
                        className="mt-2 px-3.5 py-1.5 rounded-xl text-xs font-semibold text-[#1a1a1a] hover:bg-[#fbf0e7] border border-[#ece0d6] transition-colors cursor-pointer"
                      >
                        Clear search filter
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ) : (
              roles.map((role) => {
                const rowValues: Record<PermissionModule, PermissionRow> = {} as any;
                modules.forEach((mod) => {
                  const key = `${role}-${mod}`;
                  rowValues[mod] = gridState[key] || {
                    role,
                    module: mod,
                    enabled: false,
                    actions: [],
                  };
                });

                return (
                  <PermissionGridRow
                    key={role}
                    role={role}
                    modules={modules}
                    rowValues={rowValues}
                    dirtyCells={dirtyCells}
                    onToggleEnabled={onToggleEnabled}
                    onToggleAction={onToggleAction}
                    onBatchRow={onBatchRow}
                  />
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
