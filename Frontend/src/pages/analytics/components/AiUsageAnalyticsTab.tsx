import React, { useState, useMemo } from 'react';
import {
  Sparkles,
  Cpu,
  Clock,
  DollarSign,
  Users,
  Search,
  CheckCircle2,
  AlertTriangle,
  Layers,
  ArrowUpRight,
  TrendingUp,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import type { AiUsageAnalyticsResponse } from '../../../lib/analyticsApi';

interface AiUsageAnalyticsTabProps {
  data: AiUsageAnalyticsResponse | null;
  isLoading: boolean;
}

export const AiUsageAnalyticsTab: React.FC<AiUsageAnalyticsTabProps> = ({
  data,
  isLoading,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedModule, setSelectedModule] = useState<string>('all');
  const [page, setPage] = useState(1);
  const pageSize = 12;

  if (isLoading || !data) {
    return (
      <div className="py-24 text-center">
        <div className="w-10 h-10 border-2 border-[#f0512f] border-t-transparent rounded-full animate-spin mx-auto mb-3" />
        <p className="text-sm text-slate-500">Loading AI Usage & Telemetry...</p>
      </div>
    );
  }

  const kpis = data.data.kpis;
  const byModule = data.data.byModule || [];
  const byTask = data.data.byTask || [];
  const userConsumption = data.data.userConsumption || [];
  const auditRuns = data.data.auditRuns || [];

  // Filter audit runs
  const filteredRuns = useMemo(() => {
    return auditRuns.filter((run) => {
      const matchModule = selectedModule === 'all' || run.module === selectedModule;
      const term = searchTerm.toLowerCase().trim();
      if (!term) return matchModule;

      const matchSearch =
        run.featureName.toLowerCase().includes(term) ||
        run.task.toLowerCase().includes(term) ||
        run.user.name.toLowerCase().includes(term) ||
        run.user.email.toLowerCase().includes(term) ||
        run.module.toLowerCase().includes(term) ||
        (run.resultSummary && run.resultSummary.toLowerCase().includes(term));

      return matchModule && matchSearch;
    });
  }, [auditRuns, selectedModule, searchTerm]);

  const totalPages = Math.ceil(filteredRuns.length / pageSize) || 1;
  const paginatedRuns = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filteredRuns.slice(start, start + pageSize);
  }, [filteredRuns, page, pageSize]);

  // Distinct modules present
  const moduleKeys = useMemo(() => {
    const set = new Set(byModule.map((m) => m.module));
    return Array.from(set);
  }, [byModule]);

  const getModuleBadgeColor = (mod: string) => {
    switch (mod.toLowerCase()) {
      case 'crm':
        return 'bg-orange-50 text-[#f0512f] border-orange-200/80';
      case 'inventory':
        return 'bg-cyan-50 text-cyan-700 border-cyan-200/80';
      case 'expenses':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200/80';
      case 'recruitment':
        return 'bg-purple-50 text-purple-700 border-purple-200/80';
      case 'hrms':
        return 'bg-blue-50 text-blue-700 border-blue-200/80';
      case 'analytics':
        return 'bg-amber-50 text-amber-700 border-amber-200/80';
      default:
        return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  const getRoleBadge = (role: string) => {
    const cleanRole = (role || 'employee').replace(/_/g, ' ');
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold tracking-wide capitalize bg-slate-100 text-slate-600 border border-slate-200">
        {cleanRole}
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* 1. Top Telemetry KPI Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total AI Calls */}
        <div className="bg-white border border-slate-200/90 p-5 rounded-2xl shadow-xs hover:border-slate-300 transition-colors">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Total AI Inference Calls</span>
            <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
              <Sparkles className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-900">
            {kpis.totalRuns.toLocaleString()} <span className="text-xs text-slate-400 font-normal">runs</span>
          </div>
          <div className="flex items-center justify-between text-xs text-slate-500 mt-1">
            <span>Model: {kpis.model || 'openai/gpt-oss-120b'}</span>
            <span className="text-emerald-600 font-medium">100% Live</span>
          </div>
        </div>

        {/* Total Tokens Consumed */}
        <div className="bg-white border border-slate-200/90 p-5 rounded-2xl shadow-xs hover:border-slate-300 transition-colors">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Total Tokens Consumed</span>
            <div className="w-8 h-8 rounded-lg bg-sky-50 text-sky-600 flex items-center justify-center">
              <Cpu className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-900">
            {kpis.totalTokens.toLocaleString()}
          </div>
          <div className="text-xs text-slate-500 mt-1 flex items-center gap-1.5">
            <span className="font-medium text-slate-700">{(kpis.promptTokens || 0).toLocaleString()}</span> in
            <span className="text-slate-300">·</span>
            <span className="font-medium text-slate-700">{(kpis.completionTokens || 0).toLocaleString()}</span> out
          </div>
        </div>

        {/* Dual Currency Costing (USD & INR) */}
        <div className="bg-white border border-slate-200/90 p-5 rounded-2xl shadow-xs hover:border-slate-300 transition-colors">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Estimated Cost ($ & ₹)</span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-900">
              ${(kpis.costUsd || 0).toFixed(4)}
            </span>
            <span className="text-slate-300 font-light">/</span>
            <span className="text-xl font-bold text-emerald-600">
              ₹{(kpis.costInr || 0).toFixed(2)}
            </span>
          </div>
          <div className="text-xs text-slate-500 mt-1 flex items-center justify-between">
            <span>Groq: $0.59 / $0.79 per 1M</span>
            <span className="text-slate-400">1$ ≈ ₹86.50</span>
          </div>
        </div>

        {/* Latency & Quality */}
        <div className="bg-white border border-slate-200/90 p-5 rounded-2xl shadow-xs hover:border-slate-300 transition-colors">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Latency & Reliability</span>
            <div className="w-8 h-8 rounded-lg bg-orange-50 text-[#f0512f] flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-900">
            {kpis.avgLatencyMs || 0}ms <span className="text-xs text-slate-500 font-normal">/ {kpis.p95LatencyMs || 0}ms p95</span>
          </div>
          <div className="text-xs text-slate-500 mt-1 flex items-center justify-between">
            <span>Fallback: <strong className="text-slate-700">{kpis.fallbackRatePct || 0}%</strong></span>
            <span>Success: <strong className="text-emerald-600">{(100 - (kpis.fallbackRatePct || 0)).toFixed(1)}%</strong></span>
          </div>
        </div>
      </div>

      {/* 2. Bifurcated Usage: By Module & By User Account */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Token Consumption by Module (Chart) */}
        <div className="lg:col-span-7 bg-white border border-slate-200/90 p-6 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between mb-1">
            <div>
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Layers className="w-4 h-4 text-[#f0512f]" />
                Token Consumption by Module
              </h3>
              <p className="text-xs text-slate-500">
                Aggregated token consumption & dual-currency costing across business modules
              </p>
            </div>
          </div>

          <div className="h-64 mt-4">
            {byModule.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-slate-400">
                No module telemetry logs recorded yet.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={byModule}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                  <XAxis
                    dataKey="moduleLabel"
                    stroke="#94a3b8"
                    tick={{ fill: '#64748b', fontSize: 11 }}
                  />
                  <YAxis
                    stroke="#94a3b8"
                    tick={{ fill: '#64748b', fontSize: 11 }}
                    tickFormatter={(val) => `${val >= 1000 ? `${(val / 1000).toFixed(0)}k` : val}`}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#ffffff',
                      borderColor: '#e2e8f0',
                      borderRadius: '12px',
                      boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
                      color: '#0f172a',
                    }}
                    formatter={(val: any, _name: any, item: any) => {
                      const payload = item?.payload || {};
                      return [
                        <div key="tip" className="space-y-1 text-xs">
                          <p className="font-semibold text-slate-900">{Number(val).toLocaleString()} Total Tokens</p>
                          <p className="text-slate-500">
                            In: {(payload.promptTokens || 0).toLocaleString()} · Out: {(payload.completionTokens || 0).toLocaleString()}
                          </p>
                          <p className="text-emerald-600 font-medium">
                            Cost: ${payload.costUsd?.toFixed(4)} (₹{payload.costInr?.toFixed(2)})
                          </p>
                          <p className="text-slate-400">Invocations: {payload.runs} calls</p>
                        </div>,
                        'Telemetry',
                      ];
                    }}
                  />
                  <Bar dataKey="tokens" fill="#f0512f" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>

          {/* Module Cards Summary Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mt-4 pt-4 border-t border-slate-100">
            {byModule.map((m) => (
              <div key={m.module} className="p-2.5 rounded-xl bg-slate-50/80 border border-slate-100">
                <span className="text-[11px] font-semibold text-slate-600 truncate block">
                  {m.moduleLabel || m.module}
                </span>
                <p className="text-sm font-bold text-slate-900 mt-0.5">
                  {m.tokens.toLocaleString()} <span className="text-[10px] text-slate-400 font-normal">tkn</span>
                </p>
                <div className="text-[10px] text-emerald-600 font-medium mt-0.5">
                  ₹{m.costInr?.toFixed(2)} <span className="text-slate-400">(${m.costUsd?.toFixed(3)})</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* User / Account Bifurcation (Who Used AI) */}
        <div className="lg:col-span-5 bg-white border border-slate-200/90 p-6 rounded-2xl shadow-xs flex flex-col">
          <div className="mb-3">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Users className="w-4 h-4 text-sky-600" />
              Token Usage by User / Account
            </h3>
            <p className="text-xs text-slate-500">
              Account-level consumption audit attributing tokens to team members
            </p>
          </div>

          <div className="flex-1 overflow-y-auto max-h-[340px] space-y-2.5 pr-1">
            {userConsumption.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-slate-400 py-12">
                No user invocation telemetry recorded.
              </div>
            ) : (
              userConsumption.map((user) => {
                const initials = (user.userName || 'U')
                  .split(' ')
                  .map((n) => n[0])
                  .join('')
                  .slice(0, 2)
                  .toUpperCase();

                return (
                  <div
                    key={user._id}
                    className="p-3 rounded-xl border border-slate-100 hover:border-slate-200 bg-slate-50/60 transition-colors"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        {user.userAvatar ? (
                          <img
                            src={user.userAvatar}
                            alt={user.userName}
                            className="w-8 h-8 rounded-full object-cover border border-slate-200"
                          />
                        ) : (
                          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-orange-400 to-[#f0512f] text-white flex items-center justify-center font-bold text-xs shadow-xs">
                            {initials}
                          </div>
                        )}
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-slate-900">{user.userName}</span>
                            {getRoleBadge(user.userRole || 'employee')}
                          </div>
                          <span className="text-[11px] text-slate-400 truncate block max-w-[180px]">
                            {user.userEmail}
                          </span>
                        </div>
                      </div>

                      <div className="text-right">
                        <div className="text-xs font-bold text-slate-900">
                          {user.tokens.toLocaleString()} <span className="text-[10px] text-slate-400 font-normal">tokens</span>
                        </div>
                        <div className="text-[11px] text-emerald-600 font-semibold">
                          ₹{user.costInr?.toFixed(2)}{' '}
                          <span className="text-[10px] text-slate-400 font-normal">(${user.costUsd?.toFixed(3)})</span>
                        </div>
                      </div>
                    </div>

                    {/* Modules used by this user */}
                    {user.modules && user.modules.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5 mt-2.5 pt-2 border-t border-slate-200/50">
                        <span className="text-[10px] text-slate-400 uppercase font-semibold">Modules:</span>
                        {user.modules.map((m) => (
                          <span
                            key={m.module}
                            className={`px-1.5 py-0.5 rounded text-[10px] font-medium border ${getModuleBadgeColor(m.module)}`}
                          >
                            {m.moduleLabel || m.module}: {m.runs} runs ({m.tokens.toLocaleString()} tkn)
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* 3. Feature Invocations by AI Task Table */}
      <div className="bg-white border border-slate-200/90 p-6 rounded-2xl shadow-xs">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-emerald-600" />
              Feature Invocations by AI Task
            </h3>
            <p className="text-xs text-slate-500">
              Aggregated call frequency, token expenditure, and dual-currency costing per AI capability
            </p>
          </div>
          <span className="text-xs font-semibold text-slate-500 bg-slate-100 px-2.5 py-1 rounded-lg">
            {byTask.length} active features
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/70 text-slate-500">
                <th className="py-2.5 px-3 font-semibold rounded-l-lg">AI Feature / Task</th>
                <th className="py-2.5 px-3 font-semibold">Module</th>
                <th className="py-2.5 px-3 font-semibold text-center">Invocations</th>
                <th className="py-2.5 px-3 font-semibold text-right">Input Tokens</th>
                <th className="py-2.5 px-3 font-semibold text-right">Output Tokens</th>
                <th className="py-2.5 px-3 font-semibold text-right">Total Tokens</th>
                <th className="py-2.5 px-3 font-semibold text-right">Cost (USD $)</th>
                <th className="py-2.5 px-3 font-semibold text-right">Cost (INR ₹)</th>
                <th className="py-2.5 px-3 font-semibold text-right rounded-r-lg">Avg Latency</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {byTask.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-8 text-center text-slate-400">
                    No task logs available.
                  </td>
                </tr>
              ) : (
                byTask.map((t, idx) => (
                  <tr key={idx} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-2.5 px-3 text-slate-900 font-semibold">
                      {t.taskName || t.task}
                      <span className="block text-[10px] text-slate-400 font-mono font-normal">
                        {t.task}
                      </span>
                    </td>
                    <td className="py-2.5 px-3">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-semibold border ${getModuleBadgeColor(t.module)}`}>
                        {t.moduleLabel || t.module}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-slate-800 text-center font-bold">
                      {t.runs}
                    </td>
                    <td className="py-2.5 px-3 text-slate-600 text-right">
                      {(t.promptTokens || 0).toLocaleString()}
                    </td>
                    <td className="py-2.5 px-3 text-slate-600 text-right">
                      {(t.completionTokens || 0).toLocaleString()}
                    </td>
                    <td className="py-2.5 px-3 text-slate-900 text-right font-bold">
                      {(t.tokens || 0).toLocaleString()}
                    </td>
                    <td className="py-2.5 px-3 text-slate-700 text-right font-medium">
                      ${(t.costUsd || 0).toFixed(4)}
                    </td>
                    <td className="py-2.5 px-3 text-emerald-600 text-right font-semibold">
                      ₹{(t.costInr || 0).toFixed(2)}
                    </td>
                    <td className="py-2.5 px-3 text-slate-900 text-right font-medium">
                      {t.avgLatency ? Math.round(t.avgLatency) : 0}ms
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* 4. COMPREHENSIVE AI INVOCATIONS & TOKEN AUDIT TABLE (User requested table) */}
      <div className="bg-white border border-slate-200/90 p-6 rounded-2xl shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-5">
          <div>
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#f0512f]" />
              AI Operational Telemetry & Token Audit Log
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Granular immutable execution log with module scoping, user attribution, token telemetry, and dual currency costing
            </p>
          </div>

          {/* Search & Filter Toolbar */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search feature, user, task..."
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setPage(1);
                }}
                className="pl-8 pr-3 py-1.5 text-xs rounded-xl border border-slate-200 bg-slate-50/70 focus:outline-none focus:border-[#f0512f] focus:bg-white text-slate-800 placeholder-slate-400 w-56"
              />
            </div>

            {/* Module Filter Pills */}
            <div className="flex items-center gap-1 bg-slate-100/80 p-1 rounded-xl">
              <button
                onClick={() => {
                  setSelectedModule('all');
                  setPage(1);
                }}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all ${
                  selectedModule === 'all'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                All ({auditRuns.length})
              </button>
              {moduleKeys.map((mod) => (
                <button
                  key={mod}
                  onClick={() => {
                    setSelectedModule(mod);
                    setPage(1);
                  }}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold uppercase tracking-wider transition-all ${
                    selectedModule === mod
                      ? 'bg-white text-[#f0512f] shadow-xs'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  {mod}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Audit Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/80 text-slate-500">
                <th className="py-3 px-3.5 font-semibold rounded-l-lg">Module</th>
                <th className="py-3 px-3.5 font-semibold">AI Feature / Task</th>
                <th className="py-3 px-3.5 font-semibold">By Whom (Account)</th>
                <th className="py-3 px-3.5 font-semibold text-right">Input Tokens</th>
                <th className="py-3 px-3.5 font-semibold text-right">Output Tokens</th>
                <th className="py-3 px-3.5 font-semibold text-right">Total Tokens</th>
                <th className="py-3 px-3.5 font-semibold text-right">Cost (USD $)</th>
                <th className="py-3 px-3.5 font-semibold text-right">Cost (INR ₹)</th>
                <th className="py-3 px-3.5 font-semibold text-right">Latency / Status</th>
                <th className="py-3 px-3.5 font-semibold text-right rounded-r-lg">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {paginatedRuns.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-12 text-center text-slate-400">
                    No matching AI runs found.
                  </td>
                </tr>
              ) : (
                paginatedRuns.map((run) => {
                  const initials = (run.user.name || 'U')
                    .split(' ')
                    .map((n) => n[0])
                    .join('')
                    .slice(0, 2)
                    .toUpperCase();

                  const formattedTime = new Date(run.createdAt).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  });
                  const formattedDate = new Date(run.createdAt).toLocaleDateString([], {
                    month: 'short',
                    day: 'numeric',
                  });

                  return (
                    <tr key={run.id} className="hover:bg-slate-50/70 transition-colors">
                      {/* Module */}
                      <td className="py-3 px-3.5">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold border uppercase tracking-wider ${getModuleBadgeColor(run.module)}`}>
                          {run.moduleLabel || run.module}
                        </span>
                      </td>

                      {/* AI Feature / Task */}
                      <td className="py-3 px-3.5">
                        <div className="font-bold text-slate-900">{run.featureName}</div>
                        <div className="text-[10px] text-slate-400 font-mono truncate max-w-[200px]" title={run.resultSummary || run.task}>
                          {run.resultSummary || run.task}
                        </div>
                      </td>

                      {/* By Whom / Account */}
                      <td className="py-3 px-3.5">
                        <div className="flex items-center gap-2">
                          {run.user.avatar ? (
                            <img
                              src={run.user.avatar}
                              alt={run.user.name}
                              className="w-6 h-6 rounded-full object-cover border border-slate-200"
                            />
                          ) : (
                            <div className="w-6 h-6 rounded-full bg-slate-200 text-slate-700 flex items-center justify-center font-bold text-[10px]">
                              {initials}
                            </div>
                          )}
                          <div>
                            <div className="font-semibold text-slate-900 leading-tight">
                              {run.user.name}
                            </div>
                            <div className="text-[10px] text-slate-400 flex items-center gap-1.5">
                              <span>{run.user.email}</span>
                              <span className="text-slate-300">·</span>
                              <span className="capitalize font-medium text-slate-600">{run.user.role.replace(/_/g, ' ')}</span>
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Input Tokens */}
                      <td className="py-3 px-3.5 text-right text-slate-600 font-mono font-medium">
                        {run.inputTokens.toLocaleString()}
                      </td>

                      {/* Output Tokens */}
                      <td className="py-3 px-3.5 text-right text-slate-600 font-mono font-medium">
                        {run.outputTokens.toLocaleString()}
                      </td>

                      {/* Total Tokens */}
                      <td className="py-3 px-3.5 text-right text-slate-900 font-mono font-bold">
                        {run.totalTokens.toLocaleString()}
                      </td>

                      {/* Cost USD */}
                      <td className="py-3 px-3.5 text-right text-slate-700 font-medium font-mono">
                        ${run.costUsd.toFixed(5)}
                      </td>

                      {/* Cost INR */}
                      <td className="py-3 px-3.5 text-right text-emerald-600 font-bold font-mono">
                        ₹{run.costInr.toFixed(3)}
                      </td>

                      {/* Latency & Status */}
                      <td className="py-3 px-3.5 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <span className="font-mono text-slate-700 font-medium">
                            {run.latencyMs}ms
                          </span>
                          {run.status === 'success' ? (
                            <span title="Executed via Groq LPU">
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                            </span>
                          ) : (
                            <span title="Fallback deterministic rules">
                              <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Timestamp */}
                      <td className="py-3 px-3.5 text-right text-slate-500 font-medium">
                        <div>{formattedTime}</div>
                        <div className="text-[10px] text-slate-400">{formattedDate}</div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination controls */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between pt-4 mt-3 border-t border-slate-100 text-xs text-slate-500">
            <span>
              Showing {((page - 1) * pageSize) + 1} to {Math.min(page * pageSize, filteredRuns.length)} of {filteredRuns.length} runs
            </span>
            <div className="flex items-center gap-1.5">
              <button
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="px-2.5 py-1 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed font-medium"
              >
                Previous
              </button>
              <span className="px-2 py-1 font-semibold text-slate-900">
                {page} / {totalPages}
              </span>
              <button
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="px-2.5 py-1 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed font-medium"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
