import ThemedSelect from '../ui/ThemedSelect';
import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  Sparkles,
  X,
  Mail,
  Copy,
  Check,
  Send,
  MessageSquare,
} from 'lucide-react';
import { useEmailAssist, useSubmitInsightFeedback } from '../../hooks/useCrm';
import { AiSuggestionBadge } from './AiSuggestionBadge';
import type { EmailAssistResponse } from '../../types/crm';

interface EmailAssistModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultRecipient?: string;
  defaultCompany?: string;
  defaultContext?: string;
}

export const EmailAssistModal: React.FC<EmailAssistModalProps> = ({
  isOpen,
  onClose,
  defaultRecipient = '',
  defaultCompany = '',
  defaultContext = '',
}) => {
  const [mode, setMode] = useState<'draft' | 'reply'>('draft');
  const [recipientName, setRecipientName] = useState(defaultRecipient);
  const [companyName, setCompanyName] = useState(defaultCompany);
  const [context, setContext] = useState(defaultContext);
  const [goal, setGoal] = useState('Schedule a 15-minute introductory discovery call');
  const [incomingEmail, setIncomingEmail] = useState('');
  const [tone, setTone] = useState('professional');
  const [result, setResult] = useState<EmailAssistResponse | null>(null);
  const [copied, setCopied] = useState(false);

  const emailAssistMutation = useEmailAssist();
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
    if (emailAssistMutation.isPending) return;

    try {
      const res = await emailAssistMutation.mutateAsync({
        mode,
        recipientName: recipientName.trim(),
        companyName: companyName.trim(),
        context: context.trim(),
        incomingEmail: incomingEmail.trim(),
        goal: goal.trim(),
        tone,
      });
      setResult(res);
    } catch {
      // Error handled by hook toast
    }
  };

  const handleCopy = () => {
    if (!result) return;
    navigator.clipboard.writeText(`Subject: ${result.subject}\n\n${result.body}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleFeedback = (action: 'accepted' | 'dismissed') => {
    if (result?.insightId) {
      feedbackMutation.mutate({
        id: result.insightId,
        feedback: { action },
      });
    }
    if (action === 'accepted') {
      handleCopy();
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
                <Sparkles className="w-3.5 h-3.5 text-orange-200" />
                AI Email Assist
              </span>
              <h3 className="text-sm font-bold text-slate-800">
                {mode === 'reply' ? 'Draft Strategic Email Reply' : 'Generate Outreach Email'}
              </h3>
            </div>
            <button onClick={onClose} aria-label="Close modal" className="p-1 text-slate-400 hover:text-slate-600 rounded-lg">
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Mode Switcher */}
          <div className="flex rounded-xl bg-slate-100 p-1 border border-slate-200">
            <button
              type="button"
              onClick={() => setMode('draft')}
              className={`flex-1 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                mode === 'draft'
                  ? 'bg-white text-slate-900 shadow-2xs font-bold'
                  : 'text-slate-600 hover:text-slate-800'
              }`}
            >
              New Outreach Draft
            </button>
            <button
              type="button"
              onClick={() => setMode('reply')}
              className={`flex-1 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                mode === 'reply'
                  ? 'bg-white text-slate-900 shadow-2xs font-bold'
                  : 'text-slate-600 hover:text-slate-800'
              }`}
            >
              Reply to Thread
            </button>
          </div>

          {/* Form */}
          <form onSubmit={handleGenerate} className="space-y-3 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Recipient Name</label>
                <input
                  type="text"
                  value={recipientName}
                  onChange={(e) => setRecipientName(e.target.value)}
                  placeholder="e.g. Sarah Connor"
                  className="w-full text-xs rounded-xl border border-orange-200 p-2.5 text-slate-800 focus:outline-hidden focus:ring-1 focus:ring-orange-500"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Company Account</label>
                <input
                  type="text"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder="e.g. Cyberdyne Systems"
                  className="w-full text-xs rounded-xl border border-orange-200 p-2.5 text-slate-800 focus:outline-hidden focus:ring-1 focus:ring-orange-500"
                />
              </div>
            </div>

            {mode === 'reply' && (
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Incoming Email Text</label>
                <textarea
                  value={incomingEmail}
                  onChange={(e) => setIncomingEmail(e.target.value)}
                  placeholder="Paste the email you received here..."
                  rows={3}
                  className="w-full text-xs rounded-xl border border-orange-200 p-2.5 text-slate-800 focus:outline-hidden focus:ring-1 focus:ring-orange-500"
                />
              </div>
            )}

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Context / Business Background</label>
              <input
                type="text"
                value={context}
                onChange={(e) => setContext(e.target.value)}
                placeholder="e.g. Met at Tech Summit, discussed CRM + Inventory bridge"
                className="w-full text-xs rounded-xl border border-orange-200 p-2.5 text-slate-800 focus:outline-hidden focus:ring-1 focus:ring-orange-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Outreach Goal</label>
                <input
                  type="text"
                  value={goal}
                  onChange={(e) => setGoal(e.target.value)}
                  placeholder="e.g. Book 15 min demo"
                  className="w-full text-xs rounded-xl border border-orange-200 p-2.5 text-slate-800 focus:outline-hidden focus:ring-1 focus:ring-orange-500"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Desired Tone</label>
                <ThemedSelect
                  value={tone}
                  onChange={(e) => setTone(e.target.value)}
                  className="w-full text-xs rounded-xl border border-orange-200 p-2.5 text-slate-800 focus:outline-hidden focus:ring-1 focus:ring-orange-500 bg-white"
                >
                  <option value="professional">Professional & Consultative</option>
                  <option value="friendly">Friendly & Warm</option>
                  <option value="persuasive">Persuasive & Direct</option>
                  <option value="concise">Concise & Executive</option>
                </ThemedSelect>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                disabled={emailAssistMutation.isPending}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-orange-600 hover:bg-orange-700 text-white disabled:opacity-50 shadow-xs transition-colors"
              >
                {emailAssistMutation.isPending ? (
                  <span className="animate-spin">⌛ Composing...</span>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5" />
                    Generate Email
                  </>
                )}
              </button>
            </div>
          </form>

          {/* Result Output */}
          {result && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="pt-2 border-t border-orange-100"
            >
              <AiSuggestionBadge
                title="Generated Email Draft"
                whyExplanation={result.whyExplanation}
                isRulesFallback={result.isRulesFallback}
                onAccept={() => handleFeedback('accepted')}
                onDismiss={() => handleFeedback('dismissed')}
                acceptLabel={copied ? 'Copied & Accepted' : 'Accept & Copy'}
              >
                <div className="my-2 p-3 rounded-xl bg-slate-50/80 border border-slate-100 text-xs space-y-2">
                  <div className="border-b border-slate-100 pb-1.5">
                    <span className="text-slate-500 font-semibold">Subject: </span>
                    <span className="font-bold text-slate-800">{result.subject}</span>
                  </div>
                  <pre className="whitespace-pre-wrap font-sans text-slate-700 leading-relaxed text-xs">
                    {result.body}
                  </pre>
                  {result.keyPointsCovered && result.keyPointsCovered.length > 0 && (
                    <div className="pt-2 border-t border-slate-100 flex items-center gap-2 flex-wrap text-[10px] text-slate-500">
                      <span className="font-semibold text-slate-700">Covered:</span>
                      {result.keyPointsCovered.map((k, i) => (
                        <span key={i} className="px-1.5 py-0.5 rounded-sm bg-orange-50 text-orange-800">
                          {k}
                        </span>
                      ))}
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

