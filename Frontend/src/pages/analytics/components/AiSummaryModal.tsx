import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Sparkles,
  TrendingUp,
  AlertTriangle,
  Lightbulb,
  ShieldCheck,
  Cpu,
  CheckCircle2,
} from 'lucide-react';
import type { AiExecutiveSummaryResponse } from '../../../lib/analyticsApi';

interface AiSummaryModalProps {
  isOpen: boolean;
  onClose: () => void;
  data: AiExecutiveSummaryResponse | null;
  isLoading: boolean;
  onGenerate?: () => void;
  error?: string | null;
}

export const AiSummaryModal: React.FC<AiSummaryModalProps> = ({
  isOpen,
  onClose,
  data,
  isLoading,
  onGenerate,
  error,
}) => {
  if (!isOpen) return null;

  // Ultra-resilient content unwrap (handles raw, single, or multi-wrapped responses)
  const rawContent: any = (data as any)?.summary
    ? (data as any)
    : (data as any)?.data?.summary
    ? (data as any).data
    : (data as any)?.data?.data?.summary
    ? (data as any).data.data
    : data?.data;

  const content: AiExecutiveSummaryResponse['data'] | undefined = rawContent;
  const health = content?.enterpriseHealthAssessment || 'Stable';

  const healthColor =
    health === 'Optimal'
      ? 'text-emerald-700 bg-emerald-50 border-emerald-200'
      : health === 'Stable'
      ? 'text-sky-700 bg-sky-50 border-sky-200'
      : 'text-amber-700 bg-amber-50 border-amber-200';

  return (
    <AnimatePresence>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center p-4"
        style={{ backgroundColor: 'rgba(15, 23, 42, 0.65)', backdropFilter: 'blur(6px)' }}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 15 }}
          className="bg-white border border-slate-200 rounded-3xl w-full max-w-3xl overflow-hidden shadow-2xl max-h-[90vh] flex flex-col"
        >
          {/* Header */}
          <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-[#f0512f] flex items-center justify-center shadow-md shadow-[#f0512f]/20">
                <Sparkles className="w-5 h-5 text-white" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  <span>AI Executive Performance Brief</span>
                  {content && (
                    <span className={`text-xs px-2.5 py-0.5 rounded-full border font-semibold ${healthColor}`}>
                      {health}
                    </span>
                  )}
                </h3>
                <p className="text-xs text-slate-500">
                  Grounded narrative synthesis computed via Groq gpt-oss-120b
                </p>
              </div>
            </div>

            <button
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-slate-700 rounded-xl hover:bg-slate-100 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Body */}
          <div className="p-6 overflow-y-auto space-y-6 flex-1 text-slate-700">
            {isLoading ? (
              <div className="py-16 text-center space-y-4">
                <div className="w-12 h-12 rounded-full border-2 border-[#f0512f] border-t-transparent animate-spin mx-auto" />
                <p className="text-sm text-slate-500">
                  Evaluating cross-module metrics & synthesizing executive narrative...
                </p>
              </div>
            ) : content ? (
              <>
                {/* Synthesis Paragraph */}
                <div className="bg-slate-50 border border-slate-200/80 p-4 rounded-2xl">
                  <h4 className="text-xs font-semibold text-slate-600 uppercase tracking-wider mb-2 flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-[#f0512f]" />
                    <span>Executive Summary</span>
                  </h4>
                  <p className="text-sm text-slate-800 leading-relaxed font-normal">
                    {content.summary}
                  </p>
                </div>

                {/* Key Wins */}
                <div>
                  <h4 className="text-xs font-semibold text-emerald-700 uppercase tracking-wider mb-3 flex items-center gap-2">
                    <TrendingUp className="w-4 h-4" />
                    <span>Key Positive Milestones</span>
                  </h4>
                  <div className="space-y-2">
                    {(content.keyWins || []).map((win, idx) => (
                      <div
                        key={idx}
                        className="flex items-start gap-3 p-3 bg-emerald-50/70 border border-emerald-200/80 rounded-xl text-xs text-emerald-950 font-medium"
                      >
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                        <span>{win}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Operational Risks */}
                <div>
                  <h4 className="text-xs font-semibold text-amber-700 uppercase tracking-wider mb-3 flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4" />
                    <span>Operational & Financial Risks</span>
                  </h4>
                  <div className="space-y-2">
                    {(content.risks || []).map((risk, idx) => (
                      <div
                        key={idx}
                        className="flex items-start gap-3 p-3 bg-amber-50/70 border border-amber-200/80 rounded-xl text-xs text-amber-950 font-medium"
                      >
                        <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                        <span>{risk}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Recommendations */}
                <div>
                  <h4 className="text-xs font-semibold text-indigo-700 uppercase tracking-wider mb-3 flex items-center gap-2">
                    <Lightbulb className="w-4 h-4" />
                    <span>Tactical Recommendations</span>
                  </h4>
                  <div className="space-y-2">
                    {(content.recommendations || []).map((rec, idx) => (
                      <div
                        key={idx}
                        className="flex items-start gap-3 p-3 bg-indigo-50/70 border border-indigo-200/80 rounded-xl text-xs text-indigo-950 font-medium"
                      >
                        <Lightbulb className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                        <span>{rec}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            ) : (
              <div className="py-12 text-center text-slate-500 text-sm space-y-4">
                {error ? (
                  <div className="max-w-md mx-auto p-4 bg-rose-50 border border-rose-200 rounded-2xl text-xs text-rose-800 text-left flex items-start gap-3">
                    <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                    <div className="flex-1 space-y-1">
                      <div className="font-bold text-rose-900">Executive Synthesis Notice</div>
                      <p className="text-slate-700 leading-relaxed">{error}</p>
                    </div>
                  </div>
                ) : (
                  <div className="w-12 h-12 rounded-2xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center mx-auto">
                    <Lightbulb className="w-6 h-6" />
                  </div>
                )}
                <p>
                  {error
                    ? 'Unable to complete synthesis. Click below to retry.'
                    : 'No summary generated for this scope yet. Click below to synthesize grounded insights.'}
                </p>
                {onGenerate && (
                  <button
                    type="button"
                    onClick={onGenerate}
                    disabled={isLoading}
                    style={{ backgroundColor: '#f0512f', color: '#ffffff' }}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold hover:opacity-90 active:scale-[0.98] transition cursor-pointer shadow-md shadow-[#f0512f]/20 disabled:opacity-50"
                  >
                    <Sparkles className="w-4 h-4 text-amber-200 animate-pulse" />
                    <span>{isLoading ? 'Synthesizing Narrative...' : error ? 'Retry AI Synthesis' : 'Generate AI Insights'}</span>
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="p-4 border-t border-slate-100 bg-slate-50/50 flex items-center justify-between text-xs text-slate-500">
            <div className="flex items-center gap-2">
              <Cpu className="w-3.5 h-3.5 text-[#f0512f]" />
              <span>Model: openai/gpt-oss-120b · Zero hallucination arithmetic enforced</span>
            </div>
            <div className="flex items-center gap-2">
              {content && onGenerate && (
                <button
                  type="button"
                  onClick={onGenerate}
                  disabled={isLoading}
                  className="px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-700 font-medium transition-colors inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#f0512f]" />
                  <span>Regenerate</span>
                </button>
              )}
              <button
                onClick={onClose}
                className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-medium transition-colors cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};