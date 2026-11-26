import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Coins,
  RefreshCw,
  TrendingUp,
  AlertTriangle,
  CheckCircle2,
  ArrowRight,
  Receipt,
  Users,
  Briefcase,
  Package,
  Layers,
  Sparkles,
  Info,
  RotateCcw,
  Loader2,
  X,
  ChevronDown,
  Sliders,
  Check,
} from 'lucide-react';
import {
  useLiveFxRate,
  useSupportedCurrencies,
  useCurrencyMigrationHistory,
  useExecuteCurrencyConversion,
  useRollbackCurrencyConversion,
} from '../../hooks/useCurrencyEngine';
import { useAuth } from '../../contexts/AuthContext';
import { getCurrencySymbol, POPULAR_CURRENCIES, formatMoney } from '../../lib/currency';
import type { SupportedCurrency } from '../../lib/adminApi';

const cardCls = 'rounded-2xl border border-[#ECE0D6] bg-white shadow-xs p-6';

export const CurrencyEngineTab: React.FC = () => {
  const { organization, updateOrganization } = useAuth();

  const currentCurrency = organization?.baseCurrency || 'USD';
  const currentSymbol = organization?.currencySymbol || getCurrencySymbol(currentCurrency);

  // Default target currency to INR if current is USD, otherwise USD
  const [targetCurrency, setTargetCurrency] = useState<string>(
    currentCurrency === 'USD' ? 'INR' : 'USD'
  );

  const [useCustomRate, setUseCustomRate] = useState<boolean>(false);
  const [customRate, setCustomRate] = useState<string>('');
  const [showAdvanced, setShowAdvanced] = useState<boolean>(false);
  const [strategy, setStrategy] = useState<'active_records_only' | 'full_historical'>('full_historical');
  const [showConfirmModal, setShowConfirmModal] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Queries & Mutations
  const { data: supportedCurrencies = [] } = useSupportedCurrencies();
  const {
    data: liveRateData,
    isLoading: isLiveRateLoading,
    isFetching: isLiveRateFetching,
    refetch: refetchLiveRate,
  } = useLiveFxRate(currentCurrency, targetCurrency);

  const { data: history = [], refetch: refetchHistory } = useCurrencyMigrationHistory();
  const executeMutation = useExecuteCurrencyConversion();
  const rollbackMutation = useRollbackCurrencyConversion();

  // If target currency equals current currency, pick alternative
  useEffect(() => {
    if (targetCurrency === currentCurrency) {
      setTargetCurrency(currentCurrency === 'USD' ? 'INR' : 'USD');
    }
  }, [currentCurrency]);

  // Selected effective exchange rate
  const effectiveRate = useCustomRate
    ? parseFloat(customRate) || 1.0
    : liveRateData?.rate || 1.0;

  // Sync custom rate with live rate default
  useEffect(() => {
    if (liveRateData?.rate) {
      setCustomRate(liveRateData.rate.toFixed(4));
    }
  }, [liveRateData?.rate]);

  const targetSymbol = getCurrencySymbol(targetCurrency);

  // Handle direct 1-click execution
  const handleExecuteConversion = async () => {
    setStatusMessage(null);
    try {
      const res = await executeMutation.mutateAsync({
        sourceCurrency: currentCurrency,
        targetCurrency,
        exchangeRate: effectiveRate,
        rateSource: useCustomRate ? 'manual_override' : 'live_market',
        liveProviderDetails: liveRateData
          ? { providerName: liveRateData.provider, fetchedAt: liveRateData.lastUpdated }
          : undefined,
        modules: ['expenses', 'crm', 'hrms', 'inventory', 'recruitment'],
        strategy,
        confirmationWord: 'CONVERT_CURRENCY',
        confirm: true,
      });

      setShowConfirmModal(false);
      setStatusMessage({
        type: 'success',
        text: `Successfully converted all workspace modules from ${currentCurrency} to ${targetCurrency} at live rate 1 ${currentCurrency} = ${effectiveRate.toFixed(4)} ${targetCurrency}! Converted ${res.recordsAffected.total} records.`,
      });

      if (updateOrganization) {
        updateOrganization({
          baseCurrency: res.targetCurrency,
          currencySymbol: res.currencySymbol,
        });
      }
      refetchHistory();
    } catch (err: any) {
      setStatusMessage({
        type: 'error',
        text: err?.response?.data?.error || err?.message || 'Execution failed. Please try again.',
      });
    }
  };

  // Handle Rollback
  const handleRollback = async (batchId: string) => {
    setStatusMessage(null);
    try {
      const res = await rollbackMutation.mutateAsync(batchId);
      setStatusMessage({
        type: 'success',
        text: `Successfully rolled back batch ${batchId}. Workspace base currency restored to ${res.restoredBaseCurrency} (${res.restoredCurrencySymbol}).`,
      });
      if (updateOrganization) {
        updateOrganization({
          baseCurrency: res.restoredBaseCurrency,
          currencySymbol: res.restoredCurrencySymbol,
        });
      }
      refetchHistory();
    } catch (err: any) {
      setStatusMessage({
        type: 'error',
        text: err?.response?.data?.error || 'Rollback failed. The snapshot may have expired.',
      });
    }
  };

  return (
    <div className="space-y-6">
      {/* ── Status Toast / Banner ── */}
      <AnimatePresence>
        {statusMessage && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className={`p-4 rounded-xl border flex items-start justify-between gap-3 ${
              statusMessage.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-rose-50 border-rose-200 text-rose-800'
            }`}
          >
            <div className="flex items-center gap-2 text-sm font-medium">
              {statusMessage.type === 'success' ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
              ) : (
                <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0" />
              )}
              <span>{statusMessage.text}</span>
            </div>
            <button
              onClick={() => setStatusMessage(null)}
              className="p-1 rounded-lg hover:bg-black/5 transition-colors text-slate-500"
            >
              <X className="w-4 h-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Top Header Card ── */}
      <div className={cardCls}>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#f97316]/20 to-[#fb923c]/10 border border-[#fed7aa] flex items-center justify-center text-[#ea580c] shadow-xs">
              <Coins className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-bold text-[#1A1A1A]">Workspace Currency Setting</h2>
                <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded-full bg-[#fff7ed] text-[#ea580c] border border-[#fed7aa]">
                  Live Market Engine
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-1 max-w-2xl">
                Select any currency to automatically convert all financial records across <strong>Expenses</strong>, <strong>CRM</strong>, <strong>Inventory</strong>, <strong>HRMS</strong>, and <strong>Recruitment</strong> using real-time interbank market rates.
              </p>
            </div>
          </div>

          {/* Current Currency Highlight */}
          <div className="flex items-center gap-3 bg-[#FBF8F4] border border-[#ECE0D6] rounded-xl px-4 py-3 shrink-0">
            <div className="w-10 h-10 rounded-xl bg-white border border-[#ECE0D6] flex items-center justify-center font-bold text-lg text-[#ea580c] shadow-2xs font-mono">
              {currentSymbol}
            </div>
            <div>
              <span className="text-[11px] uppercase tracking-wider text-slate-500 font-semibold block">
                Current Operating Currency
              </span>
              <span className="text-sm font-bold text-[#1A1A1A] font-mono">
                {currentCurrency} ({currentSymbol})
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* ── Main Currency Switcher Card ── */}
      <div className={cardCls}>
        <div className="space-y-6">
          <div>
            <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block mb-2">
              1. Choose Target Currency
            </label>
            <p className="text-xs text-slate-500 mb-4">
              Click a popular currency or select from the full list to fetch the live interbank exchange rate.
            </p>

            {/* Quick Pick Pills */}
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2.5">
              {POPULAR_CURRENCIES.map((curr) => {
                const isCurrent = curr.code === currentCurrency;
                const isSelected = curr.code === targetCurrency;
                return (
                  <button
                    key={curr.code}
                    disabled={isCurrent}
                    onClick={() => {
                      setTargetCurrency(curr.code);
                      setUseCustomRate(false);
                    }}
                    className={`p-3 rounded-xl border text-left transition-all relative flex flex-col justify-between ${
                      isCurrent
                        ? 'border-slate-200 bg-slate-50 opacity-60 cursor-not-allowed'
                        : isSelected
                        ? 'border-[#ea580c] bg-orange-50/50 shadow-xs ring-2 ring-orange-500/20'
                        : 'border-[#ECE0D6] bg-white hover:border-orange-300 hover:bg-orange-50/20'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-sm text-slate-900 font-mono">
                        {curr.code}
                      </span>
                      <span className="text-xs font-bold text-slate-600 bg-white border border-slate-200/80 px-1.5 py-0.5 rounded shadow-2xs font-mono">
                        {curr.symbol}
                      </span>
                    </div>
                    <span className="text-[11px] text-slate-500 truncate mt-1">
                      {curr.name}
                    </span>
                    {isCurrent && (
                      <span className="text-[9px] font-semibold text-slate-400 mt-1 uppercase">
                        Active Base
                      </span>
                    )}
                    {isSelected && !isCurrent && (
                      <span className="text-[9px] font-bold text-orange-600 mt-1 uppercase flex items-center gap-1">
                        <Check className="w-3 h-3" /> Selected
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Full ISO Currency Selector */}
            <div className="mt-4 flex items-center gap-3">
              <span className="text-xs font-medium text-slate-500">Or select any currency:</span>
              <select
                value={targetCurrency}
                onChange={(e) => {
                  setTargetCurrency(e.target.value);
                  setUseCustomRate(false);
                }}
                className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
              >
                {supportedCurrencies.map((c: SupportedCurrency) => (
                  <option key={c.code} value={c.code} disabled={c.code === currentCurrency}>
                    {c.code} — {c.name} ({c.symbol}) {c.code === currentCurrency ? '(Current)' : ''}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <hr className="border-slate-100" />

          {/* ── Live Rate & Conversion Preview Card ── */}
          <div className="bg-gradient-to-br from-[#FFF9F3] via-white to-[#FBF8F4] border border-[#fed7aa]/60 rounded-2xl p-5 sm:p-6 shadow-xs">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200/80">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    Live Market Exchange Rate
                  </span>
                  <button
                    onClick={() => refetchLiveRate()}
                    disabled={isLiveRateFetching}
                    className="p-1 rounded-lg hover:bg-black/5 text-slate-500 hover:text-slate-800 transition-colors"
                    title="Refresh live rate"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isLiveRateFetching ? 'animate-spin' : ''}`} />
                  </button>
                </div>

                <div className="flex flex-wrap items-baseline gap-2 pt-1">
                  <span className="text-sm font-semibold text-slate-500">1 {currentCurrency} =</span>
                  <span className="text-3xl font-extrabold text-slate-900 font-mono tracking-tight">
                    {isLiveRateLoading ? (
                      <Loader2 className="w-6 h-6 animate-spin text-orange-500 inline" />
                    ) : (
                      effectiveRate.toFixed(4)
                    )}
                  </span>
                  <span className="text-lg font-bold text-orange-600 font-mono">
                    {targetCurrency} ({targetSymbol})
                  </span>
                </div>

                <div className="text-[11px] text-slate-500 flex flex-wrap items-center gap-3">
                  <span>
                    Provider: <strong>{liveRateData?.provider || 'Interbank Rates (Open Exchange Rates / ECB)'}</strong>
                  </span>
                  <span>•</span>
                  <span>
                    Updated:{' '}
                    {liveRateData?.lastUpdated
                      ? new Date(liveRateData.lastUpdated).toLocaleTimeString()
                      : 'Just now'}
                  </span>
                </div>

                {/* Example preview formula */}
                <div className="pt-2">
                  <span className="text-xs text-slate-600 bg-white/80 border border-orange-200/60 rounded-lg px-3 py-1.5 inline-flex items-center gap-2 font-mono">
                    <span>Example: {formatMoney(1000, currentCurrency, { showCode: true })}</span>
                    <ArrowRight className="w-3.5 h-3.5 text-orange-500" />
                    <span className="font-bold text-orange-700">
                      {formatMoney(1000 * effectiveRate, targetCurrency, { showCode: true })}
                    </span>
                  </span>
                </div>
              </div>

              {/* Action Button */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 lg:shrink-0">
                <button
                  onClick={() => setShowConfirmModal(true)}
                  disabled={executeMutation.isPending || isLiveRateLoading || currentCurrency === targetCurrency}
                  className="inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-xl font-bold text-sm text-white bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-700 hover:to-amber-700 shadow-md hover:shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                >
                  {executeMutation.isPending ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Converting all modules...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4 text-amber-200" />
                      <span>Convert All Modules to {targetCurrency} ({targetSymbol})</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Advanced toggle */}
            <div className="mt-4 pt-3 border-t border-orange-100 flex items-center justify-between text-xs text-slate-500">
              <button
                onClick={() => setShowAdvanced(!showAdvanced)}
                className="inline-flex items-center gap-1.5 hover:text-orange-600 transition-colors font-medium cursor-pointer"
              >
                <Sliders className="w-3.5 h-3.5" />
                <span>{showAdvanced ? 'Hide Advanced Options' : 'Custom Rate Override & Options'}</span>
                <ChevronDown className={`w-3 h-3 transition-transform ${showAdvanced ? 'rotate-180' : ''}`} />
              </button>

              <span className="text-[11px] text-slate-400">
                Covers Expenses, CRM, Inventory, HRMS & Recruitment
              </span>
            </div>

            {/* Advanced Settings Drawer */}
            <AnimatePresence>
              {showAdvanced && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="mt-4 pt-4 border-t border-orange-100/80 space-y-4"
                >
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="bg-white p-3.5 rounded-xl border border-slate-200">
                      <div className="flex items-center justify-between mb-2">
                        <label className="text-xs font-semibold text-slate-700">Custom Exchange Rate</label>
                        <button
                          type="button"
                          onClick={() => setUseCustomRate(!useCustomRate)}
                          className={`text-xs font-semibold ${useCustomRate ? 'text-orange-600' : 'text-slate-400'}`}
                        >
                          {useCustomRate ? 'Custom Active' : 'Use Live Rate'}
                        </button>
                      </div>
                      <input
                        type="number"
                        step="0.0001"
                        disabled={!useCustomRate}
                        value={customRate}
                        onChange={(e) => setCustomRate(e.target.value)}
                        placeholder="e.g. 84.42"
                        className="w-full text-xs font-mono rounded-lg border border-slate-200 px-3 py-1.5 focus:outline-none focus:border-orange-500 disabled:bg-slate-50 disabled:text-slate-400"
                      />
                    </div>

                    <div className="bg-white p-3.5 rounded-xl border border-slate-200">
                      <label className="text-xs font-semibold text-slate-700 block mb-2">
                        Conversion Strategy
                      </label>
                      <div className="space-y-1.5">
                        <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                          <input
                            type="radio"
                            name="strat"
                            checked={strategy === 'active_records_only'}
                            onChange={() => setStrategy('active_records_only')}
                            className="text-orange-600"
                          />
                          <span>Active Records Only (GAAP / IFRS Compliant)</span>
                        </label>
                        <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                          <input
                            type="radio"
                            name="strat"
                            checked={strategy === 'full_historical'}
                            onChange={() => setStrategy('full_historical')}
                            className="text-orange-600"
                          />
                          <span>All Historical Documents</span>
                        </label>
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* ── Conversion Modules Breakdown Grid ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
        {[
          {
            icon: Receipt,
            title: 'Expenses',
            items: 'Claims, Budgets, Advances, Policies',
            color: 'text-amber-600 bg-amber-50 border-amber-200',
          },
          {
            icon: Briefcase,
            title: 'CRM & Sales',
            items: 'Deals, Quotes, Products, Invoices',
            color: 'text-sky-600 bg-sky-50 border-sky-200',
          },
          {
            icon: Package,
            title: 'Inventory',
            items: 'Item Prices, Purchase Orders, Bills',
            color: 'text-emerald-600 bg-emerald-50 border-emerald-200',
          },
          {
            icon: Users,
            title: 'HRMS & Payroll',
            items: 'Compensation, Salaries, Job Offers',
            color: 'text-purple-600 bg-purple-50 border-purple-200',
          },
          {
            icon: Layers,
            title: 'Recruitment',
            items: 'Openings, Requisitions, CTC',
            color: 'text-rose-600 bg-rose-50 border-rose-200',
          },
        ].map((mod) => (
          <div key={mod.title} className="p-4 rounded-xl border border-[#ECE0D6] bg-white shadow-2xs space-y-2">
            <div className={`w-8 h-8 rounded-lg border flex items-center justify-center ${mod.color}`}>
              <mod.icon className="w-4 h-4" />
            </div>
            <div>
              <h4 className="text-xs font-bold text-slate-800">{mod.title}</h4>
              <p className="text-[11px] text-slate-400 leading-tight mt-0.5">{mod.items}</p>
            </div>
            <div className="pt-1 flex items-center gap-1 text-[10px] font-semibold text-emerald-600">
              <CheckCircle2 className="w-3 h-3" />
              <span>Auto-converted</span>
            </div>
          </div>
        ))}
      </div>

      {/* ── Audit History & 1-Click Rollback ── */}
      <div className={cardCls}>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <RotateCcw className="w-4 h-4 text-slate-500" />
            <h3 className="text-sm font-bold text-slate-900">Conversion History & Rollback (48h)</h3>
          </div>
          <span className="text-xs text-slate-400">
            {history.length} past conversion{history.length === 1 ? '' : 's'} logged
          </span>
        </div>

        {history.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-400 bg-[#FBF8F4] rounded-xl border border-[#ECE0D6]">
            No previous currency conversions performed in this workspace.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-100 text-slate-400 uppercase tracking-wider text-[10px] font-semibold">
                  <th className="py-2.5 px-3">Batch ID</th>
                  <th className="py-2.5 px-3">Conversion</th>
                  <th className="py-2.5 px-3">Live Rate</th>
                  <th className="py-2.5 px-3">Records</th>
                  <th className="py-2.5 px-3">Date & Operator</th>
                  <th className="py-2.5 px-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {history.map((h: any) => {
                  const isRecent =
                    new Date().getTime() - new Date(h.createdAt).getTime() < 48 * 60 * 60 * 1000;
                  const isRolledBack = h.status === 'rolled_back';

                  return (
                    <tr key={h._id} className="hover:bg-slate-50/50">
                      <td className="py-3 px-3 font-mono font-semibold text-slate-800">
                        {h.batchId}
                      </td>
                      <td className="py-3 px-3 font-semibold text-slate-900">
                        <span className="font-mono text-slate-500">{h.sourceCurrency}</span>
                        <ArrowRight className="w-3 h-3 inline mx-1.5 text-orange-500" />
                        <span className="font-mono text-orange-600 font-bold">{h.targetCurrency}</span>
                      </td>
                      <td className="py-3 px-3 font-mono text-slate-700">
                        1 {h.sourceCurrency} = {h.exchangeRate.toFixed(4)} {h.targetCurrency}
                      </td>
                      <td className="py-3 px-3 text-slate-600 font-mono">
                        {h.recordsAffected?.total || 0} records
                      </td>
                      <td className="py-3 px-3 text-slate-500">
                        <div>{new Date(h.createdAt).toLocaleString()}</div>
                        <div className="text-[10px] text-slate-400">
                          by {h.initiatedById?.fullName || 'Super Admin'}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-right">
                        {isRolledBack ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-400 bg-slate-100 px-2 py-0.5 rounded">
                            Rolled Back
                          </span>
                        ) : isRecent ? (
                          <button
                            onClick={() => handleRollback(h.batchId)}
                            disabled={rollbackMutation.isPending}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg transition-colors cursor-pointer"
                          >
                            <RotateCcw className="w-3 h-3" />
                            <span>Rollback</span>
                          </button>
                        ) : (
                          <span className="text-[10px] text-slate-400">Expired (&gt;48h)</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ── Confirmation Modal ── */}
      <AnimatePresence>
        {showConfirmModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-5"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5 text-orange-600">
                  <div className="w-9 h-9 rounded-xl bg-orange-50 border border-orange-200 flex items-center justify-center">
                    <Sparkles className="w-5 h-5 text-orange-600" />
                  </div>
                  <h3 className="font-bold text-base text-slate-900">Confirm Currency Conversion</h3>
                </div>
                <button
                  onClick={() => setShowConfirmModal(false)}
                  className="p-1 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-700"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-3 text-xs text-slate-600">
                <p>
                  You are about to switch the workspace base currency from{' '}
                  <strong className="text-slate-900">{currentCurrency} ({currentSymbol})</strong> to{' '}
                  <strong className="text-orange-600">{targetCurrency} ({targetSymbol})</strong>.
                </p>

                <div className="bg-orange-50 border border-orange-200/70 rounded-xl p-3.5 space-y-2">
                  <div className="flex items-center justify-between font-mono font-bold text-slate-800 text-sm">
                    <span>Rate Applied:</span>
                    <span className="text-orange-700">
                      1 {currentCurrency} = {effectiveRate.toFixed(4)} {targetCurrency}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500">
                    Live market rate from {liveRateData?.provider || 'Interbank Feed'}.
                  </p>
                </div>

                <div className="space-y-1 text-slate-500 text-[11px]">
                  <p className="font-semibold text-slate-700">What will happen:</p>
                  <p>• All monetary records in Expenses, CRM, Inventory, HRMS, and Recruitment will be converted.</p>
                  <p>• The system currency symbol will immediately update across all dashboards and views.</p>
                  <p>• A recovery snapshot is stored automatically (1-click rollback available for 48 hours).</p>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  onClick={() => setShowConfirmModal(false)}
                  disabled={executeMutation.isPending}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleExecuteConversion}
                  disabled={executeMutation.isPending}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-orange-600 hover:bg-orange-700 shadow-sm transition-all"
                >
                  {executeMutation.isPending ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Converting...</span>
                    </>
                  ) : (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>Convert Workspace to {targetCurrency}</span>
                    </>
                  )}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
