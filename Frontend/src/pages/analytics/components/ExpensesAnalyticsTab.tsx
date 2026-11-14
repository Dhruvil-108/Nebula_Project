import React from 'react';
import {
  DollarSign,
  CheckCircle2,
  Clock,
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
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import type { ExpensesAnalyticsResponse } from '../../../lib/analyticsApi';

interface ExpensesAnalyticsTabProps {
  data: ExpensesAnalyticsResponse | null;
  isLoading: boolean;
}

const CATEGORY_COLORS = ['#f0512f', '#10b981', '#3b82f6', '#f59e0b', '#06b6d4', '#ec4899', '#8b5cf6'];

export const ExpensesAnalyticsTab: React.FC<ExpensesAnalyticsTabProps> = ({
  data,
  isLoading,
}) => {
  if (isLoading || !data) {
    return (
      <div className="py-24 text-center">
        <div className="w-10 h-10 border-2 border-[#f0512f] border-t-transparent rounded-full animate-spin mx-auto mb-3" />
        <p className="text-sm text-slate-500">Loading Expenses Analytics...</p>
      </div>
    );
  }

  const kpis = data.data.kpis;
  const categories = data.data.categories || [];
  const departmentBudgets = data.data.departmentBudgets || [];

  return (
    <div className="space-y-6">
      {/* KPI Cards Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200/90 p-5 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Total Claimed</span>
            <div className="w-8 h-8 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-900">
            ${(kpis.totalClaimed || 0).toLocaleString()}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            Submitted across all operational categories
          </div>
        </div>

        <div className="bg-white border border-slate-200/90 p-5 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Reimbursed Spend</span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-900">
            ${(kpis.reimbursedAmount || 0).toLocaleString()}
          </div>
          <div className="text-xs text-emerald-600 mt-1 font-medium">
            ${(kpis.approvedAmount || 0).toLocaleString()} approved awaiting disbursement
          </div>
        </div>

        <div className="bg-white border border-slate-200/90 p-5 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Budget Utilization</span>
            <div className="w-8 h-8 rounded-lg bg-orange-50 text-[#f0512f] flex items-center justify-center">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-900">
            {kpis.budgetUtilizationPct || 0}%
          </div>
          <div className="text-xs text-slate-500 mt-1">
            ${(kpis.totalUtilizedBudgets || 0).toLocaleString()} of ${(kpis.totalAllocatedBudgets || 0).toLocaleString()} cap
          </div>
        </div>

        <div className="bg-white border border-slate-200/90 p-5 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Avg Approval Velocity</span>
            <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-900">
            {kpis.avgApprovalHours || 0} hrs
          </div>
          <div className="text-xs text-slate-500 mt-1">
            Submission to manager sign-off
          </div>
        </div>
      </div>

      {/* Visual Analytics Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Category Distribution Donut Chart */}
        <div className="bg-white border border-slate-200/90 p-6 rounded-2xl shadow-xs">
          <h3 className="text-sm font-bold text-slate-900 mb-0.5">
            Spend Distribution by Expense Category
          </h3>
          <p className="text-xs text-slate-500 mb-4">
            Direct operational spend allocation across expense categories
          </p>
          <div className="h-64">
            {categories.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-slate-400">
                No approved category expenses found.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categories}
                    dataKey="totalAmount"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius={85}
                    innerRadius={50}
                    paddingAngle={3}
                  >
                    {categories.map((_, idx) => (
                      <Cell key={idx} fill={CATEGORY_COLORS[idx % CATEGORY_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{ backgroundColor: '#ffffff', borderColor: '#e2e8f0', borderRadius: '12px', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)', color: '#0f172a' }}
                    formatter={(val: any) => [`$${Number(val).toLocaleString()}`, 'Spend']}
                  />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Department Budget Burn Bars */}
        <div className="bg-white border border-slate-200/90 p-6 rounded-2xl shadow-xs">
          <h3 className="text-sm font-bold text-slate-900 mb-0.5">
            Department Budget Allocation vs. Utilization
          </h3>
          <p className="text-xs text-slate-500 mb-4">
            Budget burn control across organizational departments
          </p>
          <div className="h-64">
            {departmentBudgets.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-slate-400">
                No department budgets configured.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={departmentBudgets}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="name" stroke="#94a3b8" tick={{ fill: '#64748b', fontSize: 11 }} />
                  <YAxis stroke="#94a3b8" tick={{ fill: '#64748b', fontSize: 11 }} tickFormatter={(val) => `$${val >= 1000 ? `${val / 1000}k` : val}`} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#ffffff', borderColor: '#e2e8f0', borderRadius: '12px', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)', color: '#0f172a' }}
                    formatter={(val: any) => [`$${Number(val).toLocaleString()}`]}
                  />
                  <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
                  <Bar dataKey="allocated" name="Allocated Budget" fill="#94a3b8" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="utilized" name="Utilized Amount" fill="#f0512f" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};