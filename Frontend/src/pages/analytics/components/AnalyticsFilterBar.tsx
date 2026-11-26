import ThemedSelect from '../../../components/ui/ThemedSelect';
import React from 'react';
import {
  Globe,
  Building2,
  User,
  Calendar,
  FileSpreadsheet,
  FileText,
  Sparkles,
  RefreshCw,
} from 'lucide-react';

interface AnalyticsFilterBarProps {
  scope: 'tenant' | 'company' | 'user';
  onScopeChange: (scope: 'tenant' | 'company' | 'user') => void;
  datePreset: string;
  onDatePresetChange: (preset: string) => void;
  activeTab: string;
  onExportCsv: () => void;
  onExportPdf: () => void;
  onOpenAiSummary: () => void;
  onRefresh: () => void;
  isLoading?: boolean;
}

export const AnalyticsFilterBar: React.FC<AnalyticsFilterBarProps> = ({
  scope,
  onScopeChange,
  datePreset,
  onDatePresetChange,
  activeTab,
  onExportCsv,
  onExportPdf,
  onOpenAiSummary,
  onRefresh,
  isLoading = false,
}) => {
  return (
    <div className="bg-white border border-slate-200/90 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4 shadow-xs">
      {/* Left: Scope Selection Pills */}
      <div className="flex items-center gap-1.5 bg-slate-100/80 border border-slate-200/60 p-1 rounded-xl">
        <button
          type="button"
          onClick={() => onScopeChange('tenant')}
          style={scope === 'tenant' ? { backgroundColor: '#f0512f', color: '#ffffff' } : undefined}
          className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
            scope === 'tenant'
              ? 'shadow-xs text-white'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
          }`}
        >
          <Globe className="w-3.5 h-3.5" />
          <span>Tenant Scope</span>
        </button>

        <button
          type="button"
          onClick={() => onScopeChange('company')}
          style={scope === 'company' ? { backgroundColor: '#f0512f', color: '#ffffff' } : undefined}
          className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
            scope === 'company'
              ? 'shadow-xs text-white'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
          }`}
        >
          <Building2 className="w-3.5 h-3.5" />
          <span>Company / Branch</span>
        </button>

        <button
          type="button"
          onClick={() => onScopeChange('user')}
          style={scope === 'user' ? { backgroundColor: '#f0512f', color: '#ffffff' } : undefined}
          className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
            scope === 'user'
              ? 'shadow-xs text-white'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
          }`}
        >
          <User className="w-3.5 h-3.5" />
          <span>My Performance</span>
        </button>
      </div>

      {/* Center: Date Presets */}
      <div className="flex items-center gap-2">
        <div className="flex items-center gap-1.5 text-xs text-slate-600 bg-slate-50 border border-slate-200/80 px-3 py-1.5 rounded-xl shadow-2xs">
          <Calendar className="w-3.5 h-3.5 text-[#ea580c]" />
          <ThemedSelect
            value={datePreset}
            onChange={(e) => onDatePresetChange(e.target.value)}
            className="bg-transparent border-none text-slate-800 text-xs font-semibold focus:outline-none cursor-pointer pr-1"
          >
            <option value="7d" className="bg-white text-slate-800">Last 7 Days</option>
            <option value="30d" className="bg-white text-slate-800">Last 30 Days</option>
            <option value="90d" className="bg-white text-slate-800">This Quarter (90 Days)</option>
            <option value="ytd" className="bg-white text-slate-800">Year to Date (YTD)</option>
            <option value="all" className="bg-white text-slate-800">All Time (Comprehensive)</option>
          </ThemedSelect>
        </div>

        <button
          type="button"
          onClick={onRefresh}
          disabled={isLoading}
          title="Refresh Data"
          className="p-2 text-slate-500 hover:text-slate-800 bg-slate-50 border border-slate-200/80 hover:bg-slate-100 rounded-xl transition-all cursor-pointer shadow-2xs"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin text-[#ea580c]' : ''}`} />
        </button>
      </div>

      {/* Right: Actions (AI Digest & Exports) */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onOpenAiSummary}
          style={{ backgroundColor: '#f0512f', color: '#ffffff' }}
          className="flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold hover:opacity-90 active:scale-[0.98] transition-all cursor-pointer shadow-xs"
        >
          <Sparkles className="w-3.5 h-3.5 text-amber-200 animate-pulse" />
          <span style={{ color: '#ffffff' }}>AI Executive Brief</span>
        </button>

        <button
          type="button"
          onClick={onExportCsv}
          className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200/80 transition-all cursor-pointer shadow-2xs"
          title="Export current tab as CSV"
        >
          <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
          <span>CSV</span>
        </button>

        <button
          type="button"
          onClick={onExportPdf}
          className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200/80 transition-all cursor-pointer shadow-2xs"
          title="Download PDF report"
        >
          <FileText className="w-3.5 h-3.5 text-rose-600" />
          <span>PDF Report</span>
        </button>
      </div>
    </div>
  );
};
