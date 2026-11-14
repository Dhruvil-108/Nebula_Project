import React from 'react';
import {
  Users,
  UserCheck,
  Clock,
  CheckCircle2,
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
import type { HrmsAnalyticsResponse } from '../../../lib/analyticsApi';

interface HrmsAnalyticsTabProps {
  data: HrmsAnalyticsResponse | null;
  isLoading: boolean;
}

const ATTENDANCE_COLORS = ['#10b981', '#f59e0b', '#ef4444', '#3b82f6', '#06b6d4', '#f0512f'];

export const HrmsAnalyticsTab: React.FC<HrmsAnalyticsTabProps> = ({
  data,
  isLoading,
}) => {
  if (isLoading || !data) {
    return (
      <div className="py-24 text-center">
        <div className="w-10 h-10 border-2 border-[#f0512f] border-t-transparent rounded-full animate-spin mx-auto mb-3" />
        <p className="text-sm text-slate-500">Loading HRMS & Workforce Analytics...</p>
      </div>
    );
  }

  const kpis = data.data.kpis;
  const deptDist = data.data.departmentDistribution || [];
  const attBreakdown = data.data.attendanceBreakdown || [];

  return (
    <div className="space-y-6">
      {/* KPI Cards Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200/90 p-5 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Active Workforce</span>
            <div className="w-8 h-8 rounded-lg bg-sky-50 text-sky-600 flex items-center justify-center">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-900">
            {kpis.activeStaff || 0}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            {kpis.totalStaff || 0} total headcount records
          </div>
        </div>

        <div className="bg-white border border-slate-200/90 p-5 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Retention Stability</span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <UserCheck className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-900">
            {kpis.retentionRatePct || 0}%
          </div>
          <div className="text-xs text-slate-500 mt-1">
            {kpis.onNoticeStaff || 0} currently on notice
          </div>
        </div>

        <div className="bg-white border border-slate-200/90 p-5 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Attendance Rate</span>
            <div className="w-8 h-8 rounded-lg bg-orange-50 text-[#f0512f] flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-900">
            {kpis.attendanceRatePct || 0}%
          </div>
          <div className="text-xs text-slate-500 mt-1">
            Punctuality index: {kpis.punctualityRatePct || 0}%
          </div>
        </div>

        <div className="bg-white border border-slate-200/90 p-5 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Overtime Shifts</span>
            <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-900">
            {kpis.overtimeCount || 0}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            Logged overtime records in selected period
          </div>
        </div>
      </div>

      {/* Visual Analytics */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Department Headcount Bar Chart */}
        <div className="bg-white border border-slate-200/90 p-6 rounded-2xl shadow-xs">
          <h3 className="text-sm font-bold text-slate-900 mb-0.5">
            Headcount by Department
          </h3>
          <p className="text-xs text-slate-500 mb-4">
            Active organizational structure distribution
          </p>
          <div className="h-64">
            {deptDist.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-slate-400">
                No department records available.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={deptDist}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="departmentName" stroke="#94a3b8" tick={{ fill: '#64748b', fontSize: 11 }} />
                  <YAxis stroke="#94a3b8" tick={{ fill: '#64748b', fontSize: 11 }} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#ffffff', borderColor: '#e2e8f0', borderRadius: '12px', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)', color: '#0f172a' }}
                    formatter={(val: any) => [`${val} staff`, 'Headcount']}
                  />
                  <Bar dataKey="count" fill="#f0512f" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Attendance Breakdown Donut */}
        <div className="bg-white border border-slate-200/90 p-6 rounded-2xl shadow-xs">
          <h3 className="text-sm font-bold text-slate-900 mb-0.5">
            Attendance Record Distribution
          </h3>
          <p className="text-xs text-slate-500 mb-4">
            Present, half-day, absent, and leave record allocations
          </p>
          <div className="h-64">
            {attBreakdown.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-slate-400">
                No attendance logs found in this period.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={attBreakdown}
                    dataKey="count"
                    nameKey="status"
                    cx="50%"
                    cy="50%"
                    outerRadius={85}
                    innerRadius={50}
                    paddingAngle={3}
                  >
                    {attBreakdown.map((_, idx) => (
                      <Cell key={idx} fill={ATTENDANCE_COLORS[idx % ATTENDANCE_COLORS.length]} />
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