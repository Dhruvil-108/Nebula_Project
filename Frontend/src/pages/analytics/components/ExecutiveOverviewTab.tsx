import React from 'react';
import {
  TrendingUp,
  DollarSign,
  Users,
  Briefcase,
  Sparkles,
  ShieldCheck,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import type { ExecutiveOverviewResponse } from '../../../lib/analyticsApi';

interface ExecutiveOverviewTabProps {
  data: ExecutiveOverviewResponse | null;
  isLoading: boolean;
}

const PIE_COLORS = ['#f0512f', '#10b981', '#3b82f6', '#f59e0b', '#8b5cf6', '#06b6d4'];

export const ExecutiveOverviewTab: React.FC<ExecutiveOverviewTabProps> = ({
  data,
  isLoading,
}) => {
  if (isLoading || !data) {
    return (
      <div className="py-24 text-center">
        <div className="w-10 h-10 border-2 border-[#f0512f] border-t-transparent rounded-full animate-spin mx-auto mb-3" />
        <p className="text-sm text-slate-500">Loading Executive Overview...</p>
      </div>
    );
  }

  const kpis = data.data.kpis;
  const breakdowns = data.data.breakdowns;

  const healthScore = typeof kpis.enterpriseHealthScore === 'number' ? kpis.enterpriseHealthScore : 0;
  const isHealthy = healthScore >= 70;

  return (
    <div className="space-y-6">
      {/* Top Banner: Enterprise Composite Health Score */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-6 flex flex-wrap items-center justify-between gap-6 shadow-xs">
        <div className="flex items-center gap-5">
          <div className="relative w-20 h-20 flex items-center justify-center shrink-0">
            <svg className="w-20 h-20 -rotate-90">
              <circle
                cx="40"
                cy="40"
                r="34"
                className="stroke-slate-100 fill-none"
                strokeWidth="6"
              />
              <circle
                cx="40"
                cy="40"
                r="34"
                className={`fill-none transition-all duration-1000 ${
                  isHealthy ? 'stroke-emerald-500' : 'stroke-amber-500'
                }`}
                strokeWidth="6"
                strokeDasharray={213}
                strokeDashoffset={213 - (213 * healthScore) / 100}
                strokeLinecap="round"
              />
            </svg>
            <span className="absolute text-xl font-extrabold text-slate-900">
              {healthScore}
            </span>
          </div>

          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 mb-1.5">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Enterprise Health Index</span>
            </div>
            <h2 className="text-xl font-bold text-slate-900 tracking-tight">
              Composite Operational Health Score
            </h2>
            <p className="text-xs text-slate-500 max-w-xl mt-0.5">
              Calculated dynamically from live collections, expense burn control, OTIF delivery adherence, and employee retention.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-6 text-right">
          <div>
            <div className="text-xs text-slate-400 uppercase tracking-wider font-semibold">Monthly Run Rate</div>
            <div className="text-2xl font-black text-slate-900 mt-0.5">
              ${(kpis.monthlyRunRate || 0).toLocaleString()}
            </div>
            <div className="text-xs text-emerald-600 flex items-center justify-end gap-1 mt-0.5 font-medium">
              <TrendingUp className="w-3 h-3" />
              <span>Invoiced Revenue</span>
            </div>
          </div>

          <div className="h-10 w-px bg-slate-200" />

          <div>
            <div className="text-xs text-slate-400 uppercase tracking-wider font-semibold">Operating Spend</div>
            <div className="text-2xl font-black text-slate-900 mt-0.5">
              ${(kpis.totalOperatingSpend || 0).toLocaleString()}
            </div>
            <div className="text-xs text-amber-600 flex items-center justify-end gap-1 mt-0.5 font-medium">
              <span>Expenses + Payroll</span>
            </div>
          </div>
        </div>
      </div>

      {/* Row of 4 Primary KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200/90 p-5 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Net Operating Margin</span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
          <div className={`text-2xl font-bold ${(kpis.netOperatingMargin || 0) >= 0 ? 'text-slate-900' : 'text-rose-600'}`}>
            ${(kpis.netOperatingMargin || 0).toLocaleString()}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            Collections minus total operating burn
          </div>
        </div>

        <div className="bg-white border border-slate-200/90 p-5 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Active Headcount</span>
            <div className="w-8 h-8 rounded-lg bg-sky-50 text-sky-600 flex items-center justify-center">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-900">
            {kpis.activeHeadcount || 0}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            {kpis.totalHeadcount || 0} total registered employees
          </div>
        </div>

        <div className="bg-white border border-slate-200/90 p-5 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Open CRM Pipeline</span>
            <div className="w-8 h-8 rounded-lg bg-orange-50 text-[#f0512f] flex items-center justify-center">
              <Briefcase className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-900">
            ${(kpis.openPipelineValue || 0).toLocaleString()}
          </div>
          <div className="text-xs text-emerald-600 mt-1 flex items-center gap-1 font-medium">
            <TrendingUp className="w-3 h-3" />
            <span>${(kpis.wonRevenue || 0).toLocaleString()} closed won</span>
          </div>
        </div>

        <div className="bg-white border border-slate-200/90 p-5 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">AI Operations ROI</span>
            <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
              <Sparkles className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-900">
            {kpis.aiRuns || 0} runs
          </div>
          <div className="text-xs text-slate-500 mt-1">
            ${(kpis.aiCostUsd || 0).toFixed(4)} spend · {kpis.aiFallbackRate || 0}% fallback
          </div>
        </div>
      </div>

      {/* Visual Analytics Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Deal Stage Breakdown Chart */}
        <div className="bg-white border border-slate-200/90 p-6 rounded-2xl shadow-xs">
          <h3 className="text-sm font-bold text-slate-900 mb-0.5">
            CRM Deal Pipeline Value by Stage
          </h3>
          <p className="text-xs text-slate-500 mb-4">
            Aggregated live deal values across all sales pipeline stages
          </p>
          <div className="h-64">
            {(!breakdowns.dealsByStage || breakdowns.dealsByStage.length === 0) ? (
              <div className="h-full flex items-center justify-center text-xs text-slate-400">
                No deal stage records available in selected period.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={breakdowns.dealsByStage}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="stage" stroke="#94a3b8" tick={{ fill: '#64748b', fontSize: 11 }} />
                  <YAxis stroke="#94a3b8" tick={{ fill: '#64748b', fontSize: 11 }} tickFormatter={(val) => `$${val >= 1000 ? `${val / 1000}k` : val}`} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#ffffff', borderColor: '#e2e8f0', borderRadius: '12px', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)', color: '#0f172a' }}
                    formatter={(val: any) => [`$${Number(val).toLocaleString()}`, 'Deal Value']}
                  />
                  <Bar dataKey="value" fill="#f0512f" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Headcount by Status Donut Chart */}
        <div className="bg-white border border-slate-200/90 p-6 rounded-2xl shadow-xs">
          <h3 className="text-sm font-bold text-slate-900 mb-0.5">
            Workforce Status Distribution
          </h3>
          <p className="text-xs text-slate-500 mb-4">
            Active staff, notice periods, and exited personnel in organization
          </p>
          <div className="h-64">
            {(!breakdowns.headcountByStatus || breakdowns.headcountByStatus.length === 0) ? (
              <div className="h-full flex items-center justify-center text-xs text-slate-400">
                No workforce records found.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={breakdowns.headcountByStatus}
                    dataKey="count"
                    nameKey="status"
                    cx="50%"
                    cy="50%"
                    outerRadius={85}
                    innerRadius={50}
                    paddingAngle={4}
                  >
                    {breakdowns.headcountByStatus.map((_, idx) => (
                      <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{ backgroundColor: '#ffffff', borderColor: '#e2e8f0', borderRadius: '12px', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)', color: '#0f172a' }}
                  />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};