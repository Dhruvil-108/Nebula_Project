import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Sparkles,
  Search,
  Filter,
  CheckCircle2,
  X,
  ExternalLink,
  ShieldCheck,
  ChevronRight,
  Database,
  Building2,
  User,
  DollarSign,
  Layers,
} from 'lucide-react';
import { useAskCrm, useSubmitInsightFeedback } from '../../hooks/useCrm';
import { AiSuggestionBadge } from './AiSuggestionBadge';
import type { AskCrmSearchResponse } from '../../types/crm';

interface AskCrmSearchBarProps {
  onSelectRecord?: (entity: string, id: string) => void;
  className?: string;
}

export const AskCrmSearchBar: React.FC<AskCrmSearchBarProps> = ({
  onSelectRecord,
  className = '',
}) => {
  const [prompt, setPrompt] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [lastResponse, setLastResponse] = useState<AskCrmSearchResponse | null>(null);

  const askCrmMutation = useAskCrm();
  const feedbackMutation = useSubmitInsightFeedback();

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim() || askCrmMutation.isPending) return;

    try {
      const res = await askCrmMutation.mutateAsync({ prompt: prompt.trim() });
      setLastResponse(res);
      setIsOpen(true);
    } catch {
      // Handled by hook error toast
    }
  };

  const handleQuickPrompt = (quickText: string) => {
    setPrompt(quickText);
    askCrmMutation.mutate(
      { prompt: quickText },
      {
        onSuccess: (res) => {
          setLastResponse(res);
          setIsOpen(true);
        },
      }
    );
  };

  const handleFeedback = (action: 'accepted' | 'dismissed') => {
    if (lastResponse?.insightId) {
      feedbackMutation.mutate({
        id: lastResponse.insightId,
        feedback: { action },
      });
    }
    if (action === 'dismissed') {
      setIsOpen(false);
    }
  };

  return (
    <div className={`relative ${className}`}>
      {/* Search Input Bar */}
      <form onSubmit={handleSearch} className="relative flex items-center">
        <div className="absolute left-3.5 flex items-center pointer-events-none">
          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-orange-600 text-white text-[10px] font-bold shadow-2xs">
            <Sparkles className="w-2.5 h-2.5 text-orange-200" />
            Ask CRM
          </span>
        </div>

        <input
          type="text"
          aria-label="Ask CRM search"
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="Ask in natural language (e.g., 'Deals over $50k in negotiation', 'Referral leads from California')..."
          className="w-full pl-24 pr-24 py-2.5 text-xs rounded-xl border border-orange-200/90 bg-white/95 text-slate-800 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-orange-500/30 focus:border-orange-500 shadow-2xs transition-all"
        />

        <div className="absolute right-2 flex items-center gap-1.5">
          <button
            type="submit"
            disabled={!prompt.trim() || askCrmMutation.isPending}
            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-lg bg-orange-600 hover:bg-orange-700 text-white disabled:opacity-50 shadow-2xs transition-colors"
          >
            {askCrmMutation.isPending ? (
              <span className="animate-spin">⌛</span>
            ) : (
              <Search className="w-3.5 h-3.5" />
            )}
            Search
          </button>
        </div>
      </form>

      {/* Quick Prompts Suggestions */}
      {!isOpen && (
        <div className="flex items-center gap-1.5 mt-1.5 flex-wrap text-[11px] text-slate-500">
          <span className="font-medium text-slate-600">Try asking:</span>
          {[
            'Deals in negotiation over $20k',
            'New inbound leads from referral',
            'Accounts with open support tickets',
          ].map((quick) => (
            <button
              key={quick}
              type="button"
              onClick={() => handleQuickPrompt(quick)}
              className="px-2 py-0.5 rounded-md bg-orange-50 text-orange-800 hover:bg-orange-100 hover:text-orange-900 border border-orange-200/70 transition-colors"
            >
              {quick}
            </button>
          ))}
        </div>
      )}

      {/* Results Dropdown Modal / Popover */}
      <AnimatePresence>
        {isOpen && lastResponse && (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6 }}
            className="absolute z-40 left-0 right-0 mt-2 rounded-2xl border border-orange-200 bg-white shadow-xl p-4 space-y-4 max-h-[500px] overflow-y-auto"
          >
            {/* Header */}
            <div className="flex items-center justify-between pb-3 border-b border-orange-100">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-orange-600 text-white text-[11px] font-bold">
                  <Sparkles className="w-3 h-3 text-orange-200" />
                  Ask CRM Results
                </span>
                <span className="text-xs font-bold text-slate-800">
                  {lastResponse.resultCount} matching {lastResponse.filterSpec.entity}(s)
                </span>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Explanation & Validated Filter JSON Box */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3.5 space-y-2.5">
              <div className="flex items-center gap-1.5 text-xs text-slate-900 font-semibold">
                <Filter className="w-3.5 h-3.5 text-orange-600" />
                <span>Compiler Explanation:</span>
                <span className="text-slate-700 font-normal">{lastResponse.explanation}</span>
              </div>

              {/* Strict Filter JSON Specification pill */}
              <div className="text-[11px] font-mono bg-white rounded-lg p-2.5 border border-slate-200 text-slate-700 shadow-2xs">
                <div className="flex items-center justify-between text-[10px] text-slate-500 mb-1">
                  <span className="flex items-center gap-1">
                    <ShieldCheck className="w-3 h-3 text-emerald-600" />
                    Validated Filter Applied via scopedFilter
                  </span>
                  <span>Entity: {lastResponse.filterSpec.entity.toUpperCase()}</span>
                </div>
                <pre className="overflow-x-auto text-[11px] text-orange-900 leading-snug">
                  {JSON.stringify(lastResponse.filterSpec.filters, null, 2)}
                </pre>
              </div>
            </div>

            {/* Results List */}
            <div className="space-y-2">
              <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                Matching Records
              </h4>
              {lastResponse.results.length === 0 ? (
                <p className="text-xs text-slate-500 italic p-3 text-center bg-slate-50 rounded-xl">
                  No records matched the filter criteria within this tenant.
                </p>
              ) : (
                <div className="divide-y divide-slate-100 border border-slate-200/80 rounded-xl overflow-hidden">
                  {lastResponse.results.map((rec: any) => {
                    const id = rec._id;
                    const name = rec.dealName || rec.leadName || rec.fullName || rec.name || 'Record';
                    const subtitle =
                      rec.companyId?.name || rec.company || rec.email || rec.stage || rec.status || '';

                    return (
                      <div
                        key={id}
                        onClick={() => {
                          if (onSelectRecord) onSelectRecord(lastResponse.filterSpec.entity, id);
                        }}
                        className="p-3 hover:bg-orange-50/50 transition-colors flex items-center justify-between cursor-pointer text-xs"
                      >
                        <div className="flex items-center gap-2.5">
                          {lastResponse.filterSpec.entity === 'deal' ? (
                            <Layers className="w-4 h-4 text-orange-600" />
                          ) : lastResponse.filterSpec.entity === 'company' ? (
                            <Building2 className="w-4 h-4 text-blue-600" />
                          ) : (
                            <User className="w-4 h-4 text-emerald-600" />
                          )}
                          <div>
                            <p className="font-semibold text-slate-800">{name}</p>
                            <p className="text-[11px] text-slate-500">{subtitle}</p>
                          </div>
                        </div>

                        <div className="flex items-center gap-3">
                          {typeof rec.amount === 'number' && (
                            <span className="font-mono font-bold text-orange-600 text-xs">
                              ${rec.amount.toLocaleString()}
                            </span>
                          )}
                          <ChevronRight className="w-4 h-4 text-slate-400" />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Accept / Dismiss Feedback Controls */}
            <div className="flex items-center justify-between pt-2 border-t border-orange-100 text-xs">
              <span className="text-slate-500 text-[11px]">
                Safe natural-language search with strict tenant boundary enforcement.
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleFeedback('accepted')}
                  className="inline-flex items-center gap-1 px-3 py-1 rounded-lg text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700 shadow-2xs transition-colors"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Accept Result
                </button>
                <button
                  type="button"
                  onClick={() => handleFeedback('dismissed')}
                  className="px-2.5 py-1 rounded-lg text-xs font-medium text-slate-500 hover:text-slate-800 hover:bg-orange-100/50 transition-colors"
                >
                  Dismiss
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

