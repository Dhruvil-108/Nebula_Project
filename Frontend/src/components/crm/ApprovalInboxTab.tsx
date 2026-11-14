import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ShieldAlert,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Clock,
  User,
  Building2,
  DollarSign,
  Percent,
  Check,
  X,
  FileText,
  Calendar,
} from 'lucide-react';
import { useApprovalInbox, useApproveQuote, useRejectQuote } from '../../hooks/useCrm';
import { useModuleAccess } from '../../hooks/useModuleAccess';
import { StagePill } from './StagePill';

export const ApprovalInboxTab: React.FC = () => {
  const { can } = useModuleAccess('crm');
  const canApprove = can('approve');

  const { data: inboxQuotes, isLoading, isError } = useApprovalInbox();
  const approveMutation = useApproveQuote();
  const rejectMutation = useRejectQuote();

  const [rejectQuoteId, setRejectQuoteId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  const handleApprove = (quoteId: string) => {
    approveMutation.mutate(quoteId);
  };

  const handleRejectSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectQuoteId || !rejectReason.trim()) return;
    rejectMutation.mutate(
      { id: rejectQuoteId, reason: rejectReason.trim() },
      {
        onSuccess: () => {
          setRejectQuoteId(null);
          setRejectReason('');
        },
      }
    );
  };

  return (
    <div className="space-y-6">
      {/* Policy Governance Banner */}
      <div className="p-4 rounded-2xl bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200/80 shadow-2xs">
        <div className="flex items-start gap-3">
          <div className="w-8 h-8 rounded-xl bg-amber-500/15 text-amber-700 flex items-center justify-center shrink-0 mt-0.5">
            <ShieldAlert className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-amber-900">
              Commercial Discount Governance (Band Control)
            </h3>
            <p className="text-xs text-amber-800/85 mt-1 leading-relaxed">
              Discounts are governed by organizational threshold bands: Sales Reps up to 10%, Sales Managers up to 25%, and Admins/Executives beyond 25%. Proposals with deviations require review before client dispatch.
            </p>
          </div>
        </div>
      </div>

      {/* Inbox Table */}
      <div className="rounded-2xl border border-[#ECE0D6] bg-white overflow-hidden shadow-2xs">
        <div className="p-4 border-b border-[#ECE0D6] flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-[#1A1A1A]">Pending Approval Queue</h3>
            <p className="text-xs text-[#6B6B6B]">
              {inboxQuotes?.length ?? 0} proposal{inboxQuotes?.length === 1 ? '' : 's'} awaiting discount sign-off
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#ECE0D6] bg-[#FBF8F4] text-[11px] uppercase tracking-wider text-[#6B6B6B]">
                <th className="px-5 py-3 font-semibold">Quote #</th>
                <th className="px-5 py-3 font-semibold">Title / Account</th>
                <th className="px-5 py-3 font-semibold">Value</th>
                <th className="px-5 py-3 font-semibold">Discount Deviation</th>
                <th className="px-5 py-3 font-semibold">Required Role</th>
                <th className="px-5 py-3 font-semibold">Justification</th>
                <th className="px-5 py-3 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F3EDE4]">
              {isLoading ? (
                [...Array(3)].map((_, i) => (
                  <tr key={i}>
                    <td colSpan={7} className="px-5 py-4">
                      <div className="h-6 rounded bg-[#fff7ed] animate-pulse" />
                    </td>
                  </tr>
                ))
              ) : isError ? (
                <tr>
                  <td colSpan={7} className="px-5 py-8 text-center text-xs text-rose-600">
                    Failed to load approval inbox.
                  </td>
                </tr>
              ) : (inboxQuotes || []).length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-14 text-center">
                    <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto mb-2" />
                    <p className="text-sm font-medium text-[#1A1A1A]">Inbox is all clear!</p>
                    <p className="text-xs text-[#6B6B6B] mt-1">
                      No proposals currently pending your discount authorization.
                    </p>
                  </td>
                </tr>
              ) : (
                (inboxQuotes || []).map((q) => {
                  const gov = q.discountGovernance;
                  return (
                    <tr key={q._id} className="hover:bg-[#FBF8F4] transition-colors">
                      <td className="px-5 py-3.5 font-mono text-xs font-semibold text-[#f97316]">
                        {q.quoteNumber} <span className="text-[10px] text-[#6B6B6B]">v{q.version || 1}</span>
                      </td>
                      <td className="px-5 py-3.5">
                        <p className="font-medium text-[#1A1A1A]">{q.title}</p>
                        <p className="text-xs text-[#6B6B6B]">
                          {q.companyId?.name || q.dealId?.dealName || '—'}
                        </p>
                      </td>
                      <td className="px-5 py-3.5 font-mono font-bold text-[#1A1A1A]">
                        ${q.grandTotal.toLocaleString()}
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-1.5">
                          <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200">
                            {gov?.requestedDiscountPercent ? `${gov.requestedDiscountPercent}% avg` : 'Exceeds band'}
                          </span>
                          {gov?.maxDiscountPercent ? (
                            <span className="text-[10px] text-[#6B6B6B]">
                              (max {gov.maxDiscountPercent}%)
                            </span>
                          ) : null}
                        </div>
                      </td>
                      <td className="px-5 py-3.5">
                        <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200 uppercase">
                          {gov?.approverRoleRequired?.replace('_', ' ') || 'Sales Manager'}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 max-w-xs">
                        <p className="text-xs text-slate-700 italic truncate" title={gov?.justification}>
                          "{gov?.justification || 'Standard commercial adjustment requested'}"
                        </p>
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleApprove(q._id)}
                            disabled={approveMutation.isPending || !canApprove}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white shadow-2xs transition-colors disabled:opacity-50"
                            title="Approve Proposal"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>Approve</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setRejectQuoteId(q._id)}
                            disabled={rejectMutation.isPending || !canApprove}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-medium border border-rose-200 text-rose-700 hover:bg-rose-50 transition-colors disabled:opacity-50"
                            title="Reject Proposal"
                          >
                            <X className="w-3.5 h-3.5" />
                            <span>Reject</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Reject Modal */}
      <AnimatePresence>
        {rejectQuoteId && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/40 backdrop-blur-xs"
              onClick={() => setRejectQuoteId(null)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              className="relative w-full max-w-md bg-white rounded-2xl shadow-2xl border border-[#ECE0D6] p-6 z-10"
            >
              <h3 className="text-base font-bold text-[#1A1A1A]">Reject Proposal Discount</h3>
              <p className="text-xs text-[#6B6B6B] mt-1">
                Provide feedback or a counter-offer rationale to the account executive.
              </p>

              <form onSubmit={handleRejectSubmit} className="mt-4 space-y-3">
                <textarea
                  required
                  rows={3}
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  placeholder="e.g. Margin impact too high; max discount allowed for this tier is 15%."
                  className="w-full px-3 py-2 text-xs rounded-xl border border-[#ECE0D6] focus:outline-none focus:border-rose-500"
                />

                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setRejectQuoteId(null)}
                    className="px-3 py-1.5 rounded-xl text-xs font-medium border border-[#ECE0D6]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={rejectMutation.isPending}
                    className="px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-rose-600 text-white hover:bg-rose-700"
                  >
                    {rejectMutation.isPending ? 'Submitting...' : 'Confirm Rejection'}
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
