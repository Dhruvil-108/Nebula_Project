import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard,
  TrendingUp,
  Users,
  Receipt,
  Package,
  UserCheck,
  Sparkles,
} from 'lucide-react';

import {
  analyticsApi,
  type AnalyticsFilterParams,
  type ExecutiveOverviewResponse,
  type RecruitmentAnalyticsResponse,
  type CrmAnalyticsResponse,
  type ExpensesAnalyticsResponse,
  type InventoryAnalyticsResponse,
  type HrmsAnalyticsResponse,
  type AiUsageAnalyticsResponse,
  type AiExecutiveSummaryResponse,
} from '../../lib/analyticsApi';

import { AnalyticsFilterBar } from './components/AnalyticsFilterBar';
import { ExecutiveOverviewTab } from './components/ExecutiveOverviewTab';
import { CrmAnalyticsTab } from './components/CrmAnalyticsTab';
import { RecruitmentAnalyticsTab } from './components/RecruitmentAnalyticsTab';
import { ExpensesAnalyticsTab } from './components/ExpensesAnalyticsTab';
import { InventoryAnalyticsTab } from './components/InventoryAnalyticsTab';
import { HrmsAnalyticsTab } from './components/HrmsAnalyticsTab';
import { AiUsageAnalyticsTab } from './components/AiUsageAnalyticsTab';
import { AiSummaryModal } from './components/AiSummaryModal';

type TabKey = 'overview' | 'crm' | 'recruitment' | 'expenses' | 'inventory' | 'hrms' | 'ai';

export const UnifiedAnalyticsPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<TabKey>('overview');
  const [scope, setScope] = useState<'tenant' | 'company' | 'user'>('tenant');
  const [datePreset, setDatePreset] = useState<string>('90d');
  const [isLoading, setIsLoading] = useState<boolean>(false);

  // Data states
  const [overviewData, setOverviewData] = useState<ExecutiveOverviewResponse | null>(null);
  const [crmData, setCrmData] = useState<CrmAnalyticsResponse | null>(null);
  const [recruitmentData, setRecruitmentData] = useState<RecruitmentAnalyticsResponse | null>(null);
  const [expensesData, setExpensesData] = useState<ExpensesAnalyticsResponse | null>(null);
  const [inventoryData, setInventoryData] = useState<InventoryAnalyticsResponse | null>(null);
  const [hrmsData, setHrmsData] = useState<HrmsAnalyticsResponse | null>(null);
  const [aiData, setAiData] = useState<AiUsageAnalyticsResponse | null>(null);

  // AI Modal State
  const [isAiModalOpen, setIsAiModalOpen] = useState<boolean>(false);
  const [aiSummaryData, setAiSummaryData] = useState<AiExecutiveSummaryResponse | null>(null);
  const [isAiLoading, setIsAiLoading] = useState<boolean>(false);
  const [aiError, setAiError] = useState<string | null>(null);

  // Compute date range
  const getFilterParams = (): AnalyticsFilterParams => {
    const params: AnalyticsFilterParams = { scope };
    const now = new Date();
    if (datePreset === '7d') {
      const d = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      params.startDate = d.toISOString().split('T')[0];
    } else if (datePreset === '30d') {
      const d = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      params.startDate = d.toISOString().split('T')[0];
    } else if (datePreset === '90d') {
      const d = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
      params.startDate = d.toISOString().split('T')[0];
    } else if (datePreset === 'ytd') {
      params.startDate = `${now.getFullYear()}-01-01`;
    } else if (datePreset === 'all') {
      // All time comprehensive - no startDate restriction
      delete params.startDate;
      delete params.endDate;
    }
    return params;
  };

  const fetchData = async () => {
    setIsLoading(true);
    const params = getFilterParams();

    try {
      if (activeTab === 'overview') {
        const res = await analyticsApi.getOverview(params);
        setOverviewData(res);
      } else if (activeTab === 'crm') {
        const res = await analyticsApi.getCrm(params);
        setCrmData(res);
      } else if (activeTab === 'recruitment') {
        const res = await analyticsApi.getRecruitment(params);
        setRecruitmentData(res);
      } else if (activeTab === 'expenses') {
        const res = await analyticsApi.getExpenses(params);
        setExpensesData(res);
      } else if (activeTab === 'inventory') {
        const res = await analyticsApi.getInventory(params);
        setInventoryData(res);
      } else if (activeTab === 'hrms') {
        const res = await analyticsApi.getHrms(params);
        setHrmsData(res);
      } else if (activeTab === 'ai') {
        const res = await analyticsApi.getAiUsage(params);
        setAiData(res);
      }
    } catch (err) {
      console.error('Failed to load analytics data:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [activeTab, scope, datePreset]);

  const handleOpenAiSummary = async () => {
    setIsAiModalOpen(true);
    setIsAiLoading(true);
    setAiError(null);
    try {
      const res = await analyticsApi.generateAiSummary(getFilterParams());
      setAiSummaryData(res);
    } catch (err: any) {
      console.error('Failed to generate AI executive summary:', err);
      const errMsg =
        err?.response?.data?.error ||
        err?.response?.data?.message ||
        err?.message ||
        'Unable to synthesize AI brief. Please verify network connection or try again.';
      setAiError(errMsg);
    } finally {
      setIsAiLoading(false);
    }
  };

  const handleExportCsv = async () => {
    try {
      await analyticsApi.downloadCsv(activeTab, getFilterParams());
    } catch (err) {
      console.error('Export CSV failed:', err);
    }
  };

  const handleExportPdf = async () => {
    try {
      await analyticsApi.downloadPdf(getFilterParams());
    } catch (err) {
      console.error('Export PDF failed:', err);
    }
  };

  const tabs: Array<{ key: TabKey; label: string; icon: React.ReactNode }> = [
    { key: 'overview', label: 'Executive Overview', icon: <LayoutDashboard className="w-4 h-4" /> },
    { key: 'crm', label: 'CRM & Sales', icon: <TrendingUp className="w-4 h-4" /> },
    { key: 'recruitment', label: 'Recruitment ATS', icon: <Users className="w-4 h-4" /> },
    { key: 'expenses', label: 'Expenses & Spend', icon: <Receipt className="w-4 h-4" /> },
    { key: 'inventory', label: 'Inventory & SCM', icon: <Package className="w-4 h-4" /> },
    { key: 'hrms', label: 'HRMS & Workforce', icon: <UserCheck className="w-4 h-4" /> },
    { key: 'ai', label: 'AI Usage & Telemetry', icon: <Sparkles className="w-4 h-4" /> },
  ];

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-800 p-6 md:p-8 space-y-6">
      {/* Top Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">
              Unified Analytics Hub
            </h1>
            <span className="text-xs px-2.5 py-0.5 rounded-full font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
              Live BI Engine
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Real-time cross-module business intelligence and AI operational telemetry
          </p>
        </div>
      </div>

      {/* Global Filter Bar */}
      <AnalyticsFilterBar
        scope={scope}
        onScopeChange={setScope}
        datePreset={datePreset}
        onDatePresetChange={setDatePreset}
        activeTab={activeTab}
        onExportCsv={handleExportCsv}
        onExportPdf={handleExportPdf}
        onOpenAiSummary={handleOpenAiSummary}
        onRefresh={fetchData}
        isLoading={isLoading}
      />

      {/* Sub-Tabs Navigation */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 border-b border-slate-200/80 scrollbar-none">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              style={
                isActive
                  ? { backgroundColor: '#f0512f', color: '#ffffff' }
                  : undefined
              }
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                isActive
                  ? 'shadow-xs'
                  : 'bg-white text-slate-600 hover:text-slate-900 border border-slate-200/80 hover:bg-slate-50 shadow-2xs'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Active Tab Panel */}
      <AnimatePresence mode="wait">
        <motion.div
          key={activeTab + scope + datePreset}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.2 }}
        >
          {activeTab === 'overview' && (
            <ExecutiveOverviewTab data={overviewData} isLoading={isLoading} />
          )}
          {activeTab === 'crm' && (
            <CrmAnalyticsTab data={crmData} isLoading={isLoading} />
          )}
          {activeTab === 'recruitment' && (
            <RecruitmentAnalyticsTab data={recruitmentData} isLoading={isLoading} />
          )}
          {activeTab === 'expenses' && (
            <ExpensesAnalyticsTab data={expensesData} isLoading={isLoading} />
          )}
          {activeTab === 'inventory' && (
            <InventoryAnalyticsTab data={inventoryData} isLoading={isLoading} />
          )}
          {activeTab === 'hrms' && (
            <HrmsAnalyticsTab data={hrmsData} isLoading={isLoading} />
          )}
          {activeTab === 'ai' && (
            <AiUsageAnalyticsTab data={aiData} isLoading={isLoading} />
          )}
        </motion.div>
      </AnimatePresence>

      {/* AI Performance Digest Modal */}
      <AiSummaryModal
        isOpen={isAiModalOpen}
        onClose={() => setIsAiModalOpen(false)}
        data={aiSummaryData}
        isLoading={isAiLoading}
        onGenerate={handleOpenAiSummary}
        error={aiError}
      />
    </div>
  );
};

export default UnifiedAnalyticsPage;
