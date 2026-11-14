import React from 'react';
import {
  TrendingUp,
  Target,
  DollarSign,
  Award,
  LifeBuoy,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import type { CrmAnalyticsResponse } from '../../../lib/analyticsApi';

interface CrmAnalyticsTabProps {
  data: CrmAnalyticsResponse | null;
  isLoading: boolean;
}

export const CrmAnalyticsTab: React.FC<CrmAnalyticsTabProps> = ({
  data,
  isLoading,
}) => {
  if (isLoading || !data) {
    return (
      <div className="py-24 text-center">
        <div className="w-10 h-10 border-2 border-[#f0512f] border-t-transparent rounded-full animate-spin mx-auto mb-3" />
        <p className="text-sm text-slate-500">Loading CRM & Sales Analytics...</p>
      </div>
    );
  }

  const kpis = data.data.kpis;
  const stages = data.data.stages || [];
  const leaderboard = data.data.leaderboard || [];

  return (
    <div className="space-y-6">
      {/* KPI Cards Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200/90 p-5 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Weighted Forecast</span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <Target className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-900">
            ${(kpis.weightedPipelineValue || 0).toLocaleString()}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            ${(kpis.openPipelineValue || 0).toLocaleString()} unweighted pipeline
          </div>
        </div>

        <div className="bg-white border border-slate-200/90 p-5 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Win Rate</span>
            <div className="w-8 h-8 rounded-lg bg-sky-50 text-sky-600 flex items-center justify-center">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-900">
            {kpis.winRatePct || 0}%
          </div>
          <div className="text-xs text-slate-500 mt-1">
            {kpis.wonDealsCount || 0} won / {kpis.lostDealsCount || 0} lost
          </div>
        </div>

        <div className="bg-white border border-slate-200/90 p-5 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Closed Won Revenue</span>
            <div className="w-8 h-8 rounded-lg bg-orange-50 text-[#f0512f] flex items-center justify-center">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-900">
            ${(kpis.closedWonValue || 0).toLocaleString()}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            Total realized revenue in period
          </div>
        </div>

        <div className="bg-white border border-slate-200/90 p-5 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Support SLA Breach</span>
            <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
              <LifeBuoy className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-900">
            {kpis.slaBreachRatePct || 0}%
          </div>
          <div className="text-xs text-slate-500 mt-1">
            {kpis.openTickets || 0} open tickets ({kpis.totalTickets || 0} total)
          </div>
        </div>
      </div>

      {/* Visual Analytics */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Deal Pipeline Value vs Weighted Value Chart */}
        <div className="bg-white border border-slate-200/90 p-6 rounded-2xl shadow-xs">
          <h3 className="text-sm font-bold text-slate-900 mb-0.5">
            Pipeline Value vs. Weighted Probability by Stage
          </h3>
          <p className="text-xs text-slate-500 mb-4">
            Comparison between nominal deal total and risk-weighted forecast
          </p>
          <div className="h-64">
            {stages.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-slate-400">
                No active stages in the CRM pipeline.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stages}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="stage" stroke="#94a3b8" tick={{ fill: '#64748b', fontSize: 11 }} />
                  <YAxis stroke="#94a3b8" tick={{ fill: '#64748b', fontSize: 11 }} tickFormatter={(val) => `$${val >= 1000 ? `${val / 1000}k` : val}`} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#ffffff', borderColor: '#e2e8f0', borderRadius: '12px', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)', color: '#0f172a' }}
                    formatter={(val: any) => [`$${Number(val).toLocaleString()}`]}
                  />
                  <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
                  <Bar dataKey="value" name="Nominal Value" fill="#94a3b8" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="weightedValue" name="Weighted Forecast" fill="#f0512f" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Sales Rep Leaderboard Table */}
        <div className="bg-white border border-slate-200/90 p-6 rounded-2xl shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900 mb-0.5">
                  Top Sales Rep Leaderboard
                </h3>
                <p className="text-xs text-slate-500">
                  Closed-won performance and revenue attribution
                </p>
              </div>
              <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
                <Award className="w-4 h-4" />
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/70 text-slate-500">
                    <th className="py-2.5 px-3 font-semibold rounded-l-lg">Rep Name</th>
                    <th className="py-2.5 px-3 font-semibold text-center">Deals Won</th>
                    <th className="py-2.5 px-3 font-semibold text-right rounded-r-lg">Closed Revenue</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {leaderboard.length === 0 ? (
                    <tr>
                      <td colSpan={3} className="py-8 text-center text-slate-400">
                        No closed-won deals recorded in this period.
                      </td>
                    </tr>
                  ) : (
                    leaderboard.map((rep, idx) => (
                      <tr key={idx} className="hover:bg-slate-50/60 transition-colors">
                        <td className="py-2.5 px-3 text-slate-900 font-medium flex items-center gap-2">
                          <span className="w-5 h-5 rounded-full bg-slate-100 flex items-center justify-center text-[10px] text-slate-600 font-bold">
                            {idx + 1}
                          </span>
                          <span>{rep.repName}</span>
                        </td>
                        <td className="py-2.5 px-3 text-slate-700 text-center font-semibold">
                          {rep.dealsWon}
                        </td>
                        <td className="py-2.5 px-3 text-emerald-600 text-right font-bold">
                          ${(rep.closedValue || 0).toLocaleString()}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};