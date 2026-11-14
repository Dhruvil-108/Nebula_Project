import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Send, FileText, X } from 'lucide-react';
import { useSendQuoteEmail } from '../../hooks/useCrm';
import type { Quote } from '../../types/crm';

interface SendEmailModalProps {
  quote: Quote | null;
  onClose: () => void;
}

export const SendEmailModal: React.FC<SendEmailModalProps> = ({ quote, onClose }) => {
  const [recipientEmail, setRecipientEmail] = useState(quote?.contactId?.email || '');
  const [subject, setSubject] = useState(`Commercial Proposal: ${quote?.title || quote?.quoteNumber}`);
  const [message, setMessage] = useState(
    `Dear ${quote?.contactId?.fullName || 'Client'},\n\nPlease review our formal proposal ${quote?.quoteNumber} totaling $${quote?.grandTotal.toLocaleString()}. You may review the attached document and digitally e-sign for immediate acceptance.\n\nBest regards,\nNebula Commercial Team`
  );

  const sendMutation = useSendQuoteEmail();

  if (!quote) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!recipientEmail.trim()) return;

    sendMutation.mutate(
      {
        id: quote._id,
        data: {
          recipientEmail: recipientEmail.trim(),
          emailSubject: subject.trim(),
          emailBody: message.trim(),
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
            <div className="w-8 h-8 rounded-xl bg-orange-50 text-[#f97316] flex items-center justify-center">
              <Send className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-[#1A1A1A]">Send Proposal by Email</h3>
              <p className="text-xs text-[#6B6B6B]">Quote: {quote.quoteNumber}</p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="p-1 rounded-lg text-slate-400 hover:text-slate-700">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label className="block text-xs font-semibold text-[#1A1A1A] mb-1">Recipient Email *</label>
            <input
              type="email"
              required
              value={recipientEmail}
              onChange={(e) => setRecipientEmail(e.target.value)}
              placeholder="client@company.com"
              className="w-full px-3 py-2 text-xs rounded-xl border border-[#ECE0D6]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#1A1A1A] mb-1">Subject</label>
            <input
              type="text"
              required
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-[#ECE0D6]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#1A1A1A] mb-1">Message Body</label>
            <textarea
              rows={5}
              required
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-[#ECE0D6] leading-relaxed"
            />
          </div>

          <div className="p-3 rounded-xl bg-[#FBF8F4] border border-[#ECE0D6] flex items-center gap-2 text-xs text-[#6B6B6B]">
            <FileText className="w-4 h-4 text-[#f97316]" />
            <span>Commercial proposal PDF with verified e-sign link will be attached.</span>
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
              disabled={sendMutation.isPending}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl text-xs font-semibold bg-[#f97316] hover:bg-[#ea580c] text-white shadow-2xs"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{sendMutation.isPending ? 'Sending...' : 'Send Proposal'}</span>
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
};
