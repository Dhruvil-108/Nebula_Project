import React from 'react';
import { clsx } from 'clsx';
import { CRM_STATUS_LABELS, type CrmStatus, type PipelineStage, type CommercialStatus, type LeadStatus } from '../../types/crm';

// Universal status → color mapping (preserving exact theme tokens & palette family)
const STATUS_PILL_STYLES: Record<string, string> = {
  // Pipeline Stages
  new: 'bg-[#fff7ed] text-[#6B6B6B] border-[#ECE0D6]',
  contacted: 'bg-[#3B82F6]/10 text-[#3B82F6] border-[#3B82F6]/25',
  qualified: 'bg-[#fff7ed] text-[#f97316] border-[#fed7aa]',
  proposal: 'bg-[#f97316] text-white border-[#c2410c]',
  negotiation: 'bg-[#B45309]/10 text-[#B45309] border-[#B45309]/25',
  won: 'bg-[#16A34A]/10 text-[#16A34A] border-[#16A34A]/25',
  lost: 'bg-[#DC2626]/10 text-[#DC2626] border-[#DC2626]/25',

  // Lead Lifecycle Variants
  converted: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  disqualified: 'bg-rose-50 text-rose-700 border-rose-200',

  // Semantic Commercial & Workflow Status Variants
  draft: 'bg-slate-100 text-slate-700 border-slate-200',
  pending_approval: 'bg-amber-50 text-amber-700 border-amber-200',
  sent: 'bg-blue-50 text-blue-700 border-blue-200',
  accepted: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  rejected: 'bg-rose-50 text-rose-700 border-rose-200',
  overdue: 'bg-purple-50 text-purple-700 border-purple-200',
  paid: 'bg-emerald-100 text-emerald-800 border-emerald-300',
};

const STATUS_DOT_STYLES: Record<string, string> = {
  // Pipeline Stages
  new: 'bg-[#6B6B6B]',
  contacted: 'bg-[#3B82F6]',
  qualified: 'bg-[#f97316]',
  proposal: 'bg-white',
  negotiation: 'bg-[#B45309]',
  won: 'bg-[#16A34A]',
  lost: 'bg-[#DC2626]',

  // Lead Lifecycle Variants
  converted: 'bg-emerald-500',
  disqualified: 'bg-rose-500',

  // Commercial Variants
  draft: 'bg-slate-400',
  pending_approval: 'bg-amber-500',
  sent: 'bg-blue-500',
  accepted: 'bg-emerald-500',
  rejected: 'bg-rose-500',
  overdue: 'bg-purple-500',
  paid: 'bg-emerald-600',
};

interface StagePillProps {
  /** Supports pipeline stages, lead statuses, and commercial status variants */
  stage?: PipelineStage | LeadStatus | CrmStatus | string;
  status?: CommercialStatus | LeadStatus | CrmStatus | string;
  className?: string;
}

export const StagePill: React.FC<StagePillProps> = ({ stage, status, className = '' }) => {
  const currentKey = (status || stage || 'new') as string;
  const pillStyle = STATUS_PILL_STYLES[currentKey] || 'bg-slate-100 text-slate-700 border-slate-200';
  const dotStyle = STATUS_DOT_STYLES[currentKey] || 'bg-slate-400';
  const label = CRM_STATUS_LABELS[currentKey] || String(currentKey).replace(/_/g, ' ');

  return (
    <span
      className={clsx(
        'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border whitespace-nowrap capitalize',
        pillStyle,
        className
      )}
    >
      <span className={clsx('w-1.5 h-1.5 rounded-full', dotStyle)} />
      {label}
    </span>
  );
};
