import React, { useState } from 'react';
import { Sparkles, Check, Edit2, X, Cpu, ShieldCheck } from 'lucide-react';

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
      className={`rounded-xl border border-orange-200/90 bg-gradient-to-br from-orange-50/70 via-amber-50/40 to-white p-3.5 shadow-2xs transition-all ${className}`}
    >
      <div className="flex items-start justify-between gap-2 mb-2">
        <div className="flex items-center gap-2">
          {isRulesFallback ? (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-700 text-white text-[11px] font-bold shadow-2xs tracking-wide">
              <Cpu className="w-3 h-3 text-slate-300" />
              Rules Engine
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-orange-600 text-white text-[11px] font-bold shadow-2xs tracking-wide">
              <Sparkles className="w-3 h-3 text-orange-200" />
              AI
            </span>
          )}
          <span className="text-xs font-semibold text-slate-800">{title}</span>
        </div>

        {typeof confidence === 'number' && (
          <span className="text-[11px] font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md flex items-center gap-1">
            <ShieldCheck className="w-3 h-3" />
            {confidence}% match
          </span>
        )}
      </div>

      {isEditing ? (
        <div className="mb-2.5 space-y-2">
          <textarea
            value={editedText}
            onChange={(e) => setEditedText(e.target.value)}
            rows={3}
            className="w-full text-xs text-slate-800 rounded-lg border border-orange-300 bg-white p-2 focus:ring-1 focus:ring-orange-500 focus:outline-hidden"
          />
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleSaveEdit}
              className="px-2.5 py-1 text-xs font-semibold bg-orange-600 text-white rounded-md hover:bg-orange-700"
            >
              Save Edit
            </button>
            <button
              type="button"
              onClick={() => setIsEditing(false)}
              className="px-2 py-1 text-xs text-slate-600 hover:text-slate-800"
            >
              Cancel
            </button>
          </div>
        </div>
      ) : (
        suggestion && (
          <p className="text-xs text-slate-800 whitespace-pre-wrap font-medium mb-2.5">
            {editedText || suggestion}
          </p>
        )
      )}

      {children}

      {why && (
        <p className="text-xs text-slate-600 leading-relaxed mb-3">
          <span className="font-semibold text-slate-700">Why: </span>
          {why}
        </p>
      )}

      {/* Mandatory Human-in-the-loop Controls (Accept / Edit / Dismiss) */}
      {!isAccepted ? (
        <div className="flex items-center gap-2 pt-1 border-t border-orange-100">
          {onAccept && (
            <button
              type="button"
              onClick={handleAccept}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700 shadow-2xs transition-colors"
            >
              <Check className="w-3.5 h-3.5" />
              {acceptLabel}
            </button>
          )}
          {onEdit && (
            <button
              type="button"
              onClick={() => setIsEditing(!isEditing)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 shadow-2xs transition-colors"
            >
              <Edit2 className="w-3 h-3 text-slate-500" />
              {editLabel}
            </button>
          )}
          {onDismiss && (
            <button
              type="button"
              onClick={handleDismiss}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-medium text-slate-500 hover:text-slate-800 hover:bg-orange-100/50 transition-colors ml-auto"
            >
              <X className="w-3.5 h-3.5" />
              {dismissLabel}
            </button>
          )}
        </div>
      ) : (
        <div className="pt-1 border-t border-emerald-100 flex items-center gap-1.5 text-xs text-emerald-700 font-semibold">
          <Check className="w-3.5 h-3.5" />
          Accepted and applied
        </div>
      )}
    </div>
  );
};
