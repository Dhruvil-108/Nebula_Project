import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  TrendingUp,
  Target,
  GitCommit,
  PieChart as PieIcon,
  Award,
  Download,
  Mail,
  FileSpreadsheet,
  Calendar,
  Users,
  Building2,
  Clock,
  Sparkles,
  ArrowUpRight,
  ArrowDownRight,
  ShieldAlert,
  ChevronDown,
  Layers,
  Percent,
  CheckCircle2,
  RefreshCw,
  Zap,
} from 'lucide-react';
import {
  ResponsiveContainer,
  ComposedChart,
  BarChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import {
  useCrmForecast,
  useCrmQuotaAttainment,
  useCrmFunnelVelocity,
  useCrmWinLoss,
  useCrmLeaderboard,
  useSalesTeams,
  useForecastNarrative,
  useSubmitInsightFeedback,
} from '../../hooks/useCrm';
import { crmApi } from '../../lib/crmApi';
import { FloatingDropdown } from '../../components/ui/FloatingDropdown';
import { CrmWeeklyDigestModal } from '../../components/crm/CrmWeeklyDigestModal';
import { CrmSavedReportModal } from '../../components/crm/CrmSavedReportModal';
import { AiSuggestionBadge } from '../../components/crm/AiSuggestionBadge';
import type { CrmSavedReport } from '../../types/crm';

// Nebula Light 2.0 Theme Color Tokens
const THEME = {
  orange: '#f97316',
  orangeLight: '#fb923c',
  orangePale: '#ffedd5',
  amber: '#f59e0b',
  emerald: '#10b981',
  indigo: '#6366f1',
  blue: '#3b82f6',
  rose: '#ef4444',
  purple: '#8b5cf6',
  slate: '#64748b',
  slateLight: '#e2e8f0',
};

const PIE_COLORS = [THEME.emerald, THEME.rose, THEME.amber, THEME.indigo, THEME.purple, THEME.orange];

export const CrmAnalyticsPage: React.FC = () => {
  // ── Filters State ──
  const [period, setPeriod] = useState<string>('this_month');
  const [selectedTeamId, setSelectedTeamId] = useState<string>('');
  const [selectedRepId, setSelectedRepId] = useState<string>('');
  const [activeTab, setActiveTab] = useState<'forecast' | 'quota' | 'funnel' | 'win_loss' | 'leaderboard'>('forecast');

  // Modals state
  const [showDigestModal, setShowDigestModal] = useState(false);
  const [showSavedReportsModal, setShowSavedReportsModal] = useState(false);
  const [showExportMenu, setShowExportMenu] = useState(false);

  // Query parameters memoized
  const queryParams = useMemo(() => {
    const params: Record<string, any> = { period };
    if (selectedTeamId) params.salesTeamId = selectedTeamId;
    if (selectedRepId) params.salesperson = selectedRepId;
    return params;
  }, [period, selectedTeamId, selectedRepId]);

  // ── Data Queries ──
  const { data: salesTeams = [] } = useSalesTeams();
  const { data: forecastData, isLoading: isLoadingForecast, refetch: refetchForecast } = useCrmForecast(queryParams);
  const { data: forecastNarrative, refetch: refetchNarrative } = useForecastNarrative(period);
  const feedbackMutation = useSubmitInsightFeedback();
  const { data: quotaData, isLoading: isLoadingQuota, refetch: refetchQuota } = useCrmQuotaAttainment(queryParams);
  const { data: funnelData, isLoading: isLoadingFunnel, refetch: refetchFunnel } = useCrmFunnelVelocity(queryParams);
  const { data: winLossData, isLoading: isLoadingWinLoss, refetch: refetchWinLoss } = useCrmWinLoss(queryParams);
  const { data: leaderboardData = [], isLoading: isLoadingLeaderboard, refetch: refetchLeaderboard } = useCrmLeaderboard(queryParams);

  const handleRefreshAll = () => {
    refetchForecast();
    refetchQuota();
    refetchFunnel();
    refetchWinLoss();
    refetchLeaderboard();
  };

  const handleExportCsv = (type: string) => {
    crmApi.downloadAnalyticsCsv(type, queryParams);
    setShowExportMenu(false);
  };

  // Top KPI calculations
  const weightedPipeline = forecastData?.summary?.totalWeightedPipeline || 0;
  const rawPipeline = forecastData?.summary?.totalPipelineAmount || 0;
  const weightedPct = rawPipeline > 0 ? Math.round((weightedPipeline / rawPipeline) * 100) : 0;

  const quotaAchievedPct = quotaData?.summary?.overallAttainmentPercent || 0;
  const repsOnTrack = quotaData?.summary?.repsOnTrackCount || 0;
  const totalReps = quotaData?.summary?.totalRepsCount || 0;

  const winRate = winLossData?.summary?.winRate || 0;
  const wonCount = winLossData?.summary?.wonCount || 0;
  const lostCount = winLossData?.summary?.lostCount || 0;

  const avgCycleDays = funnelData?.summary?.avgSalesCycleDays || 0;
  const bottleneck = funnelData?.summary?.bottleneckStage || 'qualification';

  return (
    <div className="crm-page p-6 md:p-8 space-y-6 max-w-[1600px] mx-auto font-sans">
      {/* ── Page Header ── */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="flex flex-col lg:flex-row lg:items-center justify-between gap-4"
      >
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-extrabold text-[#111827] tracking-tight">
              CRM Sales Analytics & Revenue Intelligence
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-orange-100 text-orange-800 border border-orange-200">
              Phase 6
            </span>
          </div>
          <p className="text-xs text-[#64748b] mt-0.5">
            Weighted pipeline forecast, quota attainment tracking, stage velocity from historical logs, and sales leaderboard.
          </p>
        </div>

        {/* Global Action Buttons */}
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleRefreshAll}
            className="p-2 rounded-xl text-slate-500 bg-white border border-[#ECE0D6] hover:bg-slate-50 shadow-2xs transition-colors"
            title="Refresh All Analytics"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={() => setShowSavedReportsModal(true)}
            className="px-3.5 py-2 rounded-xl text-xs font-bold text-slate-700 bg-white border border-[#ECE0D6] hover:bg-slate-50 shadow-2xs transition-colors flex items-center gap-1.5"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-orange-600" />
            Saved Reports
          </button>

          <button
            type="button"
            onClick={() => setShowDigestModal(true)}
            className="px-3.5 py-2 rounded-xl text-xs font-bold text-slate-700 bg-white border border-[#ECE0D6] hover:bg-slate-50 shadow-2xs transition-colors flex items-center gap-1.5"
          >
            <Mail className="w-3.5 h-3.5 text-orange-600" />
            Weekly Digest
          </button>

          {/* CSV Export Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowExportMenu(!showExportMenu)}
              className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-orange-500 to-amber-600 hover:from-orange-600 hover:to-amber-700 shadow-md shadow-orange-500/20 transition-all flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              Export CSV
              <ChevronDown className="w-3 h-3 ml-0.5" />
            </button>

            {showExportMenu && (
              <div className="absolute right-0 mt-2 w-48 rounded-xl bg-white border border-[#ECE0D6] shadow-xl py-1.5 z-30 space-y-0.5">
                <button
                  type="button"
                  onClick={() => handleExportCsv('forecast')}
                  className="w-full text-left px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-orange-50 hover:text-orange-700 transition-colors"
                >
                  Weighted Forecast CSV
                </button>
                <button
                  type="button"
                  onClick={() => handleExportCsv('quota')}
                  className="w-full text-left px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-orange-50 hover:text-orange-700 transition-colors"
                >
                  Quota vs Attainment CSV
                </button>
                <button
                  type="button"
                  onClick={() => handleExportCsv('funnel')}
                  className="w-full text-left px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-orange-50 hover:text-orange-700 transition-colors"
                >
                  Funnel & Stage Velocity CSV
                </button>
                <button
                  type="button"
                  onClick={() => handleExportCsv('win_loss')}
                  className="w-full text-left px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-orange-50 hover:text-orange-700 transition-colors"
                >
                  Win / Loss Analytics CSV
                </button>
                <button
                  type="button"
                  onClick={() => handleExportCsv('leaderboard')}
                  className="w-full text-left px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-orange-50 hover:text-orange-700 transition-colors"
                >
                  Rep Leaderboard CSV
                </button>
              </div>
            )}
          </div>
        </div>
      </motion.div>

      {/* ── Filters Toolbar ── */}
      <div className="p-3.5 rounded-2xl border border-[#ECE0D6] bg-white shadow-2xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-600 pl-1">
            <Calendar className="w-3.5 h-3.5 text-orange-500" />
            Period:
          </div>
          <FloatingDropdown
            value={period}
            onChange={setPeriod}
            options={[
              { value: 'this_month', label: 'This Month (Current UTC)' },
              { value: 'this_quarter', label: 'This Quarter' },
              { value: 'this_year', label: 'This Fiscal Year' },
              { value: 'this_week', label: 'Past 7 Days' },
              { value: 'all', label: 'All Time History' },
            ]}
            size="sm"
            fullWidth={false}
          />

          {salesTeams.length > 0 && (
            <>
              <div className="h-4 w-px bg-slate-200 mx-1 hidden sm:block" />
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-600">
                <Users className="w-3.5 h-3.5 text-orange-500" />
                Team:
              </div>
              <FloatingDropdown
                value={selectedTeamId}
                onChange={setSelectedTeamId}
                options={[
                  { value: '', label: 'All Sales Teams' },
                  ...salesTeams.map((t) => ({ value: t._id, label: t.name })),
                ]}
                size="sm"
                fullWidth={false}
              />
            </>
          )}

          {leaderboardData.length > 0 && (
            <>
              <div className="h-4 w-px bg-slate-200 mx-1 hidden sm:block" />
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-600">
                Rep:
              </div>
              <FloatingDropdown
                value={selectedRepId}
                onChange={setSelectedRepId}
                options={[
                  { value: '', label: 'All Sales Reps' },
                  ...leaderboardData.map((r) => ({ value: r.userId, label: r.fullName })),
                ]}
                size="sm"
                fullWidth={false}
              />
            </>
          )}
        </div>

        {(selectedTeamId || selectedRepId || period !== 'this_month') && (
          <button
            type="button"
            onClick={() => {
              setPeriod('this_month');
              setSelectedTeamId('');
              setSelectedRepId('');
            }}
            className="text-xs font-semibold text-orange-600 hover:underline"
          >
            Reset Filters
          </button>
        )}
      </div>

      {/* ── Top Executive KPI Stat Cards ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Weighted Pipeline */}
        <div className="p-5 rounded-2xl border border-[#ECE0D6] bg-white shadow-2xs space-y-2">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Weighted Pipeline</span>
            <div className="w-8 h-8 rounded-xl bg-orange-50 flex items-center justify-center text-orange-600">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-extrabold text-[#111827]">
            ${weightedPipeline.toLocaleString()}
          </div>
          <div className="flex items-center justify-between text-xs text-slate-500 pt-1 border-t border-slate-100">
            <span>Raw: ${rawPipeline.toLocaleString()}</span>
            <span className="font-semibold text-orange-600">{weightedPct}% probability weight</span>
          </div>
        </div>

        {/* Quota Attainment */}
        <div className="p-5 rounded-2xl border border-[#ECE0D6] bg-white shadow-2xs space-y-2">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Quota Attainment</span>
            <div className="w-8 h-8 rounded-xl bg-blue-50 flex items-center justify-center text-blue-600">
              <Target className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-extrabold text-[#111827]">
            {quotaAchievedPct}%
          </div>
          <div className="flex items-center justify-between text-xs text-slate-500 pt-1 border-t border-slate-100">
            <span>{repsOnTrack} of {totalReps} reps on track</span>
            <span className={`font-semibold ${quotaAchievedPct >= 100 ? 'text-emerald-600' : 'text-slate-600'}`}>
              ${(quotaData?.summary?.totalAchieved || 0).toLocaleString()} won
            </span>
          </div>
        </div>

        {/* Win Rate */}
        <div className="p-5 rounded-2xl border border-[#ECE0D6] bg-white shadow-2xs space-y-2">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Deal Win Rate</span>
            <div className="w-8 h-8 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-600">
              <Percent className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-extrabold text-[#111827]">
            {winRate}%
          </div>
          <div className="flex items-center justify-between text-xs text-slate-500 pt-1 border-t border-slate-100">
            <span className="text-emerald-600 font-semibold">{wonCount} won</span>
            <span className="text-rose-600 font-semibold">{lostCount} lost</span>
          </div>
        </div>

        {/* Average Sales Cycle & Bottleneck */}
        <div className="p-5 rounded-2xl border border-[#ECE0D6] bg-white shadow-2xs space-y-2">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Sales Velocity</span>
            <div className="w-8 h-8 rounded-xl bg-purple-50 flex items-center justify-center text-purple-600">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-extrabold text-[#111827]">
            {avgCycleDays} <span className="text-sm font-semibold text-slate-500">days avg</span>
          </div>
          <div className="flex items-center justify-between text-xs text-slate-500 pt-1 border-t border-slate-100">
            <span>Bottleneck:</span>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 capitalize">
              {bottleneck}
            </span>
          </div>
        </div>
      </div>

      {/* ── Submodule Tabs Navigation ── */}
      <div className="border-b border-[#ECE0D6] flex items-center gap-1 overflow-x-auto pb-px">
        {[
          { key: 'forecast', label: 'Weighted Forecast', icon: <TrendingUp className="w-4 h-4" /> },
          { key: 'quota', label: 'Quota vs Attainment', icon: <Target className="w-4 h-4" /> },
          { key: 'funnel', label: 'Funnel & Velocity', icon: <Layers className="w-4 h-4" /> },
          { key: 'win_loss', label: 'Win / Loss Analytics', icon: <PieIcon className="w-4 h-4" /> },
          { key: 'leaderboard', label: 'Rep Leaderboard', icon: <Award className="w-4 h-4" /> },
        ].map((tab) => {
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key as any)}
              className={`px-4 py-2.5 rounded-t-xl text-xs font-bold transition-all flex items-center gap-2 whitespace-nowrap relative ${
                isActive
                  ? 'text-orange-600 bg-white border-t border-x border-[#ECE0D6]'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              {tab.icon}
              {tab.label}
              {isActive && (
                <motion.div
                  layoutId="activeTabPill"
                  className="absolute bottom-0 left-0 right-0 h-0.5 bg-orange-500"
                />
              )}
            </button>
          );
        })}
      </div>

      {/* ── TAB 1: WEIGHTED FORECAST ── */}
      {activeTab === 'forecast' && (
        <div className="space-y-6">
          {/* AI Executive Forecast Narrative */}
          {forecastNarrative && (
            <AiSuggestionBadge
              title={`AI Executive Forecast Narrative (${forecastNarrative.confidenceLevel.toUpperCase()} CONFIDENCE)`}
              whyExplanation={forecastNarrative.whyExplanation}
              isRulesFallback={forecastNarrative.isRulesFallback}
              onAccept={() => {
                if (forecastNarrative.insightId) {
                  feedbackMutation.mutate({
                    id: forecastNarrative.insightId,
                    feedback: { action: 'accepted' },
                  });
                }
              }}
              onDismiss={() => {
                if (forecastNarrative.insightId) {
                  feedbackMutation.mutate({
                    id: forecastNarrative.insightId,
                    feedback: { action: 'dismissed' },
                  });
                }
              }}
              acceptLabel="Accept Forecast"
            >
              <div className="my-2 p-3.5 rounded-xl bg-white border border-orange-100 space-y-3 text-xs">
                <div>
                  <h4 className="font-bold text-slate-800 text-sm">{forecastNarrative.headline}</h4>
                  <p className="text-slate-700 mt-1 leading-relaxed">{forecastNarrative.narrativeSummary}</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1 border-t border-slate-100">
                  {/* Upside Opportunities */}
                  {forecastNarrative.upsideOpportunities && forecastNarrative.upsideOpportunities.length > 0 && (
                    <div className="p-2.5 rounded-lg bg-emerald-50/70 border border-emerald-100 space-y-1">
                      <span className="font-bold text-emerald-800 text-[11px] block">Top Upside Opportunities:</span>
                      <ul className="space-y-0.5">
                        {forecastNarrative.upsideOpportunities.map((op, i) => (
                          <li key={i} className="text-[11px] text-emerald-700 flex items-start gap-1.5">
                            <span className="text-emerald-500 font-bold">•</span>
                            <span>{op}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Vulnerable Deals */}
                  {forecastNarrative.vulnerableDeals && forecastNarrative.vulnerableDeals.length > 0 && (
                    <div className="p-2.5 rounded-lg bg-rose-50/70 border border-rose-100 space-y-1">
                      <span className="font-bold text-rose-800 text-[11px] block">Vulnerable Deals at Risk:</span>
                      <ul className="space-y-0.5">
                        {forecastNarrative.vulnerableDeals.map((v, i) => (
                          <li key={i} className="text-[11px] text-rose-700 flex items-start gap-1.5">
                            <span className="text-rose-500 font-bold">•</span>
                            <span>{v}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>

                {/* Recommended Management Actions */}
                {forecastNarrative.recommendedActions && forecastNarrative.recommendedActions.length > 0 && (
                  <div className="p-2.5 rounded-lg bg-orange-50/60 border border-orange-100 space-y-1 text-xs text-orange-950">
                    <span className="font-bold text-orange-800 text-[11px] block">Recommended Interventions:</span>
                    <ul className="space-y-0.5">
                      {forecastNarrative.recommendedActions.map((act, i) => (
                        <li key={i} className="text-[11px] text-orange-900 flex items-start gap-1.5">
                          <span className="text-orange-500 font-bold">→</span>
                          <span>{act}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </AiSuggestionBadge>
          )}

          {/* Forecast Category Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 rounded-2xl border border-orange-200 bg-white shadow-xs space-y-1.5 hover:border-orange-300 transition-colors">
              <span className="text-[11px] font-extrabold uppercase text-orange-600 tracking-wider">Commit</span>
              <div className="text-xl font-black text-slate-900">
                ${(forecastData?.summary?.totalCommitAmount || 0).toLocaleString()}
              </div>
              <div className="text-xs text-slate-600 flex justify-between">
                <span>Weighted: <strong className="text-slate-800">${(forecastData?.summary?.totalWeightedCommit || 0).toLocaleString()}</strong></span>
                <span className="font-medium text-slate-500">{forecastData?.summary?.commitCount || 0} deals</span>
              </div>
            </div>

            <div className="p-4 rounded-2xl border border-amber-200 bg-white shadow-xs space-y-1.5 hover:border-amber-300 transition-colors">
              <span className="text-[11px] font-extrabold uppercase text-amber-600 tracking-wider">Best Case</span>
              <div className="text-xl font-black text-slate-900">
                ${(forecastData?.summary?.totalBestCaseAmount || 0).toLocaleString()}
              </div>
              <div className="text-xs text-slate-600 flex justify-between">
                <span>Weighted: <strong className="text-slate-800">${(forecastData?.summary?.totalWeightedBestCase || 0).toLocaleString()}</strong></span>
                <span className="font-medium text-slate-500">{forecastData?.summary?.bestCaseCount || 0} deals</span>
              </div>
            </div>

            <div className="p-4 rounded-2xl border border-slate-200 bg-white shadow-xs space-y-1.5 hover:border-slate-300 transition-colors">
              <span className="text-[11px] font-extrabold uppercase text-slate-600 tracking-wider">Total Pipeline</span>
              <div className="text-xl font-black text-slate-900">
                ${(forecastData?.summary?.totalPipelineAmount || 0).toLocaleString()}
              </div>
              <div className="text-xs text-slate-600 flex justify-between">
                <span>Weighted: <strong className="text-slate-800">${(forecastData?.summary?.totalWeightedPipeline || 0).toLocaleString()}</strong></span>
                <span className="font-medium text-slate-500">{forecastData?.summary?.pipelineCount || 0} deals</span>
              </div>
            </div>

            <div className="p-4 rounded-2xl border border-emerald-200 bg-white shadow-xs space-y-1.5 hover:border-emerald-300 transition-colors">
              <span className="text-[11px] font-extrabold uppercase text-emerald-600 tracking-wider">Closed Won (In Period)</span>
              <div className="text-xl font-black text-emerald-950">
                ${(forecastData?.summary?.closedWonAmount || 0).toLocaleString()}
              </div>
              <div className="text-xs text-slate-600 flex justify-between">
                <span>Projected: <strong className="text-emerald-700">${(forecastData?.summary?.totalProjectedRevenue || 0).toLocaleString()}</strong></span>
                <span className="font-medium text-slate-500">{forecastData?.summary?.wonCount || 0} won</span>
              </div>
            </div>
          </div>

          {/* Recharts Monthly Forecast Progression Chart */}
          <div className="p-6 rounded-2xl border border-[#ECE0D6] bg-white shadow-2xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-[#111827]">Forecast Progression by Expected Close Date</h3>
                <p className="text-xs text-[#64748b]">Monthly stacked volume for Commit, Best Case, Pipeline, and Won deals</p>
              </div>
              <div className="flex items-center gap-3 text-xs font-semibold">
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#f97316]" /> Commit
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#fb923c]" /> Best Case
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#10b981]" /> Won
                </span>
              </div>
            </div>

            <div className="h-[280px] w-full">
              {forecastData?.timeline && forecastData.timeline.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={forecastData.timeline} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                    <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748b' }} stroke="#cbd5e1" />
                    <YAxis tick={{ fontSize: 11, fill: '#64748b' }} stroke="#cbd5e1" tickFormatter={(v) => `$${v / 1000}k`} />
                    <Tooltip
                      formatter={(val: any) => [`$${Number(val).toLocaleString()}`, '']}
                      contentStyle={{ borderRadius: '12px', borderColor: '#ECE0D6', fontSize: '12px' }}
                    />
                    <Legend />
                    <Bar dataKey="commit" name="Commit" fill={THEME.orange} stackId="a" radius={[0, 0, 0, 0]} />
                    <Bar dataKey="bestCase" name="Best Case" fill={THEME.orangeLight} stackId="a" radius={[0, 0, 0, 0]} />
                    <Bar dataKey="closedWon" name="Closed Won" fill={THEME.emerald} stackId="a" radius={[4, 4, 0, 0]} />
                    <Line type="monotone" dataKey="weightedTotal" name="Weighted Forecast" stroke={THEME.indigo} strokeWidth={2.5} dot={{ r: 4 }} />
                  </ComposedChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-xs text-slate-400">
                  No scheduled deals found for the selected period.
                </div>
              )}
            </div>
          </div>

          {/* Rep and Team Forecast Tables */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* By Rep */}
            <div className="p-6 rounded-2xl border border-[#ECE0D6] bg-white shadow-2xs space-y-3">
              <h3 className="text-sm font-bold text-[#111827]">Forecast by Salesperson</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-100 text-slate-400 uppercase text-[10px]">
                      <th className="pb-2">Sales Rep</th>
                      <th className="pb-2">Deals</th>
                      <th className="pb-2">Commit</th>
                      <th className="pb-2">Pipeline</th>
                      <th className="pb-2 text-right">Weighted</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {forecastData?.byRep && forecastData.byRep.length > 0 ? (
                      forecastData.byRep.map((rep) => (
                        <tr key={rep.repId} className="hover:bg-slate-50/50">
                          <td className="py-2.5 font-bold text-slate-900">{rep.repName}</td>
                          <td className="py-2.5 text-slate-600">{rep.dealCount}</td>
                          <td className="py-2.5 text-orange-600 font-semibold">${rep.commitAmount.toLocaleString()}</td>
                          <td className="py-2.5 text-slate-600">${rep.pipelineAmount.toLocaleString()}</td>
                          <td className="py-2.5 text-right font-black text-slate-900">${rep.weightedAmount.toLocaleString()}</td>
                        </tr>
                      ))
                    ) : (
                      <tr><td colSpan={5} className="py-4 text-center text-slate-400">No rep assignments found.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* By Team */}
            <div className="p-6 rounded-2xl border border-[#ECE0D6] bg-white shadow-2xs space-y-3">
              <h3 className="text-sm font-bold text-[#111827]">Forecast by Sales Team</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-100 text-slate-400 uppercase text-[10px]">
                      <th className="pb-2">Team</th>
                      <th className="pb-2">Deals</th>
                      <th className="pb-2">Open Pipeline</th>
                      <th className="pb-2">Won Amount</th>
                      <th className="pb-2 text-right">Weighted Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {forecastData?.byTeam && forecastData.byTeam.length > 0 ? (
                      forecastData.byTeam.map((team) => (
                        <tr key={team.teamId} className="hover:bg-slate-50/50">
                          <td className="py-2.5 font-bold text-slate-900">{team.teamName}</td>
                          <td className="py-2.5 text-slate-600">{team.dealCount}</td>
                          <td className="py-2.5 text-slate-600">${team.pipelineAmount.toLocaleString()}</td>
                          <td className="py-2.5 text-emerald-600 font-semibold">${team.closedWonAmount.toLocaleString()}</td>
                          <td className="py-2.5 text-right font-black text-slate-900">${team.weightedAmount.toLocaleString()}</td>
                        </tr>
                      ))
                    ) : (
                      <tr><td colSpan={5} className="py-4 text-center text-slate-400">No teams configured yet.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── TAB 2: QUOTA VS ATTAINMENT ── */}
      {activeTab === 'quota' && (
        <div className="space-y-6">
          {/* Summary Quota Chart */}
          <div className="p-6 rounded-2xl border border-[#ECE0D6] bg-white shadow-2xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-[#111827]">Quota vs Achieved Revenue Comparison</h3>
                <p className="text-xs text-[#64748b]">Real-time quota target benchmarks vs won deal attainment</p>
              </div>
              <div className="flex items-center gap-3 text-xs">
                <span className="flex items-center gap-1.5 font-semibold text-slate-600">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#64748b]" /> Quota Target
                </span>
                <span className="flex items-center gap-1.5 font-semibold text-emerald-600">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#10b981]" /> Won Revenue
                </span>
              </div>
            </div>

            <div className="h-[260px] w-full">
              {quotaData?.repAttainment && quotaData.repAttainment.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={quotaData.repAttainment} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                    <XAxis dataKey="fullName" tick={{ fontSize: 11, fill: '#64748b' }} stroke="#cbd5e1" />
                    <YAxis tick={{ fontSize: 11, fill: '#64748b' }} stroke="#cbd5e1" tickFormatter={(v) => `$${v / 1000}k`} />
                    <Tooltip
                      formatter={(val: any) => [`$${Number(val).toLocaleString()}`, '']}
                      contentStyle={{ borderRadius: '12px', borderColor: '#ECE0D6', fontSize: '12px' }}
                    />
                    <Legend />
                    <Bar dataKey="quota" name="Target Quota" fill={THEME.slateLight} stroke={THEME.slate} radius={[4, 4, 0, 0]} />
                    <Bar dataKey="achieved" name="Achieved Won" fill={THEME.emerald} radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-xs text-slate-400">
                  No quota targets configured for this period. Create targets in CRM Targets tab.
                </div>
              )}
            </div>
          </div>

          {/* Rep Quota Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {quotaData?.repAttainment?.map((r) => {
              const statusPills: Record<string, { label: string; cls: string }> = {
                exceeded: { label: 'Exceeded Quota 🌟', cls: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
                on_track: { label: 'On Track', cls: 'bg-blue-100 text-blue-800 border-blue-200' },
                at_risk: { label: 'At Risk', cls: 'bg-amber-100 text-amber-800 border-amber-200' },
                behind: { label: 'Behind Target', cls: 'bg-rose-100 text-rose-800 border-rose-200' },
              };
              const pill = statusPills[r.status] || statusPills.behind;

              return (
                <div key={r.targetId} className="p-5 rounded-2xl border border-[#ECE0D6] bg-white shadow-2xs space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-sm font-bold text-[#111827]">{r.fullName}</h4>
                      <p className="text-[11px] text-slate-400">{r.period} • {r.email}</p>
                    </div>
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${pill.cls}`}>
                      {pill.label}
                    </span>
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-xs font-bold text-slate-800">
                      <span>Attainment</span>
                      <span>{r.attainmentPercent}%</span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          r.attainmentPercent >= 100
                            ? 'bg-emerald-500'
                            : r.attainmentPercent >= 75
                            ? 'bg-blue-500'
                            : 'bg-orange-500'
                        }`}
                        style={{ width: `${Math.min(100, r.attainmentPercent)}%` }}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100 text-xs">
                    <div>
                      <span className="text-slate-400 text-[10px] uppercase font-semibold">Quota Target</span>
                      <p className="font-extrabold text-slate-900">${r.quota.toLocaleString()}</p>
                    </div>
                    <div>
                      <span className="text-slate-400 text-[10px] uppercase font-semibold">Won Revenue</span>
                      <p className="font-extrabold text-emerald-600">${r.achieved.toLocaleString()}</p>
                    </div>
                    <div>
                      <span className="text-slate-400 text-[10px] uppercase font-semibold">Remaining Gap</span>
                      <p className="font-bold text-rose-600">${r.gap.toLocaleString()}</p>
                    </div>
                    <div>
                      <span className="text-slate-400 text-[10px] uppercase font-semibold">Commission</span>
                      <p className="font-bold text-orange-600">${r.commissionEarned.toLocaleString()}</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Team Attainment Table */}
          {quotaData?.teamAttainment && quotaData.teamAttainment.length > 0 && (
            <div className="p-6 rounded-2xl border border-[#ECE0D6] bg-white shadow-2xs space-y-3">
              <h3 className="text-sm font-bold text-[#111827]">Sales Team Attainment Rollup</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-100 text-slate-400 uppercase text-[10px]">
                      <th className="pb-2">Team Name</th>
                      <th className="pb-2">Leader</th>
                      <th className="pb-2">Reps</th>
                      <th className="pb-2">Team Quota</th>
                      <th className="pb-2">Achieved</th>
                      <th className="pb-2">Attainment %</th>
                      <th className="pb-2 text-right">Pipeline</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {quotaData.teamAttainment.map((t) => (
                      <tr key={t.teamId} className="hover:bg-slate-50/50">
                        <td className="py-2.5 font-bold text-slate-900">{t.teamName}</td>
                        <td className="py-2.5 text-slate-600">{t.leaderName}</td>
                        <td className="py-2.5 text-slate-600">{t.memberCount} members</td>
                        <td className="py-2.5 text-slate-600">${t.quota.toLocaleString()}</td>
                        <td className="py-2.5 font-semibold text-emerald-600">${t.achieved.toLocaleString()}</td>
                        <td className="py-2.5">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            t.attainmentPercent >= 100 ? 'bg-emerald-100 text-emerald-800' : 'bg-orange-100 text-orange-800'
                          }`}>
                            {t.attainmentPercent}%
                          </span>
                        </td>
                        <td className="py-2.5 text-right font-black text-slate-900">${t.openPipeline.toLocaleString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── TAB 3: FUNNEL & VELOCITY ── */}
      {activeTab === 'funnel' && (
        <div className="space-y-6">
          {/* Funnel Stage Progression Visualizer */}
          <div className="p-6 rounded-2xl border border-[#ECE0D6] bg-white shadow-2xs space-y-4">
            <div>
              <h3 className="text-sm font-bold text-[#111827]">Pipeline Funnel Conversion & Pass-Through</h3>
              <p className="text-xs text-[#64748b]">
                Progression of opportunities across all sales stages, computed from atomic StageHistory transitions.
              </p>
            </div>

            <div className="space-y-3 pt-2">
              {funnelData?.funnel?.map((f, idx) => {
                const widthPercent = Math.max(12, f.conversionFromFirst);
                return (
                  <div key={f.stage} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <span className="w-5 h-5 rounded-full bg-orange-100 text-orange-800 text-[10px] font-extrabold flex items-center justify-center">
                          {idx + 1}
                        </span>
                        <span className="font-bold text-slate-800 capitalize">{f.stage}</span>
                        <span className="text-slate-400">({f.count} deals • ${f.totalAmount.toLocaleString()})</span>
                      </div>
                      <div className="flex items-center gap-3">
                        {idx > 0 && (
                          <span className="text-[11px] text-slate-500 font-medium">
                            Step: <strong className="text-slate-800">{f.conversionFromPrevious}%</strong>
                          </span>
                        )}
                        <span className="font-extrabold text-orange-600">{f.conversionFromFirst}% of intake</span>
                      </div>
                    </div>

                    <div className="h-4 w-full rounded-xl bg-slate-100 overflow-hidden flex">
                      <div
                        className="h-full rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 transition-all duration-500"
                        style={{ width: `${widthPercent}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Stage Velocity & Bottlenecks */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Stage Dwell Time Bar Chart */}
            <div className="lg:col-span-8 p-6 rounded-2xl border border-[#ECE0D6] bg-white shadow-2xs space-y-4">
              <div>
                <h3 className="text-sm font-bold text-[#111827]">Average Dwell Time per Stage (Days)</h3>
                <p className="text-xs text-[#64748b]">Measures sales velocity and identifies pipeline friction points</p>
              </div>

              <div className="h-[240px] w-full">
                {funnelData?.stageVelocity && funnelData.stageVelocity.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={funnelData.stageVelocity} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                      <XAxis dataKey="stage" tick={{ fontSize: 11, fill: '#64748b' }} stroke="#cbd5e1" />
                      <YAxis tick={{ fontSize: 11, fill: '#64748b' }} stroke="#cbd5e1" unit="d" />
                      <Tooltip
                        formatter={(val: any) => [`${val} days`, 'Avg Duration']}
                        contentStyle={{ borderRadius: '12px', borderColor: '#ECE0D6', fontSize: '12px' }}
                      />
                      <Bar
                        dataKey="averageDays"
                        name="Average Dwell Days"
                        fill={THEME.orange}
                        radius={[6, 6, 0, 0]}
                      >
                        {funnelData.stageVelocity.map((entry, index) => (
                          <Cell
                            key={`cell-${index}`}
                            fill={entry.stage === funnelData.summary.bottleneckStage ? THEME.rose : THEME.orange}
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex items-center justify-center text-xs text-slate-400">
                    No velocity transitions recorded in stage history.
                  </div>
                )}
              </div>
            </div>

            {/* Velocity Diagnostics & Stalled Deals Alert */}
            <div className="lg:col-span-4 p-6 rounded-2xl border border-[#ECE0D6] bg-white shadow-2xs space-y-4 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <ShieldAlert className="w-5 h-5 text-rose-500" />
                  <h3 className="text-sm font-bold text-[#111827]">Pipeline Bottleneck</h3>
                </div>
                <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 space-y-1.5">
                  <span className="text-[10px] font-extrabold uppercase text-rose-800">Primary Friction Stage</span>
                  <p className="text-base font-black text-rose-950 capitalize">{bottleneck}</p>
                  <p className="text-xs text-rose-800">
                    Deals spend an average of <strong>{funnelData?.summary?.bottleneckDurationDays || 0} days</strong> stalled in this stage before advancing.
                  </p>
                </div>
              </div>

              <div className="space-y-2 pt-2 border-t border-slate-100 text-xs">
                <div className="flex justify-between text-slate-600">
                  <span>Average Sales Cycle:</span>
                  <strong className="text-slate-900">{funnelData?.summary?.avgSalesCycleDays || 0} days</strong>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Average Time to Loss:</span>
                  <strong className="text-slate-900">{funnelData?.summary?.avgTimeToLossDays || 0} days</strong>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Funnel Conversion Efficiency:</span>
                  <strong className="text-orange-600">{funnelData?.summary?.overallFunnelConversionRate || 0}%</strong>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── TAB 4: WIN / LOSS ANALYTICS ── */}
      {activeTab === 'win_loss' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Win vs Loss Donut Chart */}
            <div className="lg:col-span-4 p-6 rounded-2xl border border-[#ECE0D6] bg-white shadow-2xs space-y-4">
              <div>
                <h3 className="text-sm font-bold text-[#111827]">Win / Loss Ratio</h3>
                <p className="text-xs text-[#64748b]">Total closed opportunities outcome breakdown</p>
              </div>

              <div className="h-[200px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={[
                        { name: 'Won Deals', value: wonCount, fill: THEME.emerald },
                        { name: 'Lost Deals', value: lostCount, fill: THEME.rose },
                      ]}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={55}
                      outerRadius={80}
                      paddingAngle={4}
                    >
                      <Cell fill={THEME.emerald} />
                      <Cell fill={THEME.rose} />
                    </Pie>
                    <Tooltip
                      formatter={(val: any) => [`${val} deals`, '']}
                      contentStyle={{ borderRadius: '12px', borderColor: '#ECE0D6', fontSize: '12px' }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100 text-xs">
                <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200">
                  <span className="text-[10px] font-bold text-emerald-800 uppercase">Won Revenue</span>
                  <p className="text-sm font-black text-emerald-950">${(winLossData?.summary?.wonRevenue || 0).toLocaleString()}</p>
                </div>
                <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200">
                  <span className="text-[10px] font-bold text-rose-800 uppercase">Lost Revenue</span>
                  <p className="text-sm font-black text-rose-950">${(winLossData?.summary?.lostRevenue || 0).toLocaleString()}</p>
                </div>
              </div>
            </div>

            {/* Lost Reasons Bar Chart */}
            <div className="lg:col-span-8 p-6 rounded-2xl border border-[#ECE0D6] bg-white shadow-2xs space-y-4">
              <div>
                <h3 className="text-sm font-bold text-[#111827]">Lost Deals by Reason</h3>
                <p className="text-xs text-[#64748b]">Primary objections and friction causes captured on deal closure</p>
              </div>

              <div className="h-[230px] w-full">
                {winLossData?.byReason && winLossData.byReason.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={winLossData.byReason}
                      layout="vertical"
                      margin={{ top: 10, right: 20, left: 60, bottom: 0 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" horizontal={false} />
                      <XAxis type="number" tick={{ fontSize: 11, fill: '#64748b' }} stroke="#cbd5e1" />
                      <YAxis
                        type="category"
                        dataKey="reason"
                        tick={{ fontSize: 11, fill: '#64748b' }}
                        stroke="#cbd5e1"
                      />
                      <Tooltip
                        formatter={(val: any) => [`${val} deals`, 'Count']}
                        contentStyle={{ borderRadius: '12px', borderColor: '#ECE0D6', fontSize: '12px' }}
                      />
                      <Bar dataKey="count" name="Lost Deals" fill={THEME.rose} radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex items-center justify-center text-xs text-slate-400">
                    No lost reason records captured in this period.
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Competitor Battlecard & Source Breakdown */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* By Competitor */}
            <div className="p-6 rounded-2xl border border-[#ECE0D6] bg-white shadow-2xs space-y-3">
              <h3 className="text-sm font-bold text-[#111827]">Competitor Battlecard (Lost Opportunities)</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-100 text-slate-400 uppercase text-[10px]">
                      <th className="pb-2">Competitor</th>
                      <th className="pb-2">Deals Lost</th>
                      <th className="pb-2">Revenue Lost</th>
                      <th className="pb-2 text-right">Share of Loss</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {winLossData?.byCompetitor && winLossData.byCompetitor.length > 0 ? (
                      winLossData.byCompetitor.map((c) => (
                        <tr key={c.competitor} className="hover:bg-slate-50/50">
                          <td className="py-2.5 font-bold text-slate-900">{c.competitor}</td>
                          <td className="py-2.5 text-slate-600">{c.count}</td>
                          <td className="py-2.5 text-rose-600 font-semibold">${c.totalAmount.toLocaleString()}</td>
                          <td className="py-2.5 text-right font-black text-slate-900">{c.percentOfLostRevenue}%</td>
                        </tr>
                      ))
                    ) : (
                      <tr><td colSpan={4} className="py-4 text-center text-slate-400">No competitor losses logged.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* By Acquisition Source */}
            <div className="p-6 rounded-2xl border border-[#ECE0D6] bg-white shadow-2xs space-y-3">
              <h3 className="text-sm font-bold text-[#111827]">Acquisition Source Conversion Efficiency</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-100 text-slate-400 uppercase text-[10px]">
                      <th className="pb-2">Source</th>
                      <th className="pb-2">Won / Lost</th>
                      <th className="pb-2">Win Rate</th>
                      <th className="pb-2 text-right">Won Revenue</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {winLossData?.bySource && winLossData.bySource.length > 0 ? (
                      winLossData.bySource.map((s) => (
                        <tr key={s.source} className="hover:bg-slate-50/50">
                          <td className="py-2.5 font-bold text-slate-900 capitalize">{s.source}</td>
                          <td className="py-2.5 text-slate-600">{s.wonCount} won / {s.lostCount} lost</td>
                          <td className="py-2.5 font-bold text-emerald-600">{s.winRate}%</td>
                          <td className="py-2.5 text-right font-black text-slate-900">${s.wonRevenue.toLocaleString()}</td>
                        </tr>
                      ))
                    ) : (
                      <tr><td colSpan={4} className="py-4 text-center text-slate-400">No source data recorded.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── TAB 5: SALES LEADERBOARD ── */}
      {activeTab === 'leaderboard' && (
        <div className="space-y-6">
          {/* Top 3 Podium Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {leaderboardData.slice(0, 3).map((rep) => {
              const medals = [
                { emoji: '🥇', label: 'Gold Champion', border: 'border-amber-300', bg: 'bg-gradient-to-b from-amber-50/80 to-white' },
                { emoji: '🥈', label: 'Silver Runner-Up', border: 'border-slate-300', bg: 'bg-gradient-to-b from-slate-50/80 to-white' },
                { emoji: '🥉', label: 'Bronze Finalist', border: 'border-orange-200', bg: 'bg-gradient-to-b from-orange-50/50 to-white' },
              ];
              const medal = medals[rep.rank - 1] || medals[0];

              return (
                <div
                  key={rep.userId}
                  className={`p-6 rounded-2xl border ${medal.border} ${medal.bg} shadow-md space-y-4 relative overflow-hidden`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-3xl">{medal.emoji}</span>
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-white border border-slate-200 text-slate-800 shadow-2xs">
                      Rank #{rep.rank}
                    </span>
                  </div>

                  <div>
                    <h4 className="text-base font-extrabold text-[#111827]">{rep.fullName}</h4>
                    <p className="text-xs text-slate-500">{rep.email}</p>
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-200/60 text-xs">
                    <div>
                      <span className="text-slate-400 text-[10px] uppercase font-bold">Revenue Won</span>
                      <p className="text-base font-black text-orange-600">${rep.revenueWon.toLocaleString()}</p>
                    </div>
                    <div>
                      <span className="text-slate-400 text-[10px] uppercase font-bold">Deals Won</span>
                      <p className="text-base font-black text-slate-900">{rep.dealsWon}</p>
                    </div>
                    <div>
                      <span className="text-slate-400 text-[10px] uppercase font-bold">Win Rate</span>
                      <p className="font-bold text-emerald-600">{rep.winRate}%</p>
                    </div>
                    <div>
                      <span className="text-slate-400 text-[10px] uppercase font-bold">Avg Deal Size</span>
                      <p className="font-bold text-slate-900">${rep.avgDealSize.toLocaleString()}</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Complete Leaderboard Table */}
          <div className="p-6 rounded-2xl border border-[#ECE0D6] bg-white shadow-2xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-[#111827]">Full Sales Organization Leaderboard</h3>
                <p className="text-xs text-[#64748b]">Ranked performance of sales executives across won revenue and win rates</p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-100 text-slate-400 uppercase text-[10px]">
                    <th className="pb-3">Rank</th>
                    <th className="pb-3">Salesperson</th>
                    <th className="pb-3">Role</th>
                    <th className="pb-3">Deals Won</th>
                    <th className="pb-3">Won Revenue</th>
                    <th className="pb-3">Win Rate %</th>
                    <th className="pb-3">Avg Deal Size</th>
                    <th className="pb-3">Target Quota</th>
                    <th className="pb-3 text-right">Attainment %</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {leaderboardData.length > 0 ? (
                    leaderboardData.map((rep) => (
                      <tr key={rep.userId} className="hover:bg-slate-50/50">
                        <td className="py-3 font-extrabold text-slate-800">#{rep.rank}</td>
                        <td className="py-3">
                          <div className="font-bold text-slate-900">{rep.fullName}</div>
                          <div className="text-[11px] text-slate-400">{rep.email}</div>
                        </td>
                        <td className="py-3 text-slate-600 capitalize">{rep.role}</td>
                        <td className="py-3 font-semibold text-slate-900">{rep.dealsWon}</td>
                        <td className="py-3 font-black text-orange-600">${rep.revenueWon.toLocaleString()}</td>
                        <td className="py-3 font-bold text-emerald-600">{rep.winRate}%</td>
                        <td className="py-3 text-slate-700">${rep.avgDealSize.toLocaleString()}</td>
                        <td className="py-3 text-slate-600">{rep.quota ? `$${rep.quota.toLocaleString()}` : '—'}</td>
                        <td className="py-3 text-right">
                          {rep.attainmentPercent !== null && rep.attainmentPercent !== undefined ? (
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              rep.attainmentPercent >= 100 ? 'bg-emerald-100 text-emerald-800' : 'bg-orange-100 text-orange-800'
                            }`}>
                              {rep.attainmentPercent}%
                            </span>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr><td colSpan={9} className="py-6 text-center text-slate-400">No active sales performance records available.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ── Modals ── */}
      <CrmWeeklyDigestModal
        isOpen={showDigestModal}
        onClose={() => setShowDigestModal(false)}
      />

      <CrmSavedReportModal
        isOpen={showSavedReportsModal}
        onClose={() => setShowSavedReportsModal(false)}
        currentFilters={queryParams}
        onRunReportResult={(report, result) => {
          // Switch to corresponding tab
          if (report.reportType === 'quota_attainment') setActiveTab('quota');
          else if (report.reportType === 'funnel_velocity') setActiveTab('funnel');
          else if (report.reportType === 'win_loss') setActiveTab('win_loss');
          else if (report.reportType === 'leaderboard') setActiveTab('leaderboard');
          else setActiveTab('forecast');
        }}
      />
    </div>
  );
};

export default CrmAnalyticsPage;
