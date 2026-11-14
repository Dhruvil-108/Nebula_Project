import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Sparkles,
  X,
  Plus,
  Trash2,
  DollarSign,
  FileText,
  CheckCircle2,
  AlertCircle,
  Percent,
} from 'lucide-react';
import { useBuildQuoteAi, useCreateQuote, useSubmitInsightFeedback } from '../../hooks/useCrm';
import { AiSuggestionBadge } from './AiSuggestionBadge';
import type { QuoteBuilderResponse, QuoteBuilderLineItem } from '../../types/crm';

interface AiQuoteBuilderModalProps {
  isOpen: boolean;
  onClose: () => void;
  dealId?: string;
  companyId?: string;
  onQuoteCreated?: (newQuote: any) => void;
}

export const AiQuoteBuilderModal: React.FC<AiQuoteBuilderModalProps> = ({
  isOpen,
  onClose,
  dealId,
  companyId,
  onQuoteCreated,
}) => {
  const [prompt, setPrompt] = useState('');
  const [generatedQuote, setGeneratedQuote] = useState<QuoteBuilderResponse | null>(null);

  const buildMutation = useBuildQuoteAi();
  const createQuoteMutation = useCreateQuote();
  const feedbackMutation = useSubmitInsightFeedback();

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim() || buildMutation.isPending) return;

    try {
      const res = await buildMutation.mutateAsync({
        prompt: prompt.trim(),
        dealId,
        companyId,
      });
      setGeneratedQuote(res);
    } catch {
      // Error handled by mutation toast
    }
  };

  const handleAcceptAndCreate = async () => {
    if (!generatedQuote) return;

    try {
      const payload: any = {
        title: generatedQuote.title,
        currency: generatedQuote.currency || 'USD',
        dealId: dealId || null,
        companyId: companyId || null,
        lineItems: generatedQuote.lineItems.map((li) => ({
          description: li.description,
          quantity: li.quantity,
          unitPrice: li.unitPrice,
          discountPercent: li.discountPercent || 0,
          taxPercent: li.taxPercent || 0,
          total: li.total,
        })),
        notes: generatedQuote.notes || '',
        termsAndConditions: generatedQuote.paymentTerms ? `Payment Terms: ${generatedQuote.paymentTerms}` : '',
      };

      const created = await createQuoteMutation.mutateAsync(payload);

      if (generatedQuote.insightId) {
        feedbackMutation.mutate({
          id: generatedQuote.insightId,
          feedback: { action: 'accepted' },
        });
      }

      if (onQuoteCreated) onQuoteCreated(created);
      onClose();
    } catch {
      // Error handled by mutation toast
    }
  };

  const handleDismiss = () => {
    if (generatedQuote?.insightId) {
      feedbackMutation.mutate({
        id: generatedQuote.insightId,
        feedback: { action: 'dismissed' },
      });
    }
    setGeneratedQuote(null);
  };

  const handleUpdateLineItem = (index: number, patch: Partial<QuoteBuilderLineItem>) => {
    if (!generatedQuote) return;
    const updated = [...generatedQuote.lineItems];
    updated[index] = { ...updated[index], ...patch };

    // Recompute total for line item
    const item = updated[index];
    const sub = item.quantity * item.unitPrice;
    const afterDisc = sub * (1 - (item.discountPercent || 0) / 100);
    const withTax = afterDisc * (1 + (item.taxPercent || 0) / 100);
    item.total = Math.round(withTax * 100) / 100;

    // Recompute quote grand total
    const subtotal = updated.reduce((sum, li) => sum + li.quantity * li.unitPrice, 0);
    const discTotal = updated.reduce((sum, li) => sum + li.quantity * li.unitPrice * (li.discountPercent / 100), 0);
    const grand = updated.reduce((sum, li) => sum + li.total, 0);

    setGeneratedQuote({
      ...generatedQuote,
      lineItems: updated,
      subtotal,
      totalDiscount: discTotal,
      grandTotal: grand,
    });
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto" role="dialog" aria-modal="true">
      <div className="flex min-h-screen items-center justify-center p-4">
        {/* Backdrop */}
        <div onClick={onClose} className="fixed inset-0 bg-slate-900/20 backdrop-blur-[1px] transition-opacity" />

        {/* Modal Dialog */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          className="relative w-full max-w-2xl rounded-2xl bg-white p-6 shadow-2xl border border-slate-200 space-y-5"
        >
          {/* Header */}
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-orange-600 text-white text-xs font-bold shadow-2xs">
                <Sparkles className="w-3.5 h-3.5 text-orange-200" />
                AI Quote Builder
              </span>
              <h3 className="text-sm font-bold text-slate-800">Generate Quote from Natural Language</h3>
            </div>
            <button onClick={onClose} aria-label="Close modal" className="p-1 text-slate-400 hover:text-slate-600 rounded-lg">
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Prompt Form */}
          <form onSubmit={handleGenerate} className="space-y-3">
            <label className="block text-xs font-semibold text-slate-700">
              Commercial Requirements & Pricing Terms
            </label>
            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="e.g., Create an enterprise quote for 50 Pro licenses at $120/seat with a 15% discount, plus $2,500 onboarding services and Net 30 terms..."
              rows={3}
              className="w-full text-xs rounded-xl border border-orange-200 p-3 focus:outline-hidden focus:ring-2 focus:ring-orange-500/30 focus:border-orange-500 text-slate-800 placeholder-slate-400"
            />
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-[11px] text-slate-500">
                <span>Quick ideas:</span>
                <button
                  type="button"
                  onClick={() =>
                    setPrompt('Enterprise annual contract: 100 seats at $99/mo, 10% discount, $3,000 setup fee')
                  }
                  className="text-orange-600 hover:underline"
                >
                  Enterprise 100 seats
                </button>
                <span>·</span>
                <button
                  type="button"
                  onClick={() => setPrompt('Growth package: 20 seats at $150/mo, 5% tax, Net 15 days')}
                  className="text-orange-600 hover:underline"
                >
                  Growth package
                </button>
              </div>

              <button
                type="submit"
                disabled={!prompt.trim() || buildMutation.isPending}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-orange-600 hover:bg-orange-700 text-white disabled:opacity-50 shadow-xs transition-colors"
              >
                {buildMutation.isPending ? (
                  <span className="animate-spin">⌛ Building Quote...</span>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5" />
                    Build Structured Quote
                  </>
                )}
              </button>
            </div>
          </form>

          {/* Generated Quote Preview */}
          {generatedQuote && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-4 pt-2 border-t border-orange-100"
            >
              <AiSuggestionBadge
                title="AI CPQ Calculation"
                whyExplanation={generatedQuote.whyExplanation}
                isRulesFallback={generatedQuote.isRulesFallback}
                onAccept={handleAcceptAndCreate}
                onDismiss={handleDismiss}
                acceptLabel="Accept & Create Quote"
              >
                <div className="my-2 p-3 rounded-xl bg-slate-50/80 border border-slate-100 space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold text-slate-800">{generatedQuote.title}</h4>
                    <span className="text-xs font-mono font-bold text-orange-600">
                      ${generatedQuote.grandTotal.toLocaleString()} {generatedQuote.currency}
                    </span>
                  </div>

                  {/* Line Items Table */}
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-[11px]">
                      <thead>
                        <tr className="border-b border-slate-100 text-slate-500">
                          <th className="pb-1 font-semibold">Description</th>
                          <th className="pb-1 font-semibold text-right">Qty</th>
                          <th className="pb-1 font-semibold text-right">Unit Price</th>
                          <th className="pb-1 font-semibold text-right">Disc %</th>
                          <th className="pb-1 font-semibold text-right">Total</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {generatedQuote.lineItems.map((item, idx) => (
                          <tr key={idx} className="text-slate-700">
                            <td className="py-1.5 font-medium">{item.description}</td>
                            <td className="py-1.5 text-right font-mono">{item.quantity}</td>
                            <td className="py-1.5 text-right font-mono">${item.unitPrice}</td>
                            <td className="py-1.5 text-right font-mono">{item.discountPercent}%</td>
                            <td className="py-1.5 text-right font-mono font-bold text-slate-900">
                              ${item.total.toLocaleString()}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Totals Summary */}
                  <div className="flex justify-end pt-2 border-t border-slate-100 text-xs">
                    <div className="w-48 space-y-1 text-right">
                      <div className="flex justify-between text-slate-500 text-[11px]">
                        <span>Subtotal:</span>
                        <span className="font-mono">${generatedQuote.subtotal.toLocaleString()}</span>
                      </div>
                      {generatedQuote.totalDiscount > 0 && (
                        <div className="flex justify-between text-emerald-600 text-[11px]">
                          <span>Discount:</span>
                          <span className="font-mono">-${generatedQuote.totalDiscount.toLocaleString()}</span>
                        </div>
                      )}
                      <div className="flex justify-between text-slate-500 text-[11px]">
                        <span>Tax:</span>
                        <span className="font-mono">${generatedQuote.totalTax.toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between text-slate-900 font-bold border-t border-slate-200 pt-1">
                        <span>Grand Total:</span>
                        <span className="font-mono text-orange-600">
                          ${generatedQuote.grandTotal.toLocaleString()}
                        </span>
                      </div>
                    </div>
                  </div>

                  {generatedQuote.notes && (
                    <p className="text-[11px] text-slate-500 italic">
                      <span className="font-semibold text-slate-600">Notes:</span> {generatedQuote.notes}
                    </p>
                  )}
                </div>
              </AiSuggestionBadge>
            </motion.div>
          )}
        </motion.div>
      </div>
    </div>
  );
};

