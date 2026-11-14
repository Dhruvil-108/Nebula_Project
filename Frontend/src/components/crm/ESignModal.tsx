import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { FileCheck, ShieldCheck, X, Check } from 'lucide-react';
import { useESignQuote } from '../../hooks/useCrm';
import type { Quote } from '../../types/crm';

interface ESignModalProps {
  quote: Quote | null;
  onClose: () => void;
}

export const ESignModal: React.FC<ESignModalProps> = ({ quote, onClose }) => {
  const [signerName, setSignerName] = useState(quote?.contactId?.fullName || '');
  const [signerEmail, setSignerEmail] = useState(quote?.contactId?.email || '');
  const [signerTitle, setSignerTitle] = useState((quote?.contactId as any)?.title || 'Decision Maker');
  const [signatureText, setSignatureText] = useState('');
  const [agreed, setAgreed] = useState(false);

  const eSignMutation = useESignQuote();

  if (!quote) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!signerName || !signerEmail || !agreed || !signatureText.trim()) return;

    eSignMutation.mutate(
      {
        id: quote._id,
        data: {
          signerName: signerName.trim(),
          signerEmail: signerEmail.trim(),
          signatureData: `${signatureText.trim()} (${signerTitle.trim()})`,
        },
      },
      {
        onSuccess: () => {
          onClose();
        },
      }
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/40 backdrop-blur-xs"
        onClick={onClose}
      />
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.96 }}
        className="relative w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-[#ECE0D6] p-6 z-10 space-y-4"
      >
        <div className="flex items-center justify-between pb-3 border-b border-[#ECE0D6]">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <FileCheck className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-[#1A1A1A]">Digital E-Sign Acceptance</h3>
              <p className="text-xs text-[#6B6B6B]">Quote: {quote.quoteNumber} (v{quote.version || 1})</p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="p-1 rounded-lg text-slate-400 hover:text-slate-700">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#1A1A1A] mb-1">Signer Name *</label>
              <input
                type="text"
                required
                value={signerName}
                onChange={(e) => setSignerName(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-[#ECE0D6]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#1A1A1A] mb-1">Signer Title</label>
              <input
                type="text"
                value={signerTitle}
                onChange={(e) => setSignerTitle(e.target.value)}
                placeholder="e.g. Chief Financial Officer"
                className="w-full px-3 py-2 text-xs rounded-xl border border-[#ECE0D6]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#1A1A1A] mb-1">Signer Email *</label>
            <input
              type="email"
              required
              value={signerEmail}
              onChange={(e) => setSignerEmail(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-[#ECE0D6]"
            />
          </div>

          {/* Electronic Signature Box */}
          <div>
            <label className="block text-xs font-semibold text-[#1A1A1A] mb-1">
              Type Full Legal Name for E-Signature *
            </label>
            <div className="relative">
              <input
                type="text"
                required
                value={signatureText}
                onChange={(e) => setSignatureText(e.target.value)}
                placeholder="Type your name to sign"
                className="w-full px-4 py-3 text-lg font-serif italic tracking-wide text-[#1A1A1A] bg-[#FFFBF7] rounded-xl border-2 border-dashed border-[#fed7aa] focus:outline-none focus:border-[#f97316]"
              />
            </div>
            <p className="text-[10px] text-[#6B6B6B] mt-1">
              Creates a cryptographic legal e-signature record with timestamp and tenant audit hash.
            </p>
          </div>

          {/* Legal Consent */}
          <div className="flex items-start gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs">
            <input
              type="checkbox"
              id="legalAgree"
              checked={agreed}
              onChange={(e) => setAgreed(e.target.checked)}
              className="mt-0.5 w-4 h-4 text-emerald-600 rounded border-slate-300"
            />
            <label htmlFor="legalAgree" className="text-slate-700 leading-relaxed cursor-pointer text-[11px]">
              I confirm that I have authority to legally bind the client organization to the commercial terms, pricing (${quote.grandTotal.toLocaleString()}), and SLA schedules specified in Quote {quote.quoteNumber}.
            </label>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#ECE0D6]">
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 rounded-xl text-xs font-medium border border-[#ECE0D6]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!agreed || !signatureText.trim() || eSignMutation.isPending}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white shadow-2xs disabled:opacity-50"
            >
              <Check className="w-3.5 h-3.5" />
              <span>{eSignMutation.isPending ? 'Signing...' : 'Accept & Sign Proposal'}</span>
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
};
