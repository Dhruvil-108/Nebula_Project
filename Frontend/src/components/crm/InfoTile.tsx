import React from 'react';

/** Small label/value tile used inside CRM detail drawers */
export const InfoTile: React.FC<{ icon: React.ReactNode; label: string; value: string }> = ({
  icon,
  label,
  value,
}) => (
  <div className="min-w-0 h-full rounded-xl border border-slate-200/90 bg-slate-50/60 p-3 hover:bg-slate-50 transition-colors">
    <p className="flex min-w-0 items-center gap-1.5 text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
      <span className="flex-shrink-0 text-orange-600">{icon}</span>
      {label}
    </p>
    <p className="min-w-0 text-xs font-semibold text-slate-900 break-words">{value}</p>
  </div>
);
