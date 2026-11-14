import React from 'react';
import {
  Package,
  Truck,
  Clock,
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
import type { InventoryAnalyticsResponse } from '../../../lib/analyticsApi';

interface InventoryAnalyticsTabProps {
  data: InventoryAnalyticsResponse | null;
  isLoading: boolean;
}

export const InventoryAnalyticsTab: React.FC<InventoryAnalyticsTabProps> = ({
  data,
  isLoading,
}) => {
  if (isLoading || !data) {
    return (
      <div className="py-24 text-center">
        <div className="w-10 h-10 border-2 border-[#f0512f] border-t-transparent rounded-full animate-spin mx-auto mb-3" />
        <p className="text-sm text-slate-500">Loading Inventory Analytics...</p>
      </div>
    );
  }

  const kpis = data.data.kpis;
  const abcXyz = data.data.abcXyzDistribution || [];
  const suppliers = data.data.suppliersOtif || [];

  return (
    <div className="space-y-6">
      {/* KPI Cards Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200/90 p-5 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Total Valuation</span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <Package className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-900">
            ${(kpis.totalValuation || 0).toLocaleString()}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            {kpis.totalUnits || 0} units across {kpis.activeSkus || 0} SKUs
          </div>
        </div>

        <div className="bg-white border border-slate-200/90 p-5 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Days Sales of Inv. (DSI)</span>
            <div className="w-8 h-8 rounded-lg bg-sky-50 text-sky-600 flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-900">
            {kpis.daysSalesOfInventory || 0} days
          </div>
          <div className="text-xs text-slate-500 mt-1">
            Turnover ratio: {kpis.turnoverRatio || 0}x / year
          </div>
        </div>

        <div className="bg-white border border-slate-200/90 p-5 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Supplier OTIF</span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <Truck className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-900">
            {kpis.overallOtifRate || 0}%
          </div>
          <div className="text-xs text-slate-500 mt-1">
            On-Time In-Full PO delivery compliance
          </div>
        </div>

        <div className="bg-white border border-slate-200/90 p-5 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Stock Reorder Alerts</span>
            <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-900">
            {kpis.lowStockSkus || 0} SKUs
          </div>
          <div className="text-xs text-amber-600 mt-1 font-medium">
            At or below safety reorder thresholds
          </div>
        </div>
      </div>

      {/* Visual Analytics */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* ABC/XYZ 9-Cell Classification Bar Chart */}
        <div className="bg-white border border-slate-200/90 p-6 rounded-2xl shadow-xs">
          <h3 className="text-sm font-bold text-slate-900 mb-0.5">
            ABC / XYZ Classification Capital Distribution
          </h3>
          <p className="text-xs text-slate-500 mb-4">
            Value priority (A/B/C) by demand variability (X/Y/Z)
          </p>
          <div className="h-64">
            {abcXyz.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-slate-400">
                No inventory classifications available.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={abcXyz}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="class" stroke="#94a3b8" tick={{ fill: '#64748b', fontSize: 11 }} />
                  <YAxis stroke="#94a3b8" tick={{ fill: '#64748b', fontSize: 11 }} tickFormatter={(val) => `$${val >= 1000 ? `${val / 1000}k` : val}`} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#ffffff', borderColor: '#e2e8f0', borderRadius: '12px', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)', color: '#0f172a' }}
                    formatter={(val: any) => [`$${Number(val).toLocaleString()}`, 'Valuation']}
                  />
                  <Bar dataKey="valuation" name="Capital Tied" fill="#f0512f" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Supplier OTIF Leaderboard Table */}
        <div className="bg-white border border-slate-200/90 p-6 rounded-2xl shadow-xs">
          <h3 className="text-sm font-bold text-slate-900 mb-0.5">
            Supplier Delivery & OTIF Compliance
          </h3>
          <p className="text-xs text-slate-500 mb-4">
            Vendor reliability scorecards and delivery track record
          </p>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-slate-500">
                  <th className="py-2.5 px-3 font-semibold rounded-l-lg">Supplier</th>
                  <th className="py-2.5 px-3 font-semibold text-center">Orders</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Spend</th>
                  <th className="py-2.5 px-3 font-semibold text-right rounded-r-lg">OTIF %</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {suppliers.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-8 text-center text-slate-400">
                      No vendor orders found in this period.
                    </td>
                  </tr>
                ) : (
                  suppliers.map((s, idx) => (
                    <tr key={idx} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-2.5 px-3 text-slate-900 font-medium">
                        {s.supplierName}
                      </td>
                      <td className="py-2.5 px-3 text-slate-600 text-center">
                        {s.totalOrders}
                      </td>
                      <td className="py-2.5 px-3 text-slate-700 text-right font-medium">
                        ${(s.totalSpend || 0).toLocaleString()}
                      </td>
                      <td className="py-2.5 px-3 text-emerald-600 text-right font-bold">
                        {typeof s.otifRate === 'number' ? `${s.otifRate.toFixed(1)}%` : '—'}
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
  );
};