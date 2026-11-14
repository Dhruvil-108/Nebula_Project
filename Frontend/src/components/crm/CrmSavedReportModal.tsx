import ThemedSelect from '../ui/ThemedSelect';
import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FileSpreadsheet,
  Plus,
  Play,
  Trash2,
  X,
  Loader2,
  Calendar,
  Star,
  Users,
  CheckCircle2,
  Clock,
  Sparkles,
} from 'lucide-react';
import {
  useCrmSavedReports,
  useCreateSavedReport,
  useDeleteSavedReport,
  useRunSavedReport,
} from '../../hooks/useCrm';
import type { CrmSavedReport, CrmReportType } from '../../types/crm';

interface CrmSavedReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentFilters?: Record<string, any>;
  onRunReportResult?: (report: CrmSavedReport, result: any) => void;
}

export const CrmSavedReportModal: React.FC<CrmSavedReportModalProps> = ({
  isOpen,
  onClose,
  currentFilters = {},
  onRunReportResult,
}) => {
  const { data: reports = [], isLoading } = useCrmSavedReports();
  const createMutation = useCreateSavedReport();
  const deleteMutation = useDeleteSavedReport();
  const runMutation = useRunSavedReport();

  const [activeTab, setActiveTab] = useState<'list' | 'create'>('list');

  // Form State
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [reportType, setReportType] = useState<CrmReportType>('forecast');
  const [frequency, setFrequency] = useState<'on_demand' | 'daily' | 'weekly' | 'monthly'>('weekly');
  const [recipientsInput, setRecipientsInput] = useState('');
  const [isFavorite, setIsFavorite] = useState(false);

  if (!isOpen) return null;

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    const recipients = recipientsInput
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter((s) => s.includes('@'));

    createMutation.mutate(
      {
        name: name.trim(),
        description: description.trim(),
        reportType,
        frequency,
        recipients,
        isFavorite,
        filters: currentFilters,
      },
      {
        onSuccess: () => {
          setActiveTab('list');
          setName('');
          setDescription('');
          setRecipientsInput('');
        },
      }
    );
  };

  const handleRun = (report: CrmSavedReport) => {
    runMutation.mutate(report._id, {
      onSuccess: (data) => {
        if (onRunReportResult) {
          onRunReportResult(report, data.result);
        }
        onClose();
      },
    });
  };

  const REPORT_TYPE_LABELS: Record<CrmReportType, { label: string; color: string }> = {
    forecast: { label: 'Weighted Forecast', color: 'bg-orange-100 text-orange-800 border-orange-200' },
    quota_attainment: { label: 'Quota vs Attainment', color: 'bg-blue-100 text-blue-800 border-blue-200' },
    funnel_velocity: { label: 'Funnel & Velocity', color: 'bg-purple-100 text-purple-800 border-purple-200' },
    win_loss: { label: 'Win / Loss Analytics', color: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
    leaderboard: { label: 'Rep Leaderboard', color: 'bg-amber-100 text-amber-800 border-amber-200' },
    deals_custom: { label: 'Custom Pipeline', color: 'bg-slate-100 text-slate-800 border-slate-200' },
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 10 }}
          className="relative w-full max-w-3xl max-h-[85vh] bg-white rounded-2xl border border-[#ECE0D6] shadow-2xl flex flex-col overflow-hidden"
        >
          {/* Header */}
          <div className="p-5 border-b border-[#ECE0D6] flex items-center justify-between bg-gradient-to-r from-orange-50/50 to-white">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-orange-500/10 border border-orange-500/20 flex items-center justify-center text-orange-600">
                <FileSpreadsheet className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-[#111827]">Saved Analytics Reports</h3>
                <p className="text-xs text-[#64748b]">
                  Save custom filter presets, schedule weekly report runs, and execute instant exports.
                </p>
              </div>
            </div>

            <button
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Tab Navigation */}
          <div className="px-6 pt-3 flex items-center gap-3 border-b border-slate-100">
            <button
              type="button"
              onClick={() => setActiveTab('list')}
              className={`pb-3 text-xs font-bold transition-all relative ${
                activeTab === 'list' ? 'text-orange-600' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Report Library ({reports.length})
              {activeTab === 'list' && (
                <motion.div
                  layoutId="savedReportTab"
                  className="absolute bottom-0 left-0 right-0 h-0.5 bg-orange-500"
                />
              )}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('create')}
              className={`pb-3 text-xs font-bold transition-all relative flex items-center gap-1.5 ${
                activeTab === 'create' ? 'text-orange-600' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <Plus className="w-3.5 h-3.5" />
              Save Current View as Report
              {activeTab === 'create' && (
                <motion.div
                  layoutId="savedReportTab"
                  className="absolute bottom-0 left-0 right-0 h-0.5 bg-orange-500"
                />
              )}
            </button>
          </div>

          {/* Body Content */}
          <div className="flex-1 overflow-y-auto p-6">
            {activeTab === 'list' ? (
              isLoading ? (
                <div className="h-60 flex flex-col items-center justify-center space-y-2 text-slate-400">
                  <Loader2 className="w-6 h-6 animate-spin text-orange-500" />
                  <span className="text-xs">Loading report presets...</span>
                </div>
              ) : reports.length === 0 ? (
                <div className="text-center py-12 space-y-3">
                  <div className="w-12 h-12 rounded-2xl bg-orange-50 border border-orange-200 text-orange-600 mx-auto flex items-center justify-center">
                    <Sparkles className="w-6 h-6" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-slate-800">No saved reports yet</h4>
                    <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1">
                      Configure your preferred forecast, quota, or velocity filters and click "Save Current View as Report".
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('create')}
                    className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-orange-500 hover:bg-orange-600 transition-colors inline-flex items-center gap-1.5"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Create First Saved Report
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {reports.map((r) => {
                    const badge = REPORT_TYPE_LABELS[r.reportType] || { label: r.reportType, color: 'bg-slate-100 text-slate-800' };
                    return (
                      <div
                        key={r._id}
                        className="p-4 rounded-xl border border-[#ECE0D6] bg-white hover:border-orange-300 hover:shadow-xs transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <h4 className="text-sm font-bold text-[#111827]">{r.name}</h4>
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${badge.color}`}>
                              {badge.label}
                            </span>
                            {r.isFavorite && <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />}
                          </div>
                          {r.description && <p className="text-xs text-slate-500">{r.description}</p>}
                          <div className="flex items-center gap-4 text-[11px] text-slate-400">
                            <span className="flex items-center gap-1">
                              <Calendar className="w-3 h-3" />
                              Frequency: <strong className="text-slate-600 capitalize">{r.frequency}</strong>
                            </span>
                            {r.lastRunAt && (
                              <span className="flex items-center gap-1">
                                <Clock className="w-3 h-3" />
                                Last run: {new Date(r.lastRunAt).toLocaleDateString()}
                              </span>
                            )}
                            {r.createdBy && <span>By {r.createdBy.fullName}</span>}
                          </div>
                        </div>

                        <div className="flex items-center gap-2 self-end sm:self-center">
                          <button
                            type="button"
                            onClick={() => handleRun(r)}
                            disabled={runMutation.isPending}
                            className="px-3.5 py-1.5 rounded-xl text-xs font-bold text-white bg-orange-500 hover:bg-orange-600 shadow-xs transition-colors flex items-center gap-1.5"
                          >
                            <Play className="w-3 h-3 fill-current" />
                            Run Now
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteMutation.mutate(r._id)}
                            className="p-2 rounded-xl text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )
            ) : (
              <form onSubmit={handleCreate} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Report Name *</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Q1 Enterprise Forecast & Velocity"
                    className="w-full px-3.5 py-2 rounded-xl border border-[#ECE0D6] text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Description</label>
                  <input
                    type="text"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Brief purpose of this saved analytical view"
                    className="w-full px-3.5 py-2 rounded-xl border border-[#ECE0D6] text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Analytics Scope</label>
                    <ThemedSelect
                      value={reportType}
                      onChange={(e) => setReportType(e.target.value as CrmReportType)}
                      className="w-full px-3.5 py-2 rounded-xl border border-[#ECE0D6] text-xs text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
                    >
                      <option value="forecast">Weighted Forecast</option>
                      <option value="quota_attainment">Quota vs Attainment</option>
                      <option value="funnel_velocity">Funnel & Stage Velocity</option>
                      <option value="win_loss">Win / Loss Analysis</option>
                      <option value="leaderboard">Sales Leaderboard</option>
                      <option value="deals_custom">Custom Deal Pipeline</option>
                    </ThemedSelect>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Execution Schedule</label>
                    <ThemedSelect
                      value={frequency}
                      onChange={(e) => setFrequency(e.target.value as any)}
                      className="w-full px-3.5 py-2 rounded-xl border border-[#ECE0D6] text-xs text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
                    >
                      <option value="on_demand">On Demand Only</option>
                      <option value="daily">Daily Snapshot</option>
                      <option value="weekly">Weekly Digest</option>
                      <option value="monthly">Monthly Summary</option>
                    </ThemedSelect>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Scheduled Email Recipients (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={recipientsInput}
                    onChange={(e) => setRecipientsInput(e.target.value)}
                    placeholder="sales-leader@company.com, vp-sales@company.com"
                    className="w-full px-3.5 py-2 rounded-xl border border-[#ECE0D6] text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
                  />
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <input
                    type="checkbox"
                    id="favCheck"
                    checked={isFavorite}
                    onChange={(e) => setIsFavorite(e.target.checked)}
                    className="w-4 h-4 rounded text-orange-500 focus:ring-orange-400"
                  />
                  <label htmlFor="favCheck" className="text-xs font-medium text-slate-700 cursor-pointer">
                    Pin as Favorite Report on CRM Analytics Dashboard
                  </label>
                </div>

                <div className="p-3 rounded-xl bg-orange-50 border border-orange-200 text-xs text-orange-800">
                  Current dashboard filter criteria (period, team, rep) will be automatically encapsulated into this preset.
                </div>

                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setActiveTab('list')}
                    className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={createMutation.isPending}
                    className="px-5 py-2 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-orange-500 to-amber-600 hover:from-orange-600 hover:to-amber-700 shadow-md shadow-orange-500/20 transition-all flex items-center gap-1.5"
                  >
                    {createMutation.isPending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                    Save Report Configuration
                  </button>
                </div>
              </form>
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};

