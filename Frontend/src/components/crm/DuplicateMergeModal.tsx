import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Sparkles,
  X,
  Copy,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  ShieldCheck,
  Building2,
  User,
  Phone,
  Mail,
} from 'lucide-react';
import { useDuplicateSuggestions, useSubmitInsightFeedback } from '../../hooks/useCrm';
import { AiSuggestionBadge } from './AiSuggestionBadge';

interface DuplicateMergeModalProps {
  isOpen: boolean;
  onClose: () => void;
  entityType: 'lead' | 'contact' | 'company';
  entityId: string | null;
  onMerged?: () => void;
}

export const DuplicateMergeModal: React.FC<DuplicateMergeModalProps> = ({
  isOpen,
  onClose,
  entityType,
  entityId,
  onMerged,
}) => {
  const { data: dupData, isLoading, refetch } = useDuplicateSuggestions(entityType, entityId);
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

  if (!isOpen || !entityId) return null;

  const handleFeedback = (action: 'accepted' | 'dismissed') => {
    if (dupData?.insightId) {
      feedbackMutation.mutate({
        id: dupData.insightId,
        feedback: { action },
      });
    }
    if (action === 'accepted' && onMerged) {
      onMerged();
    }
    onClose();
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
          className="relative w-full max-w-xl rounded-2xl bg-white p-6 shadow-2xl border border-slate-200 space-y-5"
        >
          {/* Header */}
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-orange-600 text-white text-xs font-bold shadow-2xs">
                <Copy className="w-3.5 h-3.5 text-orange-200" />
                Duplicate & Merge Scan
              </span>
              <h3 className="text-sm font-bold text-slate-800 capitalize">
                {entityType} Entity Resolution
              </h3>
            </div>
            <button onClick={onClose} aria-label="Close modal" className="p-1 text-slate-400 hover:text-slate-600 rounded-lg">
              <X className="w-4 h-4" />
            </button>
          </div>

          {isLoading ? (
            <div className="py-8 space-y-3 animate-pulse text-center">
              <div className="h-4 bg-orange-100 rounded-md w-1/2 mx-auto" />
              <div className="h-16 bg-orange-50 rounded-xl" />
            </div>
          ) : !dupData || dupData.duplicates.length === 0 ? (
            <div className="py-8 text-center space-y-2">
              <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto" />
              <p className="text-sm font-bold text-slate-800">No Duplicates Detected</p>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Clean record! No matching records found sharing normalized email, phone, or corporate domain.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <AiSuggestionBadge
                title={`Found ${dupData.duplicates.length} Potential Duplicate(s)`}
                whyExplanation={dupData.whyExplanation}
                isRulesFallback={dupData.isRulesFallback}
                onAccept={() => handleFeedback('accepted')}
                onDismiss={() => handleFeedback('dismissed')}
                acceptLabel="Confirm & Merge Records"
                dismissLabel="Ignore Duplicates"
              >
                <div className="my-2 space-y-2.5">
                  {dupData.duplicates.map((dup, idx) => (
                    <div
                      key={dup.candidateId || idx}
                      className="p-3 rounded-xl border border-slate-200 bg-slate-50/80 space-y-2 text-xs"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-800">{dup.name}</span>
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-900">
                          {dup.similarityScore}% Match ({dup.confidence.toUpperCase()})
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-600">
                        {dup.email && (
                          <div className="flex items-center gap-1.5 truncate">
                            <Mail className="w-3 h-3 text-slate-400" />
                            <span>{dup.email}</span>
                          </div>
                        )}
                        {dup.company && (
                          <div className="flex items-center gap-1.5 truncate">
                            <Building2 className="w-3 h-3 text-slate-400" />
                            <span>{dup.company}</span>
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5 text-[11px] text-slate-500 pt-1 border-t border-slate-100">
                        <span className="font-semibold text-slate-700">Matched on:</span>
                        {dup.matchingFields.map((f) => (
                          <span
                            key={f}
                            className="px-1.5 py-0.2 rounded-sm bg-orange-100 text-orange-800 text-[10px] font-medium uppercase"
                          >
                            {f}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}

                  {/* Primary Recommendation */}
                  {dupData.recommendedPrimaryId && (
                    <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>
                        Recommended Primary Master ID: <strong className="font-mono">{dupData.recommendedPrimaryId}</strong>
                      </span>
                    </div>
                  )}
                </div>
              </AiSuggestionBadge>
            </div>
          )}
        </motion.div>
      </div>
    </div>
  );
};

