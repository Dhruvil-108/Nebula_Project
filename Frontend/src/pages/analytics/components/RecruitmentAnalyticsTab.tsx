import React from 'react';
import {
  Users,
  CheckCircle2,
  Clock,
  Star,
  ShieldCheck,
  AlertTriangle,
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
import type { RecruitmentAnalyticsResponse } from '../../../lib/analyticsApi';

interface RecruitmentAnalyticsTabProps {
  data: RecruitmentAnalyticsResponse | null;
  isLoading: boolean;
}

export const RecruitmentAnalyticsTab: React.FC<RecruitmentAnalyticsTabProps> = ({
  data,
  isLoading,
}) => {
  if (isLoading || !data) {
    return (
      <div className="py-24 text-center">
        <div className="w-10 h-10 border-2 border-[#f0512f] border-t-transparent rounded-full animate-spin mx-auto mb-3" />
        <p className="text-sm text-slate-500">Loading Recruitment Analytics...</p>
      </div>
    );
  }

  const kpis = data.data.kpis;
  const funnel = data.data.funnel || [];
  const sourcingRoi = data.data.sourcingRoi || [];
  const eeo = data.data.eeoCompliance;

  return (
    <div className="space-y-6">
      {/* KPI Cards Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200/90 p-5 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Total Candidates</span>
            <div className="w-8 h-8 rounded-lg bg-sky-50 text-sky-600 flex items-center justify-center">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-900">
            {kpis.totalCandidates || 0}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            Active in recruitment pipeline
          </div>
        </div>

        <div className="bg-white border border-slate-200/90 p-5 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Offer Acceptance</span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-900">
            {kpis.offerAcceptanceRate || 0}%
          </div>
          <div className="text-xs text-slate-500 mt-1">
            {kpis.acceptedOffers || 0} accepted / {kpis.totalOffers || 0} issued
          </div>
        </div>

        <div className="bg-white border border-slate-200/90 p-5 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Time-to-Hire</span>
            <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-900">
            {kpis.avgTimeToHireDays || 0} days
          </div>
          <div className="text-xs text-slate-500 mt-1">
            From requisition posting to offer signed
          </div>
        </div>

        <div className="bg-white border border-slate-200/90 p-5 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Avg Candidate Rating</span>
            <div className="w-8 h-8 rounded-lg bg-orange-50 text-[#f0512f] flex items-center justify-center">
              <Star className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-900">
            {kpis.avgCandidateRating || 0} / 5.0
          </div>
          <div className="text-xs text-slate-500 mt-1">
            Aggregated interviewer scorecard score
          </div>
        </div>
      </div>

      {/* Visual Analytics */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Pipeline Funnel Conversion Chart */}
        <div className="bg-white border border-slate-200/90 p-6 rounded-2xl shadow-xs">
          <h3 className="text-sm font-bold text-slate-900 mb-0.5">
            Recruitment Funnel Velocity & Conversion
          </h3>
          <p className="text-xs text-slate-500 mb-4">
            Candidate progression volume across hiring lifecycle stages
          </p>
          <div className="h-64">
            {funnel.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-slate-400">
                No candidate pipeline data found.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={funnel}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="stage" stroke="#94a3b8" tick={{ fill: '#64748b', fontSize: 11 }} />
                  <YAxis stroke="#94a3b8" tick={{ fill: '#64748b', fontSize: 11 }} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#ffffff', borderColor: '#e2e8f0', borderRadius: '12px', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)', color: '#0f172a' }}
                  />
                  <Bar dataKey="count" name="Candidates" fill="#f0512f" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Sourcing Channel ROI Table */}
        <div className="bg-white border border-slate-200/90 p-6 rounded-2xl shadow-xs">
          <h3 className="text-sm font-bold text-slate-900 mb-0.5">
            Sourcing Channel Performance & ROI
          </h3>
          <p className="text-xs text-slate-500 mb-4">
            Hires and conversion yield by origin
          </p>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-slate-500">
                  <th className="py-2.5 px-3 font-semibold rounded-l-lg">Source</th>
                  <th className="py-2.5 px-3 font-semibold text-center">Applicants</th>
                  <th className="py-2.5 px-3 font-semibold text-center">Hired</th>
                  <th className="py-2.5 px-3 font-semibold text-right rounded-r-lg">Yield %</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {sourcingRoi.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-8 text-center text-slate-400">
                      No sourcing records found in this period.
                    </td>
                  </tr>
                ) : (
                  sourcingRoi.map((src, idx) => (
                    <tr key={idx} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-2.5 px-3 text-slate-900 font-medium capitalize">
                        {src.source}
                      </td>
                      <td className="py-2.5 px-3 text-slate-600 text-center">
                        {src.candidates}
                      </td>
                      <td className="py-2.5 px-3 text-emerald-600 text-center font-bold">
                        {src.hired}
                      </td>
                      <td className="py-2.5 px-3 text-slate-900 text-right font-bold">
                        {src.hireRatePct}%
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* EEO Compliance Section (k >= 5 privacy safeguard) */}
      <div className="bg-white border border-slate-200/90 p-6 rounded-2xl shadow-xs">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                EEO & Diversity Compliance Aggregate
              </h3>
              <p className="text-xs text-slate-500">Anonymous aggregate reporting</p>
            </div>
          </div>
          <span className="text-xs px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200 font-medium">
            k ≥ 5 Privacy Protection Active
          </span>
        </div>

        {eeo.protectedNotice ? (
          <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl flex items-center gap-3 text-amber-800 text-xs">
            <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600" />
            <span>{eeo.protectedNotice}</span>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div className="bg-slate-50/60 p-4 rounded-xl border border-slate-200/80">
              <span className="font-semibold text-slate-700 block mb-2">Gender Breakdown</span>
              {(eeo.gender || []).length === 0 ? (
                <span className="text-slate-400">No responses</span>
              ) : (
                (eeo.gender || []).map((g, i) => (
                  <div key={i} className="flex justify-between py-1 text-slate-600 border-b border-slate-100 last:border-0">
                    <span className="capitalize">{g.category}:</span>
                    <span className="font-bold text-slate-900">{g.count}</span>
                  </div>
                ))
              )}
            </div>

            <div className="bg-slate-50/60 p-4 rounded-xl border border-slate-200/80">
              <span className="font-semibold text-slate-700 block mb-2">Ethnicity Breakdown</span>
              {(eeo.race || []).length === 0 ? (
                <span className="text-slate-400">No responses</span>
              ) : (
                (eeo.race || []).map((r, i) => (
                  <div key={i} className="flex justify-between py-1 text-slate-600 border-b border-slate-100 last:border-0">
                    <span className="capitalize">{r.category}:</span>
                    <span className="font-bold text-slate-900">{r.count}</span>
                  </div>
                ))
              )}
            </div>

            <div className="bg-slate-50/60 p-4 rounded-xl border border-slate-200/80">
              <span className="font-semibold text-slate-700 block mb-2">Veteran Status</span>
              {(eeo.veteran || []).length === 0 ? (
                <span className="text-slate-400">No responses</span>
              ) : (
                (eeo.veteran || []).map((v, i) => (
                  <div key={i} className="flex justify-between py-1 text-slate-600 border-b border-slate-100 last:border-0">
                    <span className="capitalize">{v.category}:</span>
                    <span className="font-bold text-slate-900">{v.count}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};