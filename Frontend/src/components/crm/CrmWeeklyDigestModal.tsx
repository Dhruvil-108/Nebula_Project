import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Mail, Send, X, Check, Loader2, Sparkles, AlertCircle, Eye } from 'lucide-react';
import { useCrmDigestPreview, useSendCrmDigest } from '../../hooks/useCrm';

interface CrmWeeklyDigestModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const CrmWeeklyDigestModal: React.FC<CrmWeeklyDigestModalProps> = ({ isOpen, onClose }) => {
  const { data: previewData, isLoading: isLoadingPreview } = useCrmDigestPreview();
  const sendMutation = useSendCrmDigest();

  const [recipients, setRecipients] = useState<string[]>([]);
  const [recipientInput, setRecipientInput] = useState('');
  const [previewTab, setPreviewTab] = useState<'html' | 'data'>('html');

  if (!isOpen) return null;

  const handleAddRecipient = (e: React.KeyboardEvent | React.MouseEvent) => {
    if ('key' in e && e.key !== 'Enter' && e.key !== ',') return;
    e.preventDefault();
    const val = recipientInput.trim().toLowerCase();
    if (val && !recipients.includes(val) && val.includes('@')) {
      setRecipients([...recipients, val]);
      setRecipientInput('');
    }
  };

  const handleRemoveRecipient = (email: string) => {
    setRecipients(recipients.filter((r) => r !== email));
  };

  const handleSend = () => {
    sendMutation.mutate(recipients.length > 0 ? recipients : undefined, {
      onSuccess: () => {
        setTimeout(() => onClose(), 1200);
      },
    });
  };

  const digest = previewData?.digestData;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 10 }}
          className="relative w-full max-w-4xl max-h-[90vh] bg-white rounded-2xl border border-[#ECE0D6] shadow-2xl flex flex-col overflow-hidden"
        >
          {/* Header */}
          <div className="p-5 border-b border-[#ECE0D6] flex items-center justify-between bg-gradient-to-r from-orange-50/60 to-white">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-orange-500/10 border border-orange-500/20 flex items-center justify-center text-orange-600">
                <Mail className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-bold text-[#111827]">Weekly Sales Executive Digest</h3>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-orange-100 text-orange-800 border border-orange-200">
                    SMTP Automated
                  </span>
                </div>
                <p className="text-xs text-[#64748b]">
                  Automated performance briefing: won revenue, pipeline pacing, imminent closures, and rep spotlight.
                </p>
              </div>
            </div>

            <button
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Modal Body */}
          <div className="flex-1 overflow-y-auto p-6 space-y-5">
            {/* Recipient Targeting */}
            <div className="p-4 rounded-xl border border-[#ECE0D6] bg-slate-50/50 space-y-2">
              <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                <Send className="w-3.5 h-3.5 text-orange-600" />
                Recipients (Leave blank to dispatch to all Org Admins & Sales Managers)
              </label>

              <div className="flex flex-wrap items-center gap-1.5 p-2 rounded-xl bg-white border border-[#ECE0D6] focus-within:ring-2 focus-within:ring-orange-500/20 focus-within:border-orange-500 transition-all">
                {recipients.map((email) => (
                  <span
                    key={email}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium bg-orange-50 text-orange-700 border border-orange-200"
                  >
                    {email}
                    <button
                      type="button"
                      onClick={() => handleRemoveRecipient(email)}
                      className="hover:text-red-500 ml-0.5"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
                <input
                  type="email"
                  value={recipientInput}
                  onChange={(e) => setRecipientInput(e.target.value)}
                  onKeyDown={handleAddRecipient}
                  placeholder={recipients.length === 0 ? 'Type email and press Enter (or comma)...' : 'Add another...'}
                  className="flex-1 min-w-[200px] border-none bg-transparent p-1 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none"
                />
              </div>
            </div>

            {/* Preview Controls */}
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPreviewTab('html')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                    previewTab === 'html'
                      ? 'bg-orange-500 text-white shadow-xs'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <Eye className="w-3.5 h-3.5" />
                  Live Email Preview
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewTab('data')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                    previewTab === 'data'
                      ? 'bg-orange-500 text-white shadow-xs'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  Structured Metrics
                </button>
              </div>

              {digest && (
                <span className="text-xs text-slate-500 font-medium">
                  Covering: {digest.period.start} to {digest.period.end}
                </span>
              )}
            </div>

            {/* Live Content */}
            {isLoadingPreview ? (
              <div className="h-72 flex flex-col items-center justify-center space-y-3 text-slate-400">
                <Loader2 className="w-7 h-7 animate-spin text-orange-500" />
                <span className="text-xs font-medium">Compiling weekly sales telemetry...</span>
              </div>
            ) : previewTab === 'html' ? (
              <div className="border border-[#ECE0D6] rounded-xl overflow-hidden bg-white shadow-inner max-h-[420px] overflow-y-auto">
                <div
                  dangerouslySetInnerHTML={{ __html: previewData?.html || '<p>No preview generated</p>' }}
                  className="p-2"
                />
              </div>
            ) : digest ? (
              <div className="space-y-4">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="p-3 rounded-xl bg-orange-50 border border-orange-200">
                    <p className="text-[10px] uppercase font-bold text-orange-700">Won This Week</p>
                    <p className="text-lg font-extrabold text-orange-950">${digest.kpis.wonValueThisWeek.toLocaleString()}</p>
                    <p className="text-[11px] text-orange-700">{digest.kpis.wonCountThisWeek} deals</p>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                    <p className="text-[10px] uppercase font-bold text-slate-600">Active Pipeline</p>
                    <p className="text-lg font-extrabold text-slate-900">${digest.kpis.totalPipelineValue.toLocaleString()}</p>
                    <p className="text-[11px] text-slate-500">{digest.kpis.totalPipelineCount} deals in flight</p>
                  </div>
                  <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200">
                    <p className="text-[10px] uppercase font-bold text-emerald-700">New Created</p>
                    <p className="text-lg font-extrabold text-emerald-950">${digest.kpis.createdValueThisWeek.toLocaleString()}</p>
                    <p className="text-[11px] text-emerald-700">{digest.kpis.createdCountThisWeek} new opportunities</p>
                  </div>
                  <div className="p-3 rounded-xl bg-amber-50 border border-amber-200">
                    <p className="text-[10px] uppercase font-bold text-amber-700">Top Performer</p>
                    <p className="text-sm font-extrabold text-amber-950 truncate">{digest.topPerformer?.fullName || 'N/A'}</p>
                    <p className="text-[11px] text-amber-700">${digest.topPerformer?.revenueWon?.toLocaleString() || 0} won</p>
                  </div>
                </div>

                {digest.imminentDeals.length > 0 && (
                  <div className="rounded-xl border border-[#ECE0D6] p-4 bg-white space-y-2">
                    <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wide">
                      Imminent Closures (Next 14 Days)
                    </h4>
                    <div className="space-y-1.5">
                      {digest.imminentDeals.map((d) => (
                        <div key={d.id} className="flex items-center justify-between text-xs py-1.5 border-b border-slate-100 last:border-none">
                          <div>
                            <span className="font-bold text-slate-900">{d.name}</span>
                            <span className="text-slate-500 ml-2">({d.companyName})</span>
                          </div>
                          <div className="flex items-center gap-3">
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-orange-100 text-orange-800">
                              {d.probability}% prob
                            </span>
                            <span className="font-extrabold text-slate-900">${d.amount.toLocaleString()}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="p-8 text-center text-slate-400">No digest metrics available.</div>
            )}
          </div>

          {/* Footer Controls */}
          <div className="p-4 border-t border-[#ECE0D6] bg-slate-50 flex items-center justify-between">
            <span className="text-xs text-slate-500 flex items-center gap-1.5">
              <AlertCircle className="w-3.5 h-3.5 text-orange-500" />
              Emails are dispatched using the configured SMTP server or simulated in development.
            </span>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-200 transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSend}
                disabled={sendMutation.isPending}
                className="px-5 py-2 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-orange-500 to-amber-600 hover:from-orange-600 hover:to-amber-700 shadow-md shadow-orange-500/20 transition-all flex items-center gap-2 disabled:opacity-50"
              >
                {sendMutation.isPending ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    Dispatching...
                  </>
                ) : (
                  <>
                    <Send className="w-3.5 h-3.5" />
                    Send Weekly Digest Now
                  </>
                )}
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};

