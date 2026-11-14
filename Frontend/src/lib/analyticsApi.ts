import { apiClient } from './apiClient';

export interface AnalyticsFilterParams {
  scope?: 'tenant' | 'company' | 'user';
  companyId?: string | null;
  userId?: string | null;
  startDate?: string;
  endDate?: string;
}

export interface ExecutiveKpis {
  monthlyRunRate: number;
  netOperatingMargin: number;
  totalInvoiced: number;
  totalCollected: number;
  totalExpenses: number;
  payrollGross: number;
  totalOperatingSpend: number;
  activeHeadcount: number;
  totalHeadcount: number;
  openPipelineValue: number;
  wonRevenue: number;
  hiredCount: number;
  totalCandidates: number;
  aiRuns: number;
  aiTotalTokens: number;
  aiCostUsd: number;
  aiFallbackRate: number;
  enterpriseHealthScore: number;
}

export interface ExecutiveOverviewResponse {
  success: boolean;
  scope: string;
  data: {
    kpis: ExecutiveKpis;
    breakdowns: {
      headcountByStatus: Array<{ status: string; count: number }>;
      dealsByStage: Array<{ stage: string; value: number; count: number }>;
      candidatesByStage: Array<{ stage: string; count: number }>;
    };
  };
}

export interface RecruitmentAnalyticsResponse {
  success: boolean;
  scope: string;
  data: {
    kpis: {
      totalCandidates: number;
      totalOffers: number;
      acceptedOffers: number;
      rejectedOffers: number;
      offerAcceptanceRate: number;
      avgCandidateRating: number;
      avgTimeToHireDays: number;
    };
    funnel: Array<{ stage: string; count: number; conversionPct: number }>;
    sourcingRoi: Array<{ source: string; candidates: number; hired: number; hireRatePct: number }>;
    offersBreakdown: Array<{ status: string; count: number; avgSalary: number }>;
    eeoCompliance: {
      protectedNotice?: string;
      gender: Array<{ category: string; count: number }>;
      race: Array<{ category: string; count: number }>;
      veteran: Array<{ category: string; count: number }>;
      totalResponses: number;
    };
  };
}

export interface CrmAnalyticsResponse {
  success: boolean;
  scope: string;
  data: {
    kpis: {
      openPipelineValue: number;
      weightedPipelineValue: number;
      closedWonValue: number;
      closedLostValue: number;
      winRatePct: number;
      wonDealsCount: number;
      lostDealsCount: number;
      totalTickets: number;
      openTickets: number;
      slaBreachRatePct: number;
    };
    stages: Array<{ stage: string; value: number; weightedValue: number; count: number }>;
    leadSources: Array<{ source: string; count: number; qualified: number; qualificationRate: number; avgScore: number }>;
    leaderboard: Array<{ _id: string; repName: string; closedValue: number; dealsWon: number }>;
    winLossReasons: Array<{ reason: string; lostValue: number; count: number }>;
  };
}

export interface ExpensesAnalyticsResponse {
  success: boolean;
  scope: string;
  data: {
    kpis: {
      totalClaimed: number;
      approvedAmount: number;
      reimbursedAmount: number;
      pendingApprovalAmount: number;
      rejectedAmount: number;
      totalAllocatedBudgets: number;
      totalUtilizedBudgets: number;
      budgetUtilizationPct: number;
      avgApprovalHours: number;
    };
    claimStatuses: Array<{ status: string; total: number; count: number }>;
    categories: Array<{ categoryId: string; name: string; totalAmount: number; itemsCount: number }>;
    departmentBudgets: Array<{ departmentId: string; name: string; allocated: number; utilized: number; burnRatePct: number }>;
    monthlyTimeline: Array<{ month: string; total: number; claims: number }>;
  };
}

export interface InventoryAnalyticsResponse {
  success: boolean;
  scope: string;
  data: {
    kpis: {
      totalValuation: number;
      totalUnits: number;
      activeSkus: number;
      lowStockSkus: number;
      daysSalesOfInventory: number;
      turnoverRatio: number;
      overallOtifRate: number;
    };
    abcXyzDistribution: Array<{ class: string; count: number; valuation: number }>;
    suppliersOtif: Array<{ _id: string; supplierName: string; totalOrders: number; totalSpend: number; onTimeOrders: number; otifRate: number }>;
    warehouses: Array<{ _id: string; name: string; code: string; capacity: number }>;
  };
}

export interface HrmsAnalyticsResponse {
  success: boolean;
  scope: string;
  data: {
    kpis: {
      totalStaff: number;
      activeStaff: number;
      onNoticeStaff: number;
      retentionRatePct: number;
      attendanceRatePct: number;
      punctualityRatePct: number;
      overtimeCount: number;
    };
    attendanceBreakdown: Array<{ status: string; count: number; totalMinutes: number }>;
    leaveSummary: Array<{ status: string; days: number; requests: number }>;
    departmentDistribution: Array<{ _id: string; departmentName: string; count: number }>;
    payrollTimeline: Array<{ period: string; grossPay: number; netPay: number; deductions: number }>;
  };
}

export interface AiUsageAnalyticsResponse {
  success: boolean;
  scope: string;
  data: {
    kpis: {
      totalRuns: number;
      promptTokens: number;
      completionTokens: number;
      totalTokens: number;
      costUsd: number;
      costInr: number;
      avgLatencyMs: number;
      p95LatencyMs: number;
      fallbackRatePct: number;
      errorRatePct: number;
      model: string;
      provider: string;
    };
    byModule: Array<{
      module: string;
      moduleLabel: string;
      runs: number;
      promptTokens: number;
      completionTokens: number;
      tokens: number;
      costUsd: number;
      costInr: number;
      avgLatency: number;
    }>;
    byTask: Array<{
      task: string;
      taskName: string;
      module: string;
      moduleLabel: string;
      runs: number;
      promptTokens: number;
      completionTokens: number;
      tokens: number;
      costUsd: number;
      costInr: number;
      avgLatency: number;
      fallbacks: number;
    }>;
    timeline: Array<{
      date: string;
      runs: number;
      tokens: number;
      costUsd: number;
      costInr: number;
      avgLatency: number;
    }>;
    userConsumption: Array<{
      _id: string;
      userName: string;
      userEmail: string;
      userRole?: string;
      userAvatar?: string | null;
      runs: number;
      promptTokens: number;
      completionTokens: number;
      tokens: number;
      costUsd: number;
      costInr: number;
      modules?: Array<{
        module: string;
        moduleLabel: string;
        runs: number;
        tokens: number;
        costUsd: number;
        costInr: number;
      }>;
    }>;
    auditRuns?: Array<{
      id: string;
      module: string;
      moduleLabel: string;
      task: string;
      featureName: string;
      user: {
        id: string;
        name: string;
        email: string;
        role: string;
        avatar?: string | null;
      };
      inputTokens: number;
      outputTokens: number;
      totalTokens: number;
      costUsd: number;
      costInr: number;
      latencyMs: number;
      status: string;
      resultSummary?: string;
      model?: string;
      provider?: string;
      createdAt: string;
    }>;
  };
}

export interface AiExecutiveSummaryResponse {
  success: boolean;
  data: {
    title: string;
    summary: string;
    keyWins: string[];
    risks: string[];
    recommendations: string[];
    enterpriseHealthAssessment: string;
  };
  meta?: any;
}

export const analyticsApi = {
  getOverview: async (params?: AnalyticsFilterParams): Promise<ExecutiveOverviewResponse> => {
    const res = await apiClient.get('/analytics/overview', { params });
    return res.data;
  },

  getRecruitment: async (params?: AnalyticsFilterParams): Promise<RecruitmentAnalyticsResponse> => {
    const res = await apiClient.get('/analytics/recruitment', { params });
    return res.data;
  },

  getCrm: async (params?: AnalyticsFilterParams): Promise<CrmAnalyticsResponse> => {
    const res = await apiClient.get('/analytics/crm', { params });
    return res.data;
  },

  getExpenses: async (params?: AnalyticsFilterParams): Promise<ExpensesAnalyticsResponse> => {
    const res = await apiClient.get('/analytics/expenses', { params });
    return res.data;
  },

  getInventory: async (params?: AnalyticsFilterParams): Promise<InventoryAnalyticsResponse> => {
    const res = await apiClient.get('/analytics/inventory', { params });
    return res.data;
  },

  getHrms: async (params?: AnalyticsFilterParams): Promise<HrmsAnalyticsResponse> => {
    const res = await apiClient.get('/analytics/hrms', { params });
    return res.data;
  },

  getAiUsage: async (params?: AnalyticsFilterParams): Promise<AiUsageAnalyticsResponse> => {
    const res = await apiClient.get('/analytics/ai', { params });
    return res.data;
  },

  generateAiSummary: async (params?: AnalyticsFilterParams): Promise<AiExecutiveSummaryResponse> => {
    const res = await apiClient.post('/analytics/ai-summary', null, { params });
    return res.data;
  },

  downloadCsv: async (moduleName: string, params?: AnalyticsFilterParams): Promise<void> => {
    const res = await apiClient.get('/analytics/export/csv', {
      params: { ...params, module: moduleName },
      responseType: 'blob',
    });
    const url = window.URL.createObjectURL(new Blob([res.data], { type: 'text/csv' }));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `nebula_analytics_${moduleName}_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    link.parentNode?.removeChild(link);
  },

  downloadPdf: async (params?: AnalyticsFilterParams): Promise<void> => {
    const res = await apiClient.get('/analytics/export/pdf', {
      params,
      responseType: 'blob',
    });
    const url = window.URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `nebula_analytics_report_${Date.now()}.pdf`);
    document.body.appendChild(link);
    link.click();
    link.parentNode?.removeChild(link);
  },
};
