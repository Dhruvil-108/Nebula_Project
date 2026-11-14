import React, { useState } from 'react';
import { Sparkles, Check, Edit2, X, Cpu, ShieldCheck, Info } from 'lucide-react';

interface AiSuggestionBadgeProps {
  title?: string;
  suggestion?: string;
  whyExplanation?: string;
  reasoning?: string;
  isRulesFallback?: boolean;
  confidence?: number;
  children?: React.ReactNode;
  onAccept?: () => void;
  onEdit?: (editedContent?: string) => void;
  onDismiss?: () => void;
  acceptLabel?: string;
  editLabel?: string;
  dismissLabel?: string;
  className?: string;
}

export const AiSuggestionBadge: React.FC<AiSuggestionBadgeProps> = ({
  title = 'AI Insight',
  suggestion,
  whyExplanation,
  reasoning,
  isRulesFallback = false,
  confidence,
  children,
  onAccept,
  onEdit,
  onDismiss,
  acceptLabel = 'Accept',
  editLabel = 'Edit',
  dismissLabel = 'Dismiss',
  className = '',
}) => {
  const why = whyExplanation || reasoning || '';
  const [isEditing, setIsEditing] = useState(false);
  const [editedText, setEditedText] = useState(suggestion || '');
  const [isDismissed, setIsDismissed] = useState(false);
  const [isAccepted, setIsAccepted] = useState(false);

  if (isDismissed) {
    return null;
  }

  const handleAccept = () => {
    setIsAccepted(true);
    if (onAccept) onAccept();
  };

  const handleDismiss = () => {
    setIsDismissed(true);
    if (onDismiss) onDismiss();
  };

  const handleSaveEdit = () => {
    setIsEditing(false);
    if (onEdit) onEdit(editedText);
  };

  return (
    <div
      className={`rounded-2xl border border-orange-200/90 bg-white p-4 shadow-xs hover:border-orange-300 transition-all space-y-3 ${className}`}
    >
      {/* ── Header: Badge, Title & Confidence ── */}
      <div className="flex items-center justify-between gap-3 pb-2.5 border-b border-slate-100">
        <div className="flex items-center gap-2 flex-wrap min-w-0">
          {isRulesFallback ? (
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-lg bg-slate-100 text-slate-700 border border-slate-200 text-[10px] font-bold tracking-wide uppercase">
              <Cpu className="w-3 h-3 text-slate-500" />
              Rules Engine
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-lg bg-orange-50 text-[#f0512f] border border-orange-200 text-[10px] font-bold tracking-wide uppercase">
              <Sparkles className="w-3 h-3 text-[#f0512f]" />
              AI Insight
            </span>
          )}
          <span className="text-xs font-bold text-slate-900 leading-snug">{title}</span>
        </div>

        {typeof confidence === 'number' && (
          <span className="flex-shrink-0 text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-lg flex items-center gap-1">
            <ShieldCheck className="w-3 h-3" />
            {confidence}% match
          </span>
        )}
      </div>

      {/* ── Primary Suggestion Block ── */}
      {isEditing ? (
        <div className="space-y-2">
          <textarea
            value={editedText}
            onChange={(e) => setEditedText(e.target.value)}
            rows={3}
            className="w-full text-xs text-slate-800 rounded-xl border border-orange-300 bg-white p-2.5 focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 focus:outline-hidden"
          />
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleSaveEdit}
              className="px-3 py-1 text-xs font-bold bg-[#f0512f] text-white rounded-lg hover:bg-[#d94424] transition-colors"
            >
              Save Edit
            </button>
            <button
              type="button"
              onClick={() => setIsEditing(false)}
              className="px-2.5 py-1 text-xs font-medium text-slate-600 hover:text-slate-800"
            >
              Cancel
            </button>
          </div>
        </div>
      ) : (
        suggestion && (
          <div className="text-xs font-semibold text-slate-800 leading-relaxed bg-orange-50/40 p-2.5 rounded-xl border border-orange-100/80">
            <p className="whitespace-pre-wrap">{editedText || suggestion}</p>
          </div>
        )
      )}

      {/* ── Custom Children Block ── */}
      {children}

      {/* ── Intelligence Rationale (Why) ── */}
      {why && (
        <div className="flex items-start gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-100 text-xs text-slate-600">
          <Info className="w-3.5 h-3.5 text-orange-500 mt-0.5 flex-shrink-0" />
          <p className="leading-relaxed">
            <strong className="text-slate-800 font-semibold">Why: </strong>
            {why}
          </p>
        </div>
      )}

      {/* ── Action Buttons Footer ── */}
      {!isAccepted ? (
        <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-slate-100">
          <div className="flex items-center gap-2">
            {onAccept && (
              <button
                type="button"
                onClick={handleAccept}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-700 shadow-2xs transition-colors"
              >
                <Check className="w-3.5 h-3.5" />
                {acceptLabel}
              </button>
            )}
            {onEdit && (
              <button
                type="button"
                onClick={() => setIsEditing(!isEditing)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-medium border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition-colors"
              >
                <Edit2 className="w-3 h-3 text-slate-500" />
                {editLabel}
              </button>
            )}
          </div>
          {onDismiss && (
            <button
              type="button"
              onClick={handleDismiss}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-medium text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
            >
              <X className="w-3.5 h-3.5" />
              {dismissLabel}
            </button>
          )}
        </div>
      ) : (
        <div className="pt-2 border-t border-emerald-100 flex items-center gap-1.5 text-xs text-emerald-700 font-bold">
          <Check className="w-3.5 h-3.5" />
          Accepted and applied
        </div>
      )}
    </div>
  );
};
