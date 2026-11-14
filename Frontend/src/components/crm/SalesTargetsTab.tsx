import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Target,
  TrendingUp,
  Award,
  DollarSign,
  Percent,
  Plus,
  Search,
  CheckCircle2,
  AlertCircle,
  X,
  Users,
  Sparkles,
} from 'lucide-react';
import { useSalesTargets, useCreateSalesTarget } from '../../hooks/useCrm';
import { useModuleAccess } from '../../hooks/useModuleAccess';
import { Drawer } from './Drawer';
import { InfoTile } from './InfoTile';
import type { SalesTarget, CommissionTier } from '../../types/crm';

export const SalesTargetsTab: React.FC = () => {
  const { can } = useModuleAccess('crm');
  const canManage = can('manage_settings');

  const [search, setSearch] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);

  // Form State
  const [employeeId, setEmployeeId] = useState('');
  const [period, setPeriod] = useState(`Q4 ${new Date().getFullYear()}`);
  const [targetAmount, setTargetAmount] = useState(100000);
  const [commissionTiers, setCommissionTiers] = useState<CommissionTier[]>([
    { minAttainmentPercent: 0, commissionPercent: 5 },
    { minAttainmentPercent: 80, commissionPercent: 8 },
    { minAttainmentPercent: 100, commissionPercent: 12 },
  ]);

  const { data: targets, isLoading, isError } = useSalesTargets();
  const createMutation = useCreateSalesTarget();

  const filteredTargets = (targets || []).filter((t) => {
    if (!search) return true;
    const s = search.toLowerCase();
    const empName = typeof t.employeeId === 'object' && t.employeeId ? `${(t.employeeId as any).firstName || ''} ${(t.employeeId as any).lastName || ''}`.toLowerCase() : '';
    return t.period.toLowerCase().includes(s) || empName.includes(s);
  });

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!employeeId || !period) return;

    createMutation.mutate(
      {
        employeeId: { _id: employeeId } as any,
        period,
        targetAmount: Number(targetAmount),
        commissionTiers,
      },
      {
        onSuccess: () => {
          setShowCreateModal(false);
        },
      }
    );
  };

  const getAttainmentColor = (pct: number) => {
    if (pct >= 100) return 'text-emerald-700 bg-emerald-50 border-emerald-200';
    if (pct >= 75) return 'text-blue-700 bg-blue-50 border-blue-200';
    if (pct >= 50) return 'text-amber-700 bg-amber-50 border-amber-200';
    return 'text-rose-700 bg-rose-50 border-rose-200';
  };

  return (
    <div className="space-y-6">
      {/* Integration Banner */}
      <div className="p-4 rounded-2xl bg-gradient-to-r from-purple-50 to-indigo-50 border border-purple-200/80 shadow-2xs">
        <div className="flex items-start gap-3">
          <div className="w-8 h-8 rounded-xl bg-purple-500/15 text-purple-700 flex items-center justify-center shrink-0 mt-0.5">
            <Award className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-purple-900">
              HRMS Quota Attainment & Tiered Commission Engine
            </h3>
            <p className="text-xs text-purple-800/85 mt-1 leading-relaxed">
              Sales performance connects directly with HRMS Employee records. When client invoices are fully settled, realized revenue credits the rep's quota attainment percentage and computes commissions across accelerator tiers.
            </p>
          </div>
        </div>
      </div>

      {/* Filter / Actions Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 rounded-2xl bg-white border border-[#ECE0D6] shadow-2xs">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#6B6B6B]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search employee or period..."
            className="w-full pl-9 pr-3 py-1.5 text-xs rounded-xl border border-[#ECE0D6] bg-white text-[#1A1A1A] placeholder-[#6B6B6B]/60 focus:outline-none focus:border-[#f97316]"
          />
        </div>

        <div className="flex items-center gap-2">
          {canManage && (
            <button
              type="button"
              onClick={() => setShowCreateModal(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-[#f97316] text-white hover:bg-[#ea580c] shadow-2xs transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Assign Quota Target</span>
            </button>
          )}
        </div>
      </div>

      {/* Target Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {isLoading ? (
          [...Array(3)].map((_, i) => (
            <div key={i} className="h-44 rounded-2xl bg-[#fff7ed] animate-pulse" />
          ))
        ) : isError ? (
          <div className="col-span-full p-8 text-center text-xs text-rose-600">
            Failed to load quota targets.
          </div>
        ) : filteredTargets.length === 0 ? (
          <div className="col-span-full p-12 text-center rounded-2xl border border-dashed border-[#ECE0D6] bg-[#FBF8F4]">
            <Target className="w-10 h-10 text-[#E8DCCE] mx-auto mb-2" />
            <p className="text-sm font-medium text-[#1A1A1A]">No Quota Targets Assigned</p>
            <p className="text-xs text-[#6B6B6B] mt-1">
              Assign sales quotas to reps to track revenue attainment and automated commissions.
            </p>
          </div>
        ) : (
          filteredTargets.map((t) => {
            const emp = t.employeeId as any;
            const empName = emp ? `${emp.firstName || ''} ${emp.lastName || ''}`.trim() : 'Sales Representative';
            const attainmentPct = t.targetAmount > 0 ? Math.round((t.achievedAmount / t.targetAmount) * 100) : 0;

            return (
              <div
                key={t._id}
                className="p-5 rounded-2xl bg-white border border-[#ECE0D6] shadow-2xs space-y-4 hover:border-[#f97316]/40 transition-all"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <h4 className="text-sm font-bold text-[#1A1A1A]">{empName}</h4>
                    <p className="text-xs text-[#6B6B6B] mt-0.5">{emp?.designation || emp?.department || 'Sales Executive'}</p>
                  </div>
                  <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#fff7ed] text-[#f97316] border border-[#fed7aa]">
                    {t.period}
                  </span>
                </div>

                {/* Progress Strip */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#6B6B6B]">Attainment:</span>
                    <span className={`px-2 py-0.5 rounded-full text-xs font-bold border ${getAttainmentColor(attainmentPct)}`}>
                      {attainmentPct}%
                    </span>
                  </div>

                  <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        attainmentPct >= 100
                          ? 'bg-emerald-500'
                          : attainmentPct >= 75
                          ? 'bg-blue-500'
                          : attainmentPct >= 50
                          ? 'bg-amber-500'
                          : 'bg-rose-500'
                      }`}
                      style={{ width: `${Math.min(attainmentPct, 100)}%` }}
                    />
                  </div>
                </div>

                {/* Metrics Breakdown */}
                <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#F3EDE4] text-xs">
                  <div>
                    <span className="text-[10px] text-[#6B6B6B] block">Quota</span>
                    <span className="font-mono font-bold text-[#1A1A1A]">
                      ${t.targetAmount.toLocaleString()}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-[#6B6B6B] block">Achieved</span>
                    <span className="font-mono font-bold text-emerald-600">
                      ${t.achievedAmount.toLocaleString()}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-[#6B6B6B] block">Commission</span>
                    <span className="font-mono font-bold text-purple-700">
                      ${t.commissionEarned.toLocaleString()}
                    </span>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Assign Quota Modal */}
      <AnimatePresence>
        {showCreateModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/40 backdrop-blur-xs"
              onClick={() => setShowCreateModal(false)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              className="relative w-full max-w-md bg-white rounded-2xl shadow-2xl border border-[#ECE0D6] p-6 z-10"
            >
              <div className="flex items-center justify-between pb-3 border-b border-[#ECE0D6]">
                <h3 className="text-base font-bold text-[#1A1A1A]">Assign Quota & Commission</h3>
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="p-1 rounded-lg text-slate-400 hover:text-slate-700"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleCreateSubmit} className="mt-4 space-y-3.5">
                <div>
                  <label className="block text-xs font-semibold text-[#1A1A1A] mb-1">Employee ID *</label>
                  <input
                    type="text"
                    required
                    placeholder="Enter Employee MongoDB ID or Rep ID"
                    value={employeeId}
                    onChange={(e) => setEmployeeId(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-[#ECE0D6]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#1A1A1A] mb-1">Sales Period</label>
                    <input
                      type="text"
                      required
                      value={period}
                      onChange={(e) => setPeriod(e.target.value)}
                      placeholder="e.g. Q4 2026"
                      className="w-full px-3 py-2 text-xs rounded-xl border border-[#ECE0D6]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#1A1A1A] mb-1">Target Amount ($)</label>
                    <input
                      type="number"
                      required
                      value={targetAmount}
                      onChange={(e) => setTargetAmount(Number(e.target.value))}
                      className="w-full px-3 py-2 text-xs font-mono rounded-xl border border-[#ECE0D6]"
                    />
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-[#FBF8F4] border border-[#ECE0D6] space-y-2 text-xs">
                  <div className="flex items-center justify-between font-semibold text-[#1A1A1A]">
                    <span>Commission Accelerators</span>
                    <span className="text-[10px] text-[#6B6B6B]">Tiered Rate</span>
                  </div>
                  <div className="space-y-1 text-[#6B6B6B]">
                    <div className="flex justify-between">
                      <span>0% - 80% Attainment:</span>
                      <span className="font-mono font-bold text-slate-800">5%</span>
                    </div>
                    <div className="flex justify-between">
                      <span>80% - 100% Attainment:</span>
                      <span className="font-mono font-bold text-slate-800">8%</span>
                    </div>
                    <div className="flex justify-between">
                      <span>&gt; 100% Attainment:</span>
                      <span className="font-mono font-bold text-emerald-600">12%</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#ECE0D6]">
                  <button
                    type="button"
                    onClick={() => setShowCreateModal(false)}
                    className="px-3 py-1.5 rounded-xl text-xs font-medium border border-[#ECE0D6]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={createMutation.isPending}
                    className="px-4 py-1.5 rounded-xl text-xs font-semibold bg-[#f97316] hover:bg-[#ea580c] text-white shadow-2xs"
                  >
                    {createMutation.isPending ? 'Assigning...' : 'Save Quota'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
