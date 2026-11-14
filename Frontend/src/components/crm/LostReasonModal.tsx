import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertCircle, X, ShieldAlert } from 'lucide-react';
import { useCrmSettings } from '../../hooks/useCrm';
import { FloatingDropdown } from '../ui/FloatingDropdown';

interface LostReasonModalProps {
  isOpen: boolean;
  dealName?: string;
  onClose: () => void;
  onConfirm: (data: { lostReason: string; competitor: string }) => void;
  isSubmitting?: boolean;
}

export const LostReasonModal: React.FC<LostReasonModalProps> = ({
  isOpen,
  dealName = 'Deal',
  onClose,
  onConfirm,
  isSubmitting = false,
}) => {
  const { data: settings } = useCrmSettings();
  const defaultReasons = settings?.dealLossReasons || [
    'Price / Budget Constraints',
    'Chose Competitor',
    'Lost Momentum / No Decision',
    'Missing Product Features',
    'Timing / Project Postponed',
  ];

  const [lostReason, setLostReason] = useState(defaultReasons[0] || 'Chose Competitor');
  const [competitor, setCompetitor] = useState('');
  const [customReason, setCustomReason] = useState('');
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const finalReason = lostReason === 'Other' ? customReason.trim() : lostReason.trim();
    if (!finalReason) {
      setError('Please provide a lost reason.');
      return;
    }
    if (!competitor.trim()) {
      setError('Please specify the competitor or winning alternative.');
      return;
    }
    setError('');
    onConfirm({ lostReason: finalReason, competitor: competitor.trim() });
  };

  const inputCls =
    'w-full rounded-lg border border-[#ECE0D6] bg-white px-3 py-2 text-sm text-[#1A1A1A] placeholder:text-[#9B9B9B] focus:outline-none focus:ring-2 focus:ring-[#f97316]/25 focus:border-[#f97316] transition-all';

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-black/40 backdrop-blur-xs"
          onClick={onClose}
        />
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 15 }}
          className="relative z-10 w-full max-w-md rounded-2xl bg-white border border-[#ECE0D6] shadow-2xl overflow-hidden"
        >
          <div className="flex items-center justify-between px-6 py-4 border-b border-[#ECE0D6] bg-[#FBF8F4]">
            <div className="flex items-center gap-2">
              <span className="p-1.5 rounded-lg bg-rose-50 text-rose-600 border border-rose-100">
                <ShieldAlert className="w-4 h-4" />
              </span>
              <div>
                <h3 className="text-sm font-semibold text-[#1A1A1A]">Mark Deal as Lost</h3>
                <p className="text-xs text-[#6B6B6B] truncate max-w-[280px]">{dealName}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-[#6B6B6B] hover:bg-[#fff7ed] transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="p-6 space-y-4">
            <p className="text-xs text-[#6B6B6B] leading-relaxed">
              To record sales intelligence and improve future deal velocity, please specify the primary loss reason and winning competitor.
            </p>

            {error && (
              <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-center gap-2">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div>
              <FloatingDropdown
                label="Primary Loss Reason"
                value={lostReason}
                onChange={(val) => setLostReason(val)}
                options={[
                  ...defaultReasons.map((r) => ({ value: r, label: r })),
                  { value: 'Other', label: 'Other (specify below)' },
                ]}
              />
            </div>

            {lostReason === 'Other' && (
              <div>
                <label className="block text-xs font-medium text-[#6B6B6B] mb-1">
                  Specify Reason <span className="text-[#DC2626]">*</span>
                </label>
                <input
                  required
                  type="text"
                  value={customReason}
                  onChange={(e) => setCustomReason(e.target.value)}
                  className={inputCls}
                  placeholder="e.g. Budget reallocated to hiring"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-[#6B6B6B] mb-1">
                Competitor / Alternative <span className="text-[#DC2626]">*</span>
              </label>
              <input
                required
                type="text"
                value={competitor}
                onChange={(e) => setCompetitor(e.target.value)}
                className={inputCls}
                placeholder="e.g. Acme Corp, In-House, or None"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-[#ECE0D6]">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-lg text-xs font-semibold text-[#6B6B6B] hover:text-[#1A1A1A] border border-[#ECE0D6] hover:bg-[#fff7ed] transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white transition-colors disabled:opacity-50"
              >
                Confirm Move to Lost
              </button>
            </div>
          </form>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
