import React from 'react';
import { motion } from 'framer-motion';
import {
  Building2,
  Globe,
  Phone,
  MapPin,
  DollarSign,
  TrendingUp,
  Receipt,
  FileText,
  Package,
  Calendar,
  CheckCircle2,
  Clock,
  AlertCircle,
  FileCheck,
  Tag,
  CreditCard,
  Briefcase,
  Users,
} from 'lucide-react';
import { useCompany360 } from '../../hooks/useCrm';
import { Drawer } from './Drawer';
import { InfoTile } from './InfoTile';
import { StagePill } from './StagePill';
import type { SalesOrder, BillableExpenseItem } from '../../types/crm';

interface Account360DrawerProps {
  companyId: string | null;
  onClose: () => void;
}

export const Account360Drawer: React.FC<Account360DrawerProps> = ({ companyId, onClose }) => {
  const { data: data360, isLoading, isError } = useCompany360(companyId);

  if (!companyId) return null;

  const company = data360?.company;
  const kpis = data360?.kpis;
  const contacts = data360?.contacts || [];
  const deals = data360?.deals || [];
  const quotes = data360?.quotes || [];
  const orders: SalesOrder[] = data360?.orders || [];
  const invoices = data360?.invoices || [];
  const contracts = data360?.contracts || [];
  const billableExpensesItems: BillableExpenseItem[] = data360?.billableExpenses?.items || [];
  const totalBillableAmount = data360?.billableExpenses?.totalAmount ?? 0;

  return (
    <Drawer
      open={!!companyId}
      onClose={onClose}
      title={company?.name ? `${company.name} — Account 360°` : 'Account 360°'}
      subtitle={company?.industry || 'Complete Commercial & Financial Overview'}
      width="lg"
    >
      {isLoading ? (
        <div className="space-y-4 animate-pulse">
          <div className="h-24 rounded-2xl bg-[#fff7ed]" />
          <div className="grid grid-cols-3 gap-3">
            <div className="h-16 rounded-xl bg-[#fff7ed]" />
            <div className="h-16 rounded-xl bg-[#fff7ed]" />
            <div className="h-16 rounded-xl bg-[#fff7ed]" />
          </div>
          <div className="h-48 rounded-xl bg-[#fff7ed]" />
        </div>
      ) : isError || !company ? (
        <div className="p-8 text-center text-xs text-rose-600">
          Failed to load Account 360 data.
        </div>
      ) : (
        <div className="space-y-6">
          {/* Header & Quick Contacts */}
          <div className="p-4 rounded-2xl bg-gradient-to-br from-[#FFFBF7] to-white border border-[#ECE0D6] shadow-2xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-lg font-bold text-[#1A1A1A]">{company.name}</h3>
                <div className="flex flex-wrap items-center gap-3 mt-1.5 text-xs text-[#6B6B6B]">
                  {company.industry && (
                    <span className="flex items-center gap-1">
                      <Briefcase className="w-3.5 h-3.5 text-[#f97316]" />
                      {company.industry}
                    </span>
                  )}
                  {company.website && (
                    <a
                      href={company.website.startsWith('http') ? company.website : `https://${company.website}`}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center gap-1 text-[#f97316] hover:underline"
                    >
                      <Globe className="w-3.5 h-3.5" />
                      {company.website}
                    </a>
                  )}
                  {company.phone && (
                    <span className="flex items-center gap-1">
                      <Phone className="w-3.5 h-3.5" />
                      {company.phone}
                    </span>
                  )}
                  {company.address && (
                    <span className="flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5" />
                      {company.address}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Financial 360 Strip */}
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            <div className="p-3.5 rounded-2xl bg-white border border-[#ECE0D6] shadow-2xs">
              <span className="text-[11px] font-semibold text-[#6B6B6B] uppercase tracking-wider block">
                Total Pipeline
              </span>
              <p className="text-xl font-bold text-[#1A1A1A] mt-1 font-mono">
                ${(kpis?.totalPipelineValue ?? 0).toLocaleString()}
              </p>
              <span className="text-[10px] text-emerald-600 font-medium">
                Won: ${(kpis?.totalWonRevenue ?? 0).toLocaleString()}
              </span>
            </div>

            <div className="p-3.5 rounded-2xl bg-white border border-[#ECE0D6] shadow-2xs">
              <span className="text-[11px] font-semibold text-[#6B6B6B] uppercase tracking-wider block">
                Invoiced / Collected
              </span>
              <p className="text-xl font-bold text-[#f97316] mt-1 font-mono">
                ${(kpis?.totalPaid ?? 0).toLocaleString()}
              </p>
              <span className="text-[10px] text-[#6B6B6B]">
                of ${(kpis?.totalInvoiced ?? 0).toLocaleString()} invoiced
              </span>
            </div>

            <div className="p-3.5 rounded-2xl bg-[#FFFBF7] border border-[#f97316]/20 shadow-2xs">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-[#f97316] uppercase tracking-wider block">
                  Billable Expenses
                </span>
                <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-[#f97316]/10 text-[#f97316]">
                  Expenses Module
                </span>
              </div>
              <p className="text-xl font-bold text-[#1A1A1A] mt-1 font-mono">
                ${totalBillableAmount.toLocaleString()}
              </p>
              <span className="text-[10px] text-[#6B6B6B]">
                {billableExpensesItems.length} claim item{billableExpensesItems.length === 1 ? '' : 's'} tagged
              </span>
            </div>
          </div>

          {/* Tagged Billable Expenses Section (Expenses Integration) */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h4 className="flex items-center gap-2 text-xs font-bold text-[#1A1A1A] uppercase tracking-wider">
                <Tag className="w-3.5 h-3.5 text-[#f97316]" />
                Tagged Billable Expenses ({billableExpensesItems.length})
              </h4>
              <span className="text-[11px] text-[#6B6B6B]">Cross-module from Expenses</span>
            </div>

            {billableExpensesItems.length === 0 ? (
              <div className="p-4 rounded-xl border border-dashed border-[#ECE0D6] bg-[#FBF8F4] text-center text-xs text-[#6B6B6B]">
                No billable expenses tagged to this account or its deals yet.
              </div>
            ) : (
              <div className="rounded-xl border border-[#ECE0D6] bg-white overflow-hidden text-xs">
                <table className="w-full text-left">
                  <thead className="bg-[#FBF8F4] border-b border-[#ECE0D6] text-[10px] uppercase text-[#6B6B6B]">
                    <tr>
                      <th className="p-2.5">Claim #</th>
                      <th className="p-2.5">Description</th>
                      <th className="p-2.5">Merchant</th>
                      <th className="p-2.5">Date</th>
                      <th className="p-2.5 text-right">Amount</th>
                      <th className="p-2.5 text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F3EDE4]">
                    {billableExpensesItems.map((exp: BillableExpenseItem, idx: number) => (
                      <tr key={idx} className="hover:bg-[#FBF8F4]">
                        <td className="p-2.5 font-mono font-semibold text-[#f97316]">{exp.claimNumber}</td>
                        <td className="p-2.5 text-[#1A1A1A] font-medium">{exp.description}</td>
                        <td className="p-2.5 text-[#6B6B6B]">{exp.merchant || '—'}</td>
                        <td className="p-2.5 text-[#6B6B6B] font-mono">
                          {new Date(exp.expenseDate).toLocaleDateString()}
                        </td>
                        <td className="p-2.5 text-right font-mono font-bold text-[#1A1A1A]">
                          ${exp.amount.toLocaleString()}
                        </td>
                        <td className="p-2.5 text-center">
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            {exp.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Active Invoices & Payments */}
          <div className="space-y-2.5">
            <h4 className="flex items-center gap-2 text-xs font-bold text-[#1A1A1A] uppercase tracking-wider">
              <Receipt className="w-3.5 h-3.5 text-[#f97316]" />
              Invoices & Payment Records ({invoices.length})
            </h4>

            {invoices.length === 0 ? (
              <div className="p-4 rounded-xl border border-dashed border-[#ECE0D6] bg-[#FBF8F4] text-center text-xs text-[#6B6B6B]">
                No invoices issued for this account yet.
              </div>
            ) : (
              <div className="rounded-xl border border-[#ECE0D6] bg-white overflow-hidden text-xs">
                <table className="w-full text-left">
                  <thead className="bg-[#FBF8F4] border-b border-[#ECE0D6] text-[10px] uppercase text-[#6B6B6B]">
                    <tr>
                      <th className="p-2.5">Invoice #</th>
                      <th className="p-2.5">Due Date</th>
                      <th className="p-2.5 text-right">Total</th>
                      <th className="p-2.5 text-right">Paid</th>
                      <th className="p-2.5 text-right">Balance</th>
                      <th className="p-2.5 text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F3EDE4]">
                    {invoices.map((inv) => (
                      <tr key={inv._id} className="hover:bg-[#FBF8F4]">
                        <td className="p-2.5 font-mono font-semibold text-[#f97316]">{inv.invoiceNumber}</td>
                        <td className="p-2.5 text-[#6B6B6B] font-mono">
                          {new Date(inv.dueDate).toLocaleDateString()}
                        </td>
                        <td className="p-2.5 text-right font-mono font-bold text-[#1A1A1A]">
                          ${inv.grandTotal.toLocaleString()}
                        </td>
                        <td className="p-2.5 text-right font-mono text-emerald-600 font-semibold">
                          ${inv.paidAmount.toLocaleString()}
                        </td>
                        <td className="p-2.5 text-right font-mono text-rose-600 font-semibold">
                          ${inv.remainingAmount.toLocaleString()}
                        </td>
                        <td className="p-2.5 text-center">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                              inv.status === 'paid'
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : inv.status === 'overdue'
                                ? 'bg-rose-50 text-rose-700 border border-rose-200'
                                : 'bg-amber-50 text-amber-700 border border-amber-200'
                            }`}
                          >
                            {inv.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Sales Orders & Stock Reservation */}
          <div className="space-y-2.5">
            <h4 className="flex items-center gap-2 text-xs font-bold text-[#1A1A1A] uppercase tracking-wider">
              <Package className="w-3.5 h-3.5 text-[#f97316]" />
              Sales Orders & Inventory Reservations ({orders.length})
            </h4>

            {orders.length === 0 ? (
              <div className="p-4 rounded-xl border border-dashed border-[#ECE0D6] bg-[#FBF8F4] text-center text-xs text-[#6B6B6B]">
                No sales orders confirmed for this account yet.
              </div>
            ) : (
              <div className="space-y-2">
                {orders.map((so: SalesOrder) => (
                  <div
                    key={so._id}
                    className="p-3 rounded-xl border border-[#ECE0D6] bg-white flex items-center justify-between gap-3 text-xs"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-[#f97316]">{so.orderNumber}</span>
                        <span className="text-[#6B6B6B]">
                          {so.lineItems.length} item{so.lineItems.length === 1 ? '' : 's'}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#6B6B6B] mt-0.5 font-mono">
                        Date: {new Date(so.orderDate).toLocaleDateString()}
                      </p>
                    </div>

                    <div className="flex items-center gap-3">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                          so.stockReserved
                            ? 'bg-blue-50 text-blue-700 border border-blue-200'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        <Package className="w-3 h-3" />
                        {so.stockReserved ? 'Inventory Reserved' : 'Stock Not Reserved'}
                      </span>
                      <span className="font-mono font-bold text-[#1A1A1A]">
                        ${so.grandTotal.toLocaleString()}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Contracts & Renewals */}
          <div className="space-y-2.5">
            <h4 className="flex items-center gap-2 text-xs font-bold text-[#1A1A1A] uppercase tracking-wider">
              <FileCheck className="w-3.5 h-3.5 text-[#f97316]" />
              Contracts & Renewals ({contracts.length})
            </h4>

            {contracts.length === 0 ? (
              <div className="p-4 rounded-xl border border-dashed border-[#ECE0D6] bg-[#FBF8F4] text-center text-xs text-[#6B6B6B]">
                No active contracts registered for this account.
              </div>
            ) : (
              <div className="space-y-2">
                {contracts.map((c) => (
                  <div
                    key={c._id}
                    className="p-3 rounded-xl border border-[#ECE0D6] bg-white flex items-center justify-between gap-3 text-xs"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-[#1A1A1A]">{c.contractNumber}</span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700">
                          {c.status}
                        </span>
                        {c.autoRenew && (
                          <span className="text-[10px] text-blue-600 font-medium">Auto-renew</span>
                        )}
                      </div>
                      <p className="text-[11px] text-[#6B6B6B] mt-1 font-mono">
                        Renewal Date: {new Date(c.renewalDate).toLocaleDateString()} (Notice: {c.noticePeriodDays} days)
                      </p>
                    </div>

                    <div className="text-right">
                      <span className="text-sm font-bold font-mono text-[#f97316]">
                        ${c.value.toLocaleString()}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Active Deals */}
          <div className="space-y-2.5">
            <h4 className="flex items-center gap-2 text-xs font-bold text-[#1A1A1A] uppercase tracking-wider">
              <TrendingUp className="w-3.5 h-3.5 text-[#f97316]" />
              Opportunities / Deals ({deals.length})
            </h4>

            {deals.length === 0 ? (
              <div className="p-4 rounded-xl border border-dashed border-[#ECE0D6] bg-[#FBF8F4] text-center text-xs text-[#6B6B6B]">
                No opportunities logged.
              </div>
            ) : (
              <div className="space-y-2">
                {deals.map((d) => (
                  <div
                    key={d._id}
                    className="p-3 rounded-xl border border-[#ECE0D6] bg-white flex items-center justify-between gap-2 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-[#1A1A1A]">{d.dealName}</p>
                      <p className="text-[10px] text-[#6B6B6B] font-mono">
                        Probability: {d.probability}% · Stage: {d.stage}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <StagePill stage={d.stage} />
                      <span className="font-mono font-bold text-[#1A1A1A]">${d.amount.toLocaleString()}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </Drawer>
  );
};
