import { apiClient } from '../lib/apiClient';

// ─────────────────────────────────────────────────────────
// Types — Admin Panel
// ─────────────────────────────────────────────────────────
export interface AdminAuditEntry {
  id: string;
  action: string;
  entity: string;
  actorName: string;
  actorRole: string | null;
  ip: string | null;
  createdAt: string;
}

export interface AdminOverview {
  viewerRole: string;
  organization: {
    id: string;
    name: string;
    industry: string | null;
    companySize: string | null;
    timezone: string;
    shiftStartTime: string;
    primaryFocus: string[];
    createdAt: string;
  };
  accounts: {
    total: number;
    active: number;
    invited: number;
    disabled: number;
    roleDistribution: Record<string, number>;
  };
  today: {
    checkedIn: number;
    onBreak: number;
    checkedOut: 0 | number;
    activeToday: number;
    attendanceRate: number;
  };
  pendingLeaveRequests: number;
  activeHeadcount: number;
  attendanceTrend: Array<{ date: string; label: string; present: number; rate: number }>;
  accountGrowth: Array<{ label: string; count: number }>;
  leaveStats: { pending: number; approved: number; rejected: number };
  // Super Admin exclusive
  superAdmin?: {
    configuredPermissionRows: number;
    pendingInvites: number;
    auditEventsLast30d: number;
    loginTrend: Array<{ date: string; label: string; count: number }>;
    actionBreakdown: Array<{ action: string; count: number }>;
    recentAudit: AdminAuditEntry[];
  };
}

export interface AdminUser {
  id: string;
  fullName: string;
  email: string;
  role: string;
  status: 'active' | 'invited' | 'disabled';
  createdAt: string;
  lastLoginAt?: string | null;
}

export interface AdminAuditLog {
  id: string;
  action: string;
  entity: string;
  entityId: string | null;
  actorName: string;
  actorRole: string | null;
  metadata: Record<string, unknown>;
  ip: string | null;
  createdAt: string;
}

// ─────────────────────────────────────────────────────────
// API
// ─────────────────────────────────────────────────────────
export const adminApi = {
  getOverview: async () => {
    const res = await apiClient.get<AdminOverview>('/admin/overview');
    return res.data;
  },

  getUsers: async (
    params: { role?: string; status?: string; search?: string } = {}
  ) => {
    const res = await apiClient.get<{ users: AdminUser[] }>('/admin/users', { params });
    return res.data.users;
  },

  updateUserStatus: async (id: string, status: 'active' | 'disabled') => {
    const res = await apiClient.patch<{ message: string; user: AdminUser }>(
      `/admin/users/${id}/status`,
      { status }
    );
    return res.data;
  },

  updateUserRole: async (id: string, role: string) => {
    const res = await apiClient.patch<{ message: string; user: AdminUser }>(
      `/admin/users/${id}/role`,
      { role }
    );
    return res.data;
  },

  getAuditLogs: async (
    params: { page?: number; limit?: number; action?: string } = {}
  ) => {
    const res = await apiClient.get<{
      logs: AdminAuditLog[];
      total: number;
      page: number;
      pages: number;
    }>('/admin/audit-logs', { params });
    return res.data;
  },

  // ── Global Currency Migration Engine ──
  getLiveRate: async (from: string, to: string) => {
    const res = await apiClient.get<LiveFxRateResponse>('/admin/currency/live-rate', {
      params: { from, to },
    });
    return res.data;
  },

  getSupportedCurrencies: async () => {
    const res = await apiClient.get<{ success: boolean; currencies: SupportedCurrency[] }>(
      '/admin/currency/supported'
    );
    return res.data.currencies;
  },

  refreshLiveFxCache: async (baseCurrency = 'USD') => {
    const res = await apiClient.post<{ success: boolean; message: string }>('/admin/currency/refresh-cache', {
      baseCurrency,
    });
    return res.data;
  },

  simulateCurrencyConversion: async (payload: {
    sourceCurrency: string;
    targetCurrency: string;
    exchangeRate: number;
    modules: string[];
    strategy: string;
  }) => {
    const res = await apiClient.post<{ success: boolean; simulation: CurrencySimulationResult }>(
      '/admin/currency/simulate',
      payload
    );
    return res.data.simulation;
  },

  executeCurrencyConversion: async (payload: {
    sourceCurrency: string;
    targetCurrency: string;
    exchangeRate: number;
    rateSource: string;
    liveProviderDetails?: { providerName: string; fetchedAt: string };
    modules: string[];
    strategy: string;
    confirmationWord?: string;
    confirm?: boolean;
    notes?: string;
  }) => {
    const res = await apiClient.post<{
      success: boolean;
      message: string;
      batchId: string;
      sourceCurrency: string;
      targetCurrency: string;
      currencySymbol: string;
      exchangeRate: number;
      recordsAffected: { total: number; expenses: number; crm: number; hrms: number; inventory: number; recruitment?: number };
      totalMonetaryImpact: { sourceTotal: number; convertedTotal: number };
    }>(
      '/admin/currency/execute',
      payload
    );
    return res.data;
  },

  rollbackCurrencyConversion: async (batchId: string) => {
    const res = await apiClient.post<{
      success: boolean;
      message: string;
      batchId: string;
      restoredBaseCurrency: string;
      restoredCurrencySymbol: string;
      rolledBackAt: string;
    }>(
      `/admin/currency/rollback/${batchId}`
    );
    return res.data;
  },

  getCurrencyMigrationHistory: async () => {
    const res = await apiClient.get<{ success: boolean; history: CurrencyMigrationHistoryItem[] }>(
      '/admin/currency/history'
    );
    return res.data.history;
  },
};

export interface SupportedCurrency {
  code: string;
  name: string;
  symbol: string;
  decimalDigits: number;
  flag: string;
}

export interface LiveFxRateResponse {
  success: boolean;
  from: string;
  to: string;
  rate: number;
  provider: string;
  lastUpdated: string;
  isLive: boolean;
  isFromCache?: boolean;
  isFallback?: boolean;
}

export interface ModuleSimulationBreakdown {
  recordsCount: number;
  sourceAmount: number;
  convertedAmount: number;
  itemsSummary: string[];
}

export interface CurrencySimulationResult {
  sourceCurrency: string;
  targetCurrency: string;
  exchangeRate: number;
  strategy: string;
  totalRecords: number;
  totalSourceAmount: number;
  totalConvertedAmount: number;
  breakdown: {
    expenses: ModuleSimulationBreakdown;
    crm: ModuleSimulationBreakdown;
    hrms: ModuleSimulationBreakdown;
    inventory: ModuleSimulationBreakdown;
  };
  simulatedAt: string;
}

export interface CurrencyMigrationHistoryItem {
  _id: string;
  batchId: string;
  sourceCurrency: string;
  targetCurrency: string;
  exchangeRate: number;
  rateSource: string;
  strategy: string;
  modulesConverted: string[];
  recordsAffected: {
    expenses: number;
    crm: number;
    hrms: number;
    inventory: number;
    total: number;
  };
  totalMonetaryImpact: {
    sourceTotal: number;
    convertedTotal: number;
  };
  status: 'completed' | 'rolled_back' | 'failed';
  createdAt: string;
  rolledBackAt?: string | null;
  initiatedById?: { fullName: string; email: string };
  rolledBackById?: { fullName: string; email: string };
  notes?: string;
}

// Shared with the UI for the role editor
export const ADMIN_ASSIGNABLE_ROLES = [
  'admin',
  'manager',
  'hr',
  'recruiter',
  'sales',
  'finance',
  'inventory_manager',
  'employee',
  'intern',
] as const;
