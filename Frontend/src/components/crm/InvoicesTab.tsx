import ThemedSelect from '../ui/ThemedSelect';
import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Receipt,
  CreditCard,
  DollarSign,
  Calendar,
  AlertCircle,
  CheckCircle2,
  Clock,
  Sparkles,
  Search,
  Plus,
  ArrowRight,
  TrendingUp,
  X,
  FileCheck,
} from 'lucide-react';
import { useInvoices, useRecordInvoicePayment } from '../../hooks/useCrm';
import { useModuleAccess } from '../../hooks/useModuleAccess';
import { Drawer } from './Drawer';
import { InfoTile } from './InfoTile';
import type { Invoice, PaymentEntry } from '../../types/crm';

export const InvoicesTab: React.FC = () => {
  const { can } = useModuleAccess('crm');
  const canEdit = can('edit');

  const [search, setSearch] = useState('');
  const [selectedInvoiceId, setSelectedInvoiceId] = useState<string | null>(null);
  const [paymentModalInvoice, setPaymentModalInvoice] = useState<Invoice | null>(null);

  // Payment Form State
  const [payAmount, setPayAmount] = useState<number>(0);
  const [payMethod, setPayMethod] = useState<'bank_transfer' | 'credit_card' | 'stripe' | 'check' | 'cash'>('bank_transfer');
  const [payRef, setPayRef] = useState('');
  const [payNotes, setPayNotes] = useState('');

  const { data: invoicesData, isLoading, isError } = useInvoices();
  const invoices: Invoice[] = invoicesData?.invoices || [];
  const recordPaymentMutation = useRecordInvoicePayment();

  const selectedInvoice = invoices.find((inv: Invoice) => inv._id === selectedInvoiceId) || null;

  const filteredInvoices = invoices.filter((inv: Invoice) => {
    if (!search) return true;
    const s = search.toLowerCase();
    return (
      inv.invoiceNumber.toLowerCase().includes(s) ||
      inv.companyId?.name?.toLowerCase().includes(s) ||
      inv.dealId?.dealName?.toLowerCase().includes(s)
    );
  });

  const openPaymentModal = (invoice: Invoice) => {
    setPaymentModalInvoice(invoice);
    setPayAmount(invoice.remainingAmount || 0);
    setPayMethod('bank_transfer');
    setPayRef(`TXN-${Date.now().toString().slice(-6)}`);
    setPayNotes('');
  };

  const handleRecordPayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!paymentModalInvoice || payAmount <= 0) return;

    recordPaymentMutation.mutate(
      {
        invoiceId: paymentModalInvoice._id,
        payment: {
          amount: Number(payAmount),
          paymentMethod: payMethod,
          referenceNumber: payRef,
          notes: payNotes,
        },
      },
      {
        onSuccess: () => {
          setPaymentModalInvoice(null);
        },
      }
    );
  };

  return (
    <div className="space-y-6">
      {/* Revenue Automation Notice */}
      <div className="p-4 rounded-2xl bg-gradient-to-r from-emerald-50 to-teal-50 border border-emerald-200/80 shadow-2xs">
        <div className="flex items-start gap-3">
          <div className="w-8 h-8 rounded-xl bg-emerald-500/15 text-emerald-700 flex items-center justify-center shrink-0 mt-0.5">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-emerald-900">
              Automated Revenue & Quota Attainment Recognition
            </h3>
            <p className="text-xs text-emerald-800/85 mt-1 leading-relaxed">
              When an invoice is fully paid (balance $0), the linked <strong>Deal automatically advances to "Won"</strong> in the pipeline, and the responsible sales rep's <strong>Sales Target Quota and Tiered Commission</strong> are recalculated automatically.
            </p>
          </div>
        </div>
      </div>

      {/* Filter / Search Bar */}
      <div className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-white border border-[#ECE0D6] shadow-2xs">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#6B6B6B]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search invoice #, account or deal..."
            className="w-full pl-9 pr-3 py-1.5 text-xs rounded-xl border border-[#ECE0D6] bg-white text-[#1A1A1A] placeholder-[#6B6B6B]/60 focus:outline-none focus:border-[#f97316]"
          />
        </div>
        <span className="text-xs text-[#6B6B6B]">
          {filteredInvoices.length} invoice{filteredInvoices.length === 1 ? '' : 's'}
        </span>
      </div>

      {/* Invoices Table */}
      <div className="rounded-2xl border border-[#ECE0D6] bg-white overflow-hidden shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#ECE0D6] bg-[#FBF8F4] text-[11px] uppercase tracking-wider text-[#6B6B6B]">
                <th className="px-5 py-3 font-semibold">Invoice #</th>
                <th className="px-5 py-3 font-semibold">Account / Deal</th>
                <th className="px-5 py-3 font-semibold">Due Date</th>
                <th className="px-5 py-3 font-semibold text-right">Grand Total</th>
                <th className="px-5 py-3 font-semibold text-right">Paid</th>
                <th className="px-5 py-3 font-semibold text-right">Balance</th>
                <th className="px-5 py-3 font-semibold text-center">Status</th>
                <th className="px-5 py-3 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F3EDE4]">
              {isLoading ? (
                [...Array(4)].map((_, i) => (
                  <tr key={i}>
                    <td colSpan={8} className="px-5 py-4">
                      <div className="h-6 rounded bg-[#fff7ed] animate-pulse" />
                    </td>
                  </tr>
                ))
              ) : isError ? (
                <tr>
                  <td colSpan={8} className="px-5 py-8 text-center text-xs text-rose-600">
                    Failed to load invoices.
                  </td>
                </tr>
              ) : filteredInvoices.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-5 py-14 text-center">
                    <Receipt className="w-10 h-10 text-[#E8DCCE] mx-auto mb-2" />
                    <p className="text-sm font-medium text-[#1A1A1A]">No Invoices found</p>
                    <p className="text-xs text-[#6B6B6B] mt-1">
                      Invoices are issued from confirmed Sales Orders.
                    </p>
                  </td>
                </tr>
              ) : (
                filteredInvoices.map((inv) => {
                  const isOverdue = inv.status === 'overdue' || (inv.remainingAmount > 0 && new Date(inv.dueDate) < new Date());
                  return (
                    <tr
                      key={inv._id}
                      onClick={() => setSelectedInvoiceId(inv._id)}
                      className="hover:bg-[#FBF8F4] cursor-pointer transition-colors"
                    >
                      <td className="px-5 py-3.5 font-mono text-xs font-semibold text-[#f97316]">
                        {inv.invoiceNumber}
                      </td>
                      <td className="px-5 py-3.5">
                        <p className="font-medium text-[#1A1A1A]">{inv.companyId?.name || '—'}</p>
                        <p className="text-xs text-[#6B6B6B]">{inv.dealId?.dealName || '—'}</p>
                      </td>
                      <td className="px-5 py-3.5 text-xs font-mono text-[#6B6B6B]">
                        {new Date(inv.dueDate).toLocaleDateString()}
                      </td>
                      <td className="px-5 py-3.5 text-right font-mono font-bold text-[#1A1A1A]">
                        ${inv.grandTotal.toLocaleString()}
                      </td>
                      <td className="px-5 py-3.5 text-right font-mono text-emerald-600 font-semibold">
                        ${inv.paidAmount.toLocaleString()}
                      </td>
                      <td className="px-5 py-3.5 text-right font-mono text-rose-600 font-semibold">
                        ${inv.remainingAmount.toLocaleString()}
                      </td>
                      <td className="px-5 py-3.5 text-center">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold capitalize ${
                            inv.status === 'paid'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : isOverdue
                              ? 'bg-rose-50 text-rose-700 border border-rose-200'
                              : inv.status === 'partially_paid'
                              ? 'bg-blue-50 text-blue-700 border border-blue-200'
                              : 'bg-amber-50 text-amber-700 border border-amber-200'
                          }`}
                        >
                          {isOverdue ? 'Overdue' : inv.status.replace('_', ' ')}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-right" onClick={(e) => e.stopPropagation()}>
                        {inv.remainingAmount > 0 && canEdit && (
                          <button
                            type="button"
                            onClick={() => openPaymentModal(inv)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white shadow-2xs transition-colors"
                          >
                            <CreditCard className="w-3.5 h-3.5" />
                            <span>Record Payment</span>
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Invoice Detail Drawer */}
      <Drawer
        open={!!selectedInvoice}
        onClose={() => setSelectedInvoiceId(null)}
        title={selectedInvoice?.invoiceNumber || 'Invoice Details'}
        subtitle={selectedInvoice?.companyId?.name}
        width="lg"
      >
        {selectedInvoice && (
          <div className="space-y-6">
            <div className="flex items-center justify-between p-3.5 rounded-2xl bg-[#FBF8F4] border border-[#ECE0D6]">
              <div>
                <p className="text-[11px] font-semibold text-[#6B6B6B] uppercase tracking-wider">Status</p>
                <p className="text-sm font-bold text-[#1A1A1A] capitalize mt-0.5">{selectedInvoice.status.replace('_', ' ')}</p>
              </div>
              <div className="text-right">
                <p className="text-[11px] font-semibold text-[#6B6B6B] uppercase tracking-wider">Remaining Balance</p>
                <p className="text-xl font-bold font-mono text-rose-600">
                  ${selectedInvoice.remainingAmount.toLocaleString()}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <InfoTile icon={<DollarSign className="w-3.5 h-3.5" />} label="Total Amount" value={`$${selectedInvoice.grandTotal.toLocaleString()}`} />
              <InfoTile icon={<CreditCard className="w-3.5 h-3.5" />} label="Paid To Date" value={`$${selectedInvoice.paidAmount.toLocaleString()}`} />
              <InfoTile icon={<Calendar className="w-3.5 h-3.5" />} label="Due Date" value={new Date(selectedInvoice.dueDate).toLocaleDateString()} />
            </div>

            {/* Payment History */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold text-[#1A1A1A] uppercase tracking-wider">
                  Payment History ({selectedInvoice.payments.length})
                </h4>
                {selectedInvoice.remainingAmount > 0 && (
                  <button
                    type="button"
                    onClick={() => openPaymentModal(selectedInvoice)}
                    className="text-xs font-semibold text-[#f97316] hover:underline"
                  >
                    + Record Payment
                  </button>
                )}
              </div>

              {selectedInvoice.payments.length === 0 ? (
                <div className="p-4 rounded-xl border border-dashed border-[#ECE0D6] bg-[#FBF8F4] text-center text-xs text-[#6B6B6B]">
                  No payments recorded yet.
                </div>
              ) : (
                <div className="border border-[#ECE0D6] rounded-xl overflow-hidden text-xs">
                  <table className="w-full text-left">
                    <thead className="bg-[#FBF8F4] border-b border-[#ECE0D6] text-[10px] uppercase text-[#6B6B6B]">
                      <tr>
                        <th className="p-2.5">Date</th>
                        <th className="p-2.5">Method</th>
                        <th className="p-2.5">Ref #</th>
                        <th className="p-2.5 text-right">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F3EDE4]">
                      {selectedInvoice.payments.map((p, idx) => (
                        <tr key={idx}>
                          <td className="p-2.5 font-mono text-[#6B6B6B]">
                            {new Date(p.paymentDate).toLocaleDateString()}
                          </td>
                          <td className="p-2.5 capitalize">{p.paymentMethod.replace('_', ' ')}</td>
                          <td className="p-2.5 font-mono text-[#6B6B6B]">{p.referenceNumber || '—'}</td>
                          <td className="p-2.5 text-right font-mono font-bold text-emerald-600">
                            +${p.amount.toLocaleString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}
      </Drawer>

      {/* Record Payment Modal */}
      <AnimatePresence>
        {paymentModalInvoice && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/40 backdrop-blur-xs"
              onClick={() => setPaymentModalInvoice(null)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              className="relative w-full max-w-md bg-white rounded-2xl shadow-2xl border border-[#ECE0D6] p-6 z-10"
            >
              <div className="flex items-center justify-between pb-3 border-b border-[#ECE0D6]">
                <div>
                  <h3 className="text-base font-bold text-[#1A1A1A]">Record Client Payment</h3>
                  <p className="text-xs text-[#6B6B6B]">
                    Invoice: <span className="font-mono text-[#f97316] font-semibold">{paymentModalInvoice.invoiceNumber}</span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setPaymentModalInvoice(null)}
                  className="p-1 rounded-lg text-slate-400 hover:text-slate-700"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleRecordPayment} className="mt-4 space-y-3.5">
                <div className="p-3 rounded-xl bg-[#FBF8F4] border border-[#ECE0D6] flex justify-between text-xs">
                  <span className="text-[#6B6B6B]">Outstanding Balance:</span>
                  <span className="font-mono font-bold text-rose-600">
                    ${paymentModalInvoice.remainingAmount.toLocaleString()}
                  </span>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#1A1A1A] mb-1">Payment Amount ($)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    max={paymentModalInvoice.remainingAmount}
                    required
                    value={payAmount}
                    onChange={(e) => setPayAmount(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm font-mono font-bold rounded-xl border border-[#ECE0D6] focus:outline-none focus:border-emerald-500"
                  />
                  {payAmount === paymentModalInvoice.remainingAmount && (
                    <p className="text-[11px] text-emerald-600 font-medium mt-1">
                      ✓ Full settlement: Will automatically mark linked deal as WON!
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#1A1A1A] mb-1">Payment Method</label>
                    <ThemedSelect
                      value={payMethod}
                      onChange={(e) => setPayMethod(e.target.value as any)}
                      className="w-full px-3 py-2 text-xs rounded-xl border border-[#ECE0D6]"
                    >
                      <option value="bank_transfer">Bank Wire / Transfer</option>
                      <option value="credit_card">Credit Card</option>
                      <option value="stripe">Stripe</option>
                      <option value="check">Check</option>
                      <option value="cash">Cash</option>
                    </ThemedSelect>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#1A1A1A] mb-1">Reference #</label>
                    <input
                      type="text"
                      value={payRef}
                      onChange={(e) => setPayRef(e.target.value)}
                      placeholder="e.g. WIRE-84920"
                      className="w-full px-3 py-2 text-xs rounded-xl border border-[#ECE0D6]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#1A1A1A] mb-1">Internal Notes</label>
                  <input
                    type="text"
                    value={payNotes}
                    onChange={(e) => setPayNotes(e.target.value)}
                    placeholder="Optional notes or receipt notes"
                    className="w-full px-3 py-2 text-xs rounded-xl border border-[#ECE0D6]"
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-3">
                  <button
                    type="button"
                    onClick={() => setPaymentModalInvoice(null)}
                    className="px-3 py-1.5 rounded-xl text-xs font-medium border border-[#ECE0D6]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={recordPaymentMutation.isPending}
                    className="px-4 py-1.5 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white shadow-2xs"
                  >
                    {recordPaymentMutation.isPending ? 'Processing...' : 'Confirm Payment'}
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
