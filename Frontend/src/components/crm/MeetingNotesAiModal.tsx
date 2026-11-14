import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Sparkles,
  X,
  CheckCircle2,
  ListTodo,
  TrendingUp,
  FileText,
  Calendar,
  AlertCircle,
} from 'lucide-react';
import { useExtractMeetingNotes, useCreateActivity, useUpdateDeal, useUpdateLead, useSubmitInsightFeedback } from '../../hooks/useCrm';
import { AiSuggestionBadge } from './AiSuggestionBadge';
import type { MeetingNotesExtractResponse } from '../../types/crm';

interface MeetingNotesAiModalProps {
  isOpen: boolean;
  onClose: () => void;
  dealId?: string;
  leadId?: string;
  currentStage?: string;
  onTasksCreated?: () => void;
}

export const MeetingNotesAiModal: React.FC<MeetingNotesAiModalProps> = ({
  isOpen,
  onClose,
  dealId,
  leadId,
  currentStage,
  onTasksCreated,
}) => {
  const [notes, setNotes] = useState('');
  const [result, setResult] = useState<MeetingNotesExtractResponse | null>(null);

  const extractMutation = useExtractMeetingNotes();
  const createActivityMutation = useCreateActivity();
  const updateDealMutation = useUpdateDeal();
  const updateLeadMutation = useUpdateLead();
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

  const handleExtract = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!notes.trim() || extractMutation.isPending) return;

    try {
      const res = await extractMutation.mutateAsync({
        notes: notes.trim(),
        dealId,
        leadId,
        stage: currentStage,
      });
      setResult(res);
    } catch {
      // Error handled by mutation toast
    }
  };

  const handleAcceptAndApply = async () => {
    if (!result) return;

    try {
      const relatedToType: 'deal' | 'lead' | null = dealId ? 'deal' : leadId ? 'lead' : null;
      const relatedToId = dealId || leadId;

      // 1. Create each task as an Activity document
      if (relatedToId && relatedToType && result.actionItems && result.actionItems.length > 0) {
        for (const item of result.actionItems) {
          const dueDate = new Date();
          dueDate.setDate(dueDate.getDate() + (item.dueDateDaysFromNow || 2));

          await createActivityMutation.mutateAsync({
            type: 'task',
            relatedToType,
            relatedToId,
            content: `[AI Follow-up] ${item.title}`,
            dueDate: dueDate.toISOString(),
            priority: item.priority || 'medium',
          });
        }
      }

      // 2. Also log the meeting executive summary as an Activity note
      if (relatedToId && relatedToType && result.executiveSummary) {
        await createActivityMutation.mutateAsync({
          type: 'note',
          relatedToType,
          relatedToId,
          content: `📝 **Meeting Summary**:\n${result.executiveSummary}\n\n**Key Points**:\n${result.keyDiscussionPoints.map((p) => `• ${p}`).join('\n')}`,
        });
      }

      // 3. Update stage if suggested
      if (result.suggestedStage && result.suggestedStage !== currentStage) {
        if (dealId) {
          await updateDealMutation.mutateAsync({
            id: dealId,
            patch: { stage: result.suggestedStage },
          });
        } else if (leadId) {
          await updateLeadMutation.mutateAsync({
            id: leadId,
            patch: { status: result.suggestedStage as any },
          });
        }
      }

      // 4. Record accept feedback
      if (result.insightId) {
        feedbackMutation.mutate({
          id: result.insightId,
          feedback: { action: 'accepted' },
        });
      }

      if (onTasksCreated) onTasksCreated();
      onClose();
    } catch {
      // Error handled by hook toast
    }
  };

  const handleDismiss = () => {
    if (result?.insightId) {
      feedbackMutation.mutate({
        id: result.insightId,
        feedback: { action: 'dismissed' },
      });
    }
    setResult(null);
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
                <Sparkles className="w-3.5 h-3.5 text-orange-200" />
                Meeting Notes AI
              </span>
              <h3 className="text-sm font-bold text-slate-800">Summarize & Extract Action Items</h3>
            </div>
            <button onClick={onClose} aria-label="Close modal" className="p-1 text-slate-400 hover:text-slate-600 rounded-lg">
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Raw Notes Input */}
          <form onSubmit={handleExtract} className="space-y-3">
            <label className="block text-xs font-semibold text-slate-700">
              Paste Meeting Notes or Call Transcript
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Paste raw notes here... e.g.:&#10;Met with VP of IT. They love the inventory bridge. Need pricing by Thursday. TODO: send security pack to legal. Schedule demo for next Tuesday. They verbally agreed to move forward if price is under $30k."
              rows={4}
              className="w-full text-xs rounded-xl border border-orange-200 p-3 focus:outline-hidden focus:ring-2 focus:ring-orange-500/30 focus:border-orange-500 text-slate-800 placeholder-slate-400"
            />
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={!notes.trim() || extractMutation.isPending}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-orange-600 hover:bg-orange-700 text-white disabled:opacity-50 shadow-xs transition-colors"
              >
                {extractMutation.isPending ? (
                  <span className="animate-spin">⌛ Extracting Actions...</span>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5" />
                    Extract Summary & Tasks
                  </>
                )}
              </button>
            </div>
          </form>

          {/* AI Result Section */}
          {result && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-4 pt-2 border-t border-orange-100"
            >
              <AiSuggestionBadge
                title="Meeting Intelligence Extracted"
                whyExplanation={result.whyExplanation}
                isRulesFallback={result.isRulesFallback}
                onAccept={handleAcceptAndApply}
                onDismiss={handleDismiss}
                acceptLabel="Accept & Create Tasks"
              >
                <div className="my-2 p-3 rounded-xl bg-slate-50/80 border border-slate-100 space-y-3 text-xs">
                  {/* Summary */}
                  <div>
                    <h4 className="font-bold text-slate-800">Executive Summary:</h4>
                    <p className="text-slate-700 mt-0.5 leading-relaxed">{result.executiveSummary}</p>
                  </div>

                  {/* Tasks / Action Items */}
                  <div>
                    <div className="flex items-center justify-between font-bold text-slate-800 mb-1.5">
                      <span className="flex items-center gap-1.5">
                        <ListTodo className="w-3.5 h-3.5 text-orange-600" />
                        Extracted Action Items ({result.actionItems.length})
                      </span>
                    </div>
                    <div className="space-y-1.5">
                      {result.actionItems.map((item, idx) => (
                        <div
                          key={idx}
                          className="p-2 rounded-lg bg-white border border-slate-200 flex items-center justify-between gap-2 shadow-2xs"
                        >
                          <span className="font-medium text-slate-800">{item.title}</span>
                          <div className="flex items-center gap-2 text-[10px]">
                            <span className="capitalize px-1.5 py-0.5 rounded-sm bg-orange-50 text-orange-700 border border-orange-200 font-bold">
                              {item.priority}
                            </span>
                            <span className="text-slate-500">In {item.dueDateDaysFromNow}d</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Suggested Stage Progression */}
                  {result.suggestedStage && (
                    <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 flex items-start gap-2">
                      <TrendingUp className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <div>
                        <p className="font-bold text-emerald-900">
                          Suggested Pipeline Stage: <span className="uppercase">{result.suggestedStage}</span>
                        </p>
                        <p className="text-[11px] text-emerald-700 mt-0.5">
                          {result.stageProgressionReason}
                        </p>
                      </div>
                    </div>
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
