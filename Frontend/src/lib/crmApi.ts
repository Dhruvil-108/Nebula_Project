import { apiClient } from './apiClient';
import type {
  Lead,
  LeadInput,
  Contact,
  ContactInput,
  Company,
  CompanyInput,
  Deal,
  DealInput,
  DealPipeline,
  Activity,
  ActivityInput,
  CrmSummary,
  PipelineStage,
  Quote,
  QuoteInput,
  CrmSettings,
  DealAiInsight,
  LeadAiEnrichment,
  SalesCopilotResponse,
  DraftEmailResponse,
  PipelineWithStages,
  PipelineStageConfig,
  CustomFieldDef,
  SalesTeam,
  Territory,
  AssignmentRule,
  Campaign,
  ImportPreviewResponse,
  ImportExecuteResponse,
  Product,
  PriceBook,
  TaxCode,
  SalesOrder,
  Invoice,
  Contract,
  SalesTarget,
  Company360Response,
  EmailTemplate,
  FollowUpSequence,
  SequenceEnrollment,
  CrmWorkflow,
  CrmWorkflowRunLog,
  Ticket,
  CrmNotification,
  WeightedForecastData,
  QuotaAttainmentData,
  FunnelVelocityData,
  WinLossData,
  LeaderboardItem,
  WeeklyDigestData,
  CrmSavedReport,
  CrmSavedReportInput,
  LeadScoreAiResponse,
  DealRiskAiResponse,
  NextBestActionResponse,
  EmailAssistResponse,
  MeetingNotesExtractResponse,
  AskCrmSearchResponse,
  DuplicateMergeResponse,
  QuoteBuilderResponse,
  ForecastNarrativeResponse,
  Account360AiSummaryResponse,
  DailyBriefingResponse,
  AIInsightRecord,
} from '../types/crm';

export const crmApi = {
  // ── Leads ──
  getLeads: async (params: { status?: string; owner?: string; source?: string; campaignId?: string; search?: string } = {}) => {
    const res = await apiClient.get<Lead[]>('/crm/leads', { params });
    return res.data;
  },

  getLead: async (id: string) => {
    const res = await apiClient.get<Lead & { activities: Activity[] }>(`/crm/leads/${id}`);
    return res.data;
  },

  createLead: async (input: LeadInput) => {
    const res = await apiClient.post<Lead>('/crm/leads', input);
    return res.data;
  },

  updateLead: async (id: string, patch: Partial<LeadInput>) => {
    const res = await apiClient.patch<Lead>(`/crm/leads/${id}`, patch);
    return res.data;
  },

  deleteLead: async (id: string) => {
    const res = await apiClient.delete<{ message: string }>(`/crm/leads/${id}`);
    return res.data;
  },

  convertLead: async (id: string, dealAmount?: number) => {
    const res = await apiClient.post<{ message: string; contact: Contact; deal: Deal; lead: Lead }>(
      `/crm/leads/${id}/convert`,
      { dealAmount }
    );
    return res.data;
  },

  // ── Contacts ──
  getContacts: async (params: { search?: string; companyId?: string } = {}) => {
    const res = await apiClient.get<Contact[]>('/crm/contacts', { params });
    return res.data;
  },

  getContact: async (id: string) => {
    const res = await apiClient.get<Contact>(`/crm/contacts/${id}`);
    return res.data;
  },

  createContact: async (input: ContactInput) => {
    const res = await apiClient.post<Contact>('/crm/contacts', input);
    return res.data;
  },

  updateContact: async (id: string, patch: Partial<ContactInput>) => {
    const res = await apiClient.patch<Contact>(`/crm/contacts/${id}`, patch);
    return res.data;
  },

  deleteContact: async (id: string) => {
    const res = await apiClient.delete<{ message: string }>(`/crm/contacts/${id}`);
    return res.data;
  },

  // ── Companies ──
  getCompanies: async (params: { search?: string } = {}) => {
    const res = await apiClient.get<Company[]>('/crm/companies', { params });
    return res.data;
  },

  getCompany: async (id: string) => {
    const res = await apiClient.get<Company>(`/crm/companies/${id}`);
    return res.data;
  },

  createCompany: async (input: CompanyInput) => {
    const res = await apiClient.post<Company>('/crm/companies', input);
    return res.data;
  },

  updateCompany: async (id: string, patch: Partial<CompanyInput>) => {
    const res = await apiClient.patch<Company>(`/crm/companies/${id}`, patch);
    return res.data;
  },

  deleteCompany: async (id: string) => {
    const res = await apiClient.delete<{ message: string }>(`/crm/companies/${id}`);
    return res.data;
  },

  // ── Deals ──
  getDeals: async (params: { stage?: string; salesperson?: string; pipelineId?: string; campaignId?: string; search?: string } = {}) => {
    const res = await apiClient.get<Deal[]>('/crm/deals', { params });
    return res.data;
  },

  getPipeline: async (pipelineId?: string) => {
    const res = await apiClient.get<{ pipelineId: string; stages: PipelineStageConfig[]; columns: DealPipeline }>(
      '/crm/deals/pipeline',
      { params: pipelineId ? { pipelineId } : {} }
    );
    return res.data;
  },

  getDeal: async (id: string) => {
    const res = await apiClient.get<Deal & { activities: Activity[] }>(`/crm/deals/${id}`);
    return res.data;
  },

  createDeal: async (input: DealInput) => {
    const res = await apiClient.post<Deal>('/crm/deals', input);
    return res.data;
  },

  updateDeal: async (id: string, patch: Partial<DealInput>) => {
    const res = await apiClient.patch<Deal>(`/crm/deals/${id}`, patch);
    return res.data;
  },

  deleteDeal: async (id: string) => {
    const res = await apiClient.delete<{ message: string }>(`/crm/deals/${id}`);
    return res.data;
  },

  // ── Configurable Pipelines ──
  getPipelines: async () => {
    const res = await apiClient.get<PipelineWithStages[]>('/crm/pipelines');
    return res.data;
  },

  createPipeline: async (input: { name: string; description?: string; isDefault?: boolean; stages?: Partial<PipelineStageConfig>[] }) => {
    const res = await apiClient.post<PipelineWithStages>('/crm/pipelines', input);
    return res.data;
  },

  updatePipeline: async (id: string, patch: { name?: string; description?: string; isDefault?: boolean; stages?: Partial<PipelineStageConfig>[] }) => {
    const res = await apiClient.patch<PipelineWithStages>(`/crm/pipelines/${id}`, patch);
    return res.data;
  },

  deletePipeline: async (id: string) => {
    const res = await apiClient.delete<{ message: string }>(`/crm/pipelines/${id}`);
    return res.data;
  },

  // ── Custom Fields ──
  getCustomFields: async (entityType?: string) => {
    const res = await apiClient.get<CustomFieldDef[]>('/crm/custom-fields', {
      params: entityType ? { entityType } : {},
    });
    return res.data;
  },

  createCustomField: async (input: Partial<CustomFieldDef>) => {
    const res = await apiClient.post<CustomFieldDef>('/crm/custom-fields', input);
    return res.data;
  },

  updateCustomField: async (id: string, patch: Partial<CustomFieldDef>) => {
    const res = await apiClient.patch<CustomFieldDef>(`/crm/custom-fields/${id}`, patch);
    return res.data;
  },

  deleteCustomField: async (id: string) => {
    const res = await apiClient.delete<{ message: string }>(`/crm/custom-fields/${id}`);
    return res.data;
  },

  // ── Sales Teams & Territories ──
  getTeams: async () => {
    const res = await apiClient.get<SalesTeam[]>('/crm/teams');
    return res.data;
  },

  createTeam: async (input: { name: string; description?: string; leaderId?: string; memberIds?: string[] }) => {
    const res = await apiClient.post<SalesTeam>('/crm/teams', input);
    return res.data;
  },

  updateTeam: async (id: string, patch: Partial<SalesTeam>) => {
    const res = await apiClient.patch<SalesTeam>(`/crm/teams/${id}`, patch);
    return res.data;
  },

  deleteTeam: async (id: string) => {
    const res = await apiClient.delete<{ message: string }>(`/crm/teams/${id}`);
    return res.data;
  },

  getTerritories: async () => {
    const res = await apiClient.get<Territory[]>('/crm/territories');
    return res.data;
  },

  createTerritory: async (input: { name: string; description?: string; criteria?: any; salesTeamId?: string; assignedUserIds?: string[] }) => {
    const res = await apiClient.post<Territory>('/crm/territories', input);
    return res.data;
  },

  updateTerritory: async (id: string, patch: Partial<Territory>) => {
    const res = await apiClient.patch<Territory>(`/crm/territories/${id}`, patch);
    return res.data;
  },

  deleteTerritory: async (id: string) => {
    const res = await apiClient.delete<{ message: string }>(`/crm/territories/${id}`);
    return res.data;
  },

  getAssignmentRules: async (entityType?: string) => {
    const res = await apiClient.get<AssignmentRule[]>('/crm/assignment-rules', {
      params: entityType ? { entityType } : {},
    });
    return res.data;
  },

  createAssignmentRule: async (input: Partial<AssignmentRule>) => {
    const res = await apiClient.post<AssignmentRule>('/crm/assignment-rules', input);
    return res.data;
  },

  updateAssignmentRule: async (id: string, patch: Partial<AssignmentRule>) => {
    const res = await apiClient.patch<AssignmentRule>(`/crm/assignment-rules/${id}`, patch);
    return res.data;
  },

  deleteAssignmentRule: async (id: string) => {
    const res = await apiClient.delete<{ message: string }>(`/crm/assignment-rules/${id}`);
    return res.data;
  },

  // ── Campaigns ──
  getCampaigns: async () => {
    const res = await apiClient.get<Campaign[]>('/crm/campaigns');
    return res.data;
  },

  createCampaign: async (input: Partial<Campaign>) => {
    const res = await apiClient.post<Campaign>('/crm/campaigns', input);
    return res.data;
  },

  updateCampaign: async (id: string, patch: Partial<Campaign>) => {
    const res = await apiClient.patch<Campaign>(`/crm/campaigns/${id}`, patch);
    return res.data;
  },

  deleteCampaign: async (id: string) => {
    const res = await apiClient.delete<{ message: string }>(`/crm/campaigns/${id}`);
    return res.data;
  },

  // ── CSV Import ──
  previewImport: async (entityType: string, rows: Array<Record<string, any>>) => {
    const res = await apiClient.post<ImportPreviewResponse>('/crm/import/preview', { entityType, rows });
    return res.data;
  },

  executeImport: async (entityType: string, rows: Array<Record<string, any>>, duplicateStrategy: 'skip' | 'overwrite' = 'skip') => {
    const res = await apiClient.post<ImportExecuteResponse>('/crm/import/execute', {
      entityType,
      rows,
      duplicateStrategy,
    });
    return res.data;
  },

  // ── Activities ──
  getActivities: async (relatedToType: string, relatedToId: string) => {
    const res = await apiClient.get<Activity[]>('/crm/activities', {
      params: { relatedToType, relatedToId },
    });
    return res.data;
  },

  createActivity: async (input: ActivityInput) => {
    const res = await apiClient.post<Activity>('/crm/activities', input);
    return res.data;
  },

  updateActivity: async (id: string, patch: { completedAt?: string | null; content?: string; dueDate?: string | null }) => {
    const res = await apiClient.patch<Activity>(`/crm/activities/${id}`, patch);
    return res.data;
  },

  // ── Summary ──
  getSummary: async () => {
    const res = await apiClient.get<CrmSummary>('/crm/summary');
    return res.data;
  },

  // ── Quotes & Commercial Invoices ──
  getQuotes: async (params: { status?: string; dealId?: string; companyId?: string; search?: string; page?: number; limit?: number } = {}) => {
    const res = await apiClient.get<{ quotes: Quote[]; pagination: { total: number; page: number; limit: number; totalPages: number } }>('/crm/quotes', { params });
    return res.data;
  },

  getQuote: async (id: string) => {
    const res = await apiClient.get<Quote>(`/crm/quotes/${id}`);
    return res.data;
  },

  createQuote: async (input: QuoteInput) => {
    const res = await apiClient.post<Quote>('/crm/quotes', input);
    return res.data;
  },

  updateQuote: async (id: string, patch: Partial<QuoteInput>) => {
    const res = await apiClient.patch<Quote>(`/crm/quotes/${id}`, patch);
    return res.data;
  },

  submitQuote: async (id: string) => {
    const res = await apiClient.post<{ message: string; quote: Quote }>(`/crm/quotes/${id}/submit`);
    return res.data;
  },

  approveQuote: async (id: string) => {
    const res = await apiClient.post<{ message: string; quote: Quote }>(`/crm/quotes/${id}/approve`);
    return res.data;
  },

  rejectQuote: async (id: string, reason?: string) => {
    const res = await apiClient.post<{ message: string; quote: Quote }>(`/crm/quotes/${id}/reject`, { reason });
    return res.data;
  },

  markQuotePaid: async (id: string) => {
    const res = await apiClient.post<{ message: string; quote: Quote }>(`/crm/quotes/${id}/mark-paid`);
    return res.data;
  },

  deleteQuote: async (id: string) => {
    const res = await apiClient.delete<{ message: string }>(`/crm/quotes/${id}`);
    return res.data;
  },

  getApprovalInbox: async () => {
    const res = await apiClient.get<Quote[]>('/crm/quotes/approval-inbox');
    return res.data;
  },

  createQuoteVersion: async (id: string, overrides: Partial<QuoteInput> = {}) => {
    const res = await apiClient.post<Quote>(`/crm/quotes/${id}/version`, overrides);
    return res.data;
  },

  getQuotePdfUrl: (id: string) => {
    return `/api/v1/crm/quotes/${id}/pdf`;
  },

  sendQuoteEmail: async (id: string, data: { recipientEmail?: string; emailSubject?: string; emailBody?: string } = {}) => {
    const res = await apiClient.post<{ message: string; quote: Quote }>(`/crm/quotes/${id}/send`, data);
    return res.data;
  },

  eSignQuote: async (id: string, data: { signerName: string; signerEmail?: string; signatureData?: string }) => {
    const res = await apiClient.post<{ message: string; quote: Quote }>(`/crm/quotes/${id}/e-sign`, data);
    return res.data;
  },

  createSalesOrderFromQuote: async (quoteId: string) => {
    const res = await apiClient.post<{ message: string; salesOrder: SalesOrder }>(`/crm/quotes/${quoteId}/create-sales-order`);
    return res.data;
  },

  // ── Products, PriceBooks & Tax Codes ──
  getProducts: async (params: { category?: string; search?: string; activeOnly?: boolean } = {}) => {
    const res = await apiClient.get<Product[]>('/crm/products', { params });
    return res.data;
  },

  createProduct: async (input: Partial<Product>) => {
    const res = await apiClient.post<Product>('/crm/products', input);
    return res.data;
  },

  updateProduct: async (id: string, patch: Partial<Product>) => {
    const res = await apiClient.patch<Product>(`/crm/products/${id}`, patch);
    return res.data;
  },

  deleteProduct: async (id: string) => {
    const res = await apiClient.delete<{ message: string }>(`/crm/products/${id}`);
    return res.data;
  },

  getPriceBooks: async () => {
    const res = await apiClient.get<PriceBook[]>('/crm/pricebooks');
    return res.data;
  },

  createPriceBook: async (input: Partial<PriceBook>) => {
    const res = await apiClient.post<PriceBook>('/crm/pricebooks', input);
    return res.data;
  },

  updatePriceBook: async (id: string, patch: Partial<PriceBook>) => {
    const res = await apiClient.patch<PriceBook>(`/crm/pricebooks/${id}`, patch);
    return res.data;
  },

  deletePriceBook: async (id: string) => {
    const res = await apiClient.delete<{ message: string }>(`/crm/pricebooks/${id}`);
    return res.data;
  },

  getTaxCodes: async () => {
    const res = await apiClient.get<TaxCode[]>('/crm/tax-codes');
    return res.data;
  },

  // ── Sales Orders ──
  getSalesOrders: async (params: { status?: string; dealId?: string; companyId?: string; search?: string; page?: number; limit?: number } = {}) => {
    const res = await apiClient.get<{ orders: SalesOrder[]; pagination: { total: number; page: number; limit: number; totalPages: number } }>('/crm/orders', { params });
    return res.data;
  },

  getSalesOrder: async (id: string) => {
    const res = await apiClient.get<SalesOrder>(`/crm/orders/${id}`);
    return res.data;
  },

  confirmSalesOrder: async (id: string) => {
    const res = await apiClient.post<{ message: string; order: SalesOrder }>(`/crm/orders/${id}/confirm`);
    return res.data;
  },

  cancelSalesOrder: async (id: string, reason?: string) => {
    const res = await apiClient.post<{ message: string; order: SalesOrder }>(`/crm/orders/${id}/cancel`, { reason });
    return res.data;
  },

  // ── Invoices & Payments ──
  getInvoices: async (params: { status?: string; dealId?: string; companyId?: string; search?: string; page?: number; limit?: number } = {}) => {
    const res = await apiClient.get<{ invoices: Invoice[]; pagination: { total: number; page: number; limit: number; totalPages: number } }>('/crm/invoices', { params });
    return res.data;
  },

  getInvoice: async (id: string) => {
    const res = await apiClient.get<Invoice>(`/crm/invoices/${id}`);
    return res.data;
  },

  createInvoice: async (input: { salesOrderId?: string; quoteId?: string; dueDate?: string; paymentTermsDays?: number; notes?: string }) => {
    const res = await apiClient.post<{ message: string; invoice: Invoice }>('/crm/invoices', input);
    return res.data;
  },

  recordInvoicePayment: async (invoiceId: string, payment: { amount: number; paymentMethod?: string; referenceNumber?: string; notes?: string }) => {
    const res = await apiClient.post<{ message: string; invoice: Invoice }>(`/crm/invoices/${invoiceId}/payments`, payment);
    return res.data;
  },

  // ── Contracts ──
  getContracts: async (params: { status?: string; companyId?: string; search?: string; expiringSoon?: boolean } = {}) => {
    const res = await apiClient.get<Contract[]>('/crm/contracts', { params });
    return res.data;
  },

  getContract: async (id: string) => {
    const res = await apiClient.get<Contract>(`/crm/contracts/${id}`);
    return res.data;
  },

  createContract: async (input: Partial<Contract>) => {
    const res = await apiClient.post<{ message: string; contract: Contract }>('/crm/contracts', input);
    return res.data;
  },

  updateContract: async (id: string, patch: Partial<Contract>) => {
    const res = await apiClient.patch<Contract>(`/crm/contracts/${id}`, patch);
    return res.data;
  },

  deleteContract: async (id: string) => {
    const res = await apiClient.delete<{ message: string }>(`/crm/contracts/${id}`);
    return res.data;
  },

  // ── HRMS Sales Targets ──
  getSalesTargets: async (params: { period?: string; employeeId?: string } = {}) => {
    const res = await apiClient.get<SalesTarget[]>('/crm/sales-targets', { params });
    return res.data;
  },

  createSalesTarget: async (input: Partial<SalesTarget>) => {
    const res = await apiClient.post<SalesTarget>('/crm/sales-targets', input);
    return res.data;
  },

  updateSalesTarget: async (id: string, patch: Partial<SalesTarget>) => {
    const res = await apiClient.patch<SalesTarget>(`/crm/sales-targets/${id}`, patch);
    return res.data;
  },

  // ── Account 360 ──
  getCompany360: async (companyId: string) => {
    const res = await apiClient.get<Company360Response>(`/crm/companies/${companyId}/360`);
    return res.data;
  },

  // ── CRM Settings ──
  getCrmSettings: async () => {
    const res = await apiClient.get<CrmSettings>('/crm/settings');
    return res.data;
  },

  updateCrmSettings: async (patch: Partial<CrmSettings>) => {
    const res = await apiClient.patch<{ message: string; settings: CrmSettings }>('/crm/settings', patch);
    return res.data;
  },

  // ── Data Export ──
  exportCrmData: async (entity: 'leads' | 'deals' | 'quotes' | 'contacts' | 'companies') => {
    const res = await apiClient.get<Blob>('/crm/export', {
      params: { entity },
      responseType: 'blob',
    });
    return res.data;
  },

  // ── CRM AI Suite (Phase 7) ──
  getDealAiScore: async (dealId: string) => {
    const res = await apiClient.post<DealRiskAiResponse>(`/crm/ai/deal-score/${dealId}`);
    return res.data;
  },

  getDealAiRisk: async (dealId: string) => {
    const res = await apiClient.post<DealRiskAiResponse>(`/crm/ai/deal-risk/${dealId}`);
    return res.data;
  },

  getLeadAiScore: async (leadId: string) => {
    const res = await apiClient.post<LeadScoreAiResponse>(`/crm/ai/lead-score/${leadId}`);
    return res.data;
  },

  getLeadAiEnrichment: async (leadId: string) => {
    const res = await apiClient.post<LeadAiEnrichment>(`/crm/ai/lead-enrich/${leadId}`);
    return res.data;
  },

  getNextBestAction: async (entityType: string, entityId: string) => {
    const res = await apiClient.post<NextBestActionResponse>('/crm/ai/next-best-action', {
      entityType,
      entityId,
    });
    return res.data;
  },

  assistEmail: async (data: {
    mode?: 'draft' | 'reply';
    recipientName?: string;
    companyName?: string;
    context?: string;
    incomingEmail?: string;
    goal?: string;
    tone?: string;
  }) => {
    const res = await apiClient.post<EmailAssistResponse>('/crm/ai/email-assist', data);
    return res.data;
  },

  draftSalesEmail: async (data: { recipientName: string; companyName?: string; context: string; goal: string; tone?: string }) => {
    const res = await apiClient.post<DraftEmailResponse>('/crm/ai/draft-email', data);
    return res.data;
  },

  extractMeetingNotes: async (data: { notes: string; dealId?: string; leadId?: string; stage?: string }) => {
    const res = await apiClient.post<MeetingNotesExtractResponse>('/crm/ai/meeting-notes', data);
    return res.data;
  },

  askCrm: async (prompt: string, entityType?: string) => {
    const res = await apiClient.post<AskCrmSearchResponse>('/crm/ai/ask-crm', { prompt, entityType });
    return res.data;
  },

  querySalesCopilot: async (prompt: string) => {
    const res = await apiClient.post<SalesCopilotResponse>('/crm/ai/copilot', { prompt });
    return res.data;
  },

  getDuplicateSuggestions: async (entityType: 'lead' | 'contact' | 'company', entityId: string) => {
    const res = await apiClient.post<DuplicateMergeResponse>('/crm/ai/duplicate-suggestions', {
      entityType,
      entityId,
    });
    return res.data;
  },

  buildQuoteAi: async (prompt: string, dealId?: string, companyId?: string) => {
    const res = await apiClient.post<QuoteBuilderResponse>('/crm/ai/quote-builder', {
      prompt,
      dealId,
      companyId,
    });
    return res.data;
  },

  getForecastNarrative: async (period?: string) => {
    const res = await apiClient.post<ForecastNarrativeResponse>('/crm/ai/forecast-narrative', { period });
    return res.data;
  },

  getAccount360AiSummary: async (companyId: string) => {
    const res = await apiClient.post<Account360AiSummaryResponse>(`/crm/ai/account-360-summary/${companyId}`);
    return res.data;
  },

  getDailyBriefing: async () => {
    const res = await apiClient.get<DailyBriefingResponse>('/crm/ai/daily-briefing');
    return res.data;
  },

  getAiInsights: async (params: { entityType?: string; entityId?: string; insightType?: string; status?: string; limit?: number } = {}) => {
    const res = await apiClient.get<AIInsightRecord[]>('/crm/ai/insights', { params });
    return res.data;
  },

  submitInsightFeedback: async (id: string, feedback: { action: 'accepted' | 'dismissed' | 'edited'; notes?: string; editedPayload?: any }) => {
    const res = await apiClient.post<{ message: string; insight: AIInsightRecord }>(`/crm/ai/insights/${id}/feedback`, feedback);
    return res.data;
  },

  // ── Phase 4 + 5: Email Templates ──
  getEmailTemplates: async (params: { category?: string; search?: string } = {}) => {
    const res = await apiClient.get<{ templates: EmailTemplate[] }>('/crm/templates', { params });
    return res.data;
  },

  getEmailTemplate: async (id: string) => {
    const res = await apiClient.get<EmailTemplate>(`/crm/templates/${id}`);
    return res.data;
  },

  createEmailTemplate: async (input: Partial<EmailTemplate>) => {
    const res = await apiClient.post<{ message: string; template: EmailTemplate }>('/crm/templates', input);
    return res.data;
  },

  updateEmailTemplate: async (id: string, patch: Partial<EmailTemplate>) => {
    const res = await apiClient.patch<{ message: string; template: EmailTemplate }>(`/crm/templates/${id}`, patch);
    return res.data;
  },

  deleteEmailTemplate: async (id: string) => {
    const res = await apiClient.delete<{ message: string }>(`/crm/templates/${id}`);
    return res.data;
  },

  sendTemplatedEmail: async (data: {
    templateId?: string;
    recipientEmail: string;
    subject?: string;
    bodyHtml?: string;
    relatedToType?: string;
    relatedToId?: string;
    context?: any;
  }) => {
    const res = await apiClient.post<{ message: string; result: any }>('/crm/templates/send', data);
    return res.data;
  },

  // ── Follow-Up Sequences ──
  getSequences: async (params: { targetEntityType?: string; search?: string } = {}) => {
    const res = await apiClient.get<{ sequences: FollowUpSequence[] }>('/crm/sequences', { params });
    return res.data;
  },

  createSequence: async (input: Partial<FollowUpSequence>) => {
    const res = await apiClient.post<{ message: string; sequence: FollowUpSequence }>('/crm/sequences', input);
    return res.data;
  },

  updateSequence: async (id: string, patch: Partial<FollowUpSequence>) => {
    const res = await apiClient.patch<{ message: string; sequence: FollowUpSequence }>(`/crm/sequences/${id}`, patch);
    return res.data;
  },

  deleteSequence: async (id: string) => {
    const res = await apiClient.delete<{ message: string }>(`/crm/sequences/${id}`);
    return res.data;
  },

  enrollInSequence: async (data: { sequenceId: string; targetEntityType: string; targetEntityId: string }) => {
    const res = await apiClient.post<{ message: string; enrollment: SequenceEnrollment }>('/crm/sequences/enroll', data);
    return res.data;
  },

  advanceSequenceStep: async (enrollmentId: string) => {
    const res = await apiClient.post<{ message: string; enrollment: SequenceEnrollment }>(`/crm/sequences/advance/${enrollmentId}`);
    return res.data;
  },

  // ── Workflow Engine & Visual Builder ──
  getWorkflows: async (params: { targetEntity?: string; isActive?: boolean; search?: string } = {}) => {
    const res = await apiClient.get<{ workflows: CrmWorkflow[] }>('/crm/workflows', { params });
    return res.data;
  },

  getWorkflow: async (id: string) => {
    const res = await apiClient.get<CrmWorkflow>(`/crm/workflows/${id}`);
    return res.data;
  },

  createWorkflow: async (input: Partial<CrmWorkflow>) => {
    const res = await apiClient.post<{ message: string; workflow: CrmWorkflow }>('/crm/workflows', input);
    return res.data;
  },

  updateWorkflow: async (id: string, patch: Partial<CrmWorkflow>) => {
    const res = await apiClient.patch<{ message: string; workflow: CrmWorkflow }>(`/crm/workflows/${id}`, patch);
    return res.data;
  },

  deleteWorkflow: async (id: string) => {
    const res = await apiClient.delete<{ message: string }>(`/crm/workflows/${id}`);
    return res.data;
  },

  testRunWorkflow: async (id: string, targetId?: string) => {
    const res = await apiClient.post<{ message: string; executionResults: any[] }>(`/crm/workflows/${id}/test-run`, { targetId });
    return res.data;
  },

  getWorkflowRunLogs: async (params: { workflowId?: string; status?: string; page?: number; limit?: number } = {}) => {
    const res = await apiClient.get<{ logs: CrmWorkflowRunLog[]; pagination: { total: number; page: number; limit: number; totalPages: number } }>('/crm/workflows/run-logs', { params });
    return res.data;
  },

  // ── Support Tickets & SLA Timers ──
  getTickets: async (params: {
    status?: string;
    priority?: string;
    category?: string;
    companyId?: string;
    assignedTo?: string;
    search?: string;
    page?: number;
    limit?: number;
  } = {}) => {
    const res = await apiClient.get<{ tickets: Ticket[]; pagination: { total: number; page: number; limit: number; totalPages: number } }>('/crm/tickets', { params });
    return res.data;
  },

  getTicket: async (id: string) => {
    const res = await apiClient.get<Ticket>(`/crm/tickets/${id}`);
    return res.data;
  },

  createTicket: async (input: Partial<Ticket> & { initialMessage?: string }) => {
    const res = await apiClient.post<{ message: string; ticket: Ticket }>('/crm/tickets', input);
    return res.data;
  },

  updateTicket: async (id: string, patch: Partial<Ticket>) => {
    const res = await apiClient.patch<{ message: string; ticket: Ticket }>(`/crm/tickets/${id}`, patch);
    return res.data;
  },

  addTicketMessage: async (id: string, data: { content: string; isInternalNote?: boolean }) => {
    const res = await apiClient.post<{ message: string; ticket: Ticket }>(`/crm/tickets/${id}/messages`, data);
    return res.data;
  },

  addTicketAttachment: async (id: string, data: { fileName: string; fileUrl: string; fileSize?: number; fileType?: string }) => {
    const res = await apiClient.post<{ message: string; ticket: Ticket }>(`/crm/tickets/${id}/attachments`, data);
    return res.data;
  },

  // ── Notification Centre & Escalation ──
  getNotifications: async (params: { isRead?: boolean; limit?: number } = {}) => {
    const res = await apiClient.get<{ notifications: CrmNotification[]; unreadCount: number }>('/crm/notifications', { params });
    return res.data;
  },

  markNotificationRead: async (id: string) => {
    const res = await apiClient.patch<{ message: string; notification: CrmNotification }>(`/crm/notifications/${id}/read`);
    return res.data;
  },

  markAllNotificationsRead: async () => {
    const res = await apiClient.post<{ message: string }>('/crm/notifications/mark-all-read');
    return res.data;
  },

  scanEscalations: async () => {
    const res = await apiClient.post<{ message: string; tasksEscalated: number; ticketsBreached: number }>('/crm/notifications/scan-escalations');
    return res.data;
  },

  // ── Phase 6 Analytics Suite ──
  getAnalyticsOverview: async (params: Record<string, any> = {}) => {
    const res = await apiClient.get<{ success: boolean; data: any }>('/crm/analytics/overview', { params });
    return res.data.data;
  },

  getForecast: async (params: Record<string, any> = {}) => {
    const res = await apiClient.get<{ success: boolean; data: WeightedForecastData }>('/crm/analytics/forecast', { params });
    return res.data.data;
  },

  getQuotaAttainment: async (params: Record<string, any> = {}) => {
    const res = await apiClient.get<{ success: boolean; data: QuotaAttainmentData }>('/crm/analytics/quota', { params });
    return res.data.data;
  },

  getFunnelVelocity: async (params: Record<string, any> = {}) => {
    const res = await apiClient.get<{ success: boolean; data: FunnelVelocityData }>('/crm/analytics/funnel-velocity', { params });
    return res.data.data;
  },

  getWinLoss: async (params: Record<string, any> = {}) => {
    const res = await apiClient.get<{ success: boolean; data: WinLossData }>('/crm/analytics/win-loss', { params });
    return res.data.data;
  },

  getLeaderboard: async (params: Record<string, any> = {}) => {
    const res = await apiClient.get<{ success: boolean; data: LeaderboardItem[] }>('/crm/analytics/leaderboard', { params });
    return res.data.data;
  },

  previewDigest: async () => {
    const res = await apiClient.get<{ success: boolean; digestData: WeeklyDigestData; html: string }>('/crm/analytics/digest/preview');
    return res.data;
  },

  sendWeeklyDigest: async (recipients?: string[]) => {
    const res = await apiClient.post<{ success: boolean; message: string; result: any }>('/crm/analytics/digest/send', { recipients });
    return res.data;
  },

  downloadAnalyticsCsv: async (type: string, params: Record<string, any> = {}) => {
    const res = await apiClient.get('/crm/analytics/export', {
      params: { type, ...params },
      responseType: 'blob',
    });
    const url = window.URL.createObjectURL(new Blob([res.data]));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `crm_analytics_${type}_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    link.remove();
  },

  // ── Saved Reports ──
  getSavedReports: async () => {
    const res = await apiClient.get<{ success: boolean; data: CrmSavedReport[] }>('/crm/reports');
    return res.data.data;
  },

  getSavedReport: async (id: string) => {
    const res = await apiClient.get<{ success: boolean; data: CrmSavedReport }>(`/crm/reports/${id}`);
    return res.data.data;
  },

  createSavedReport: async (input: CrmSavedReportInput) => {
    const res = await apiClient.post<{ success: boolean; data: CrmSavedReport }>('/crm/reports', input);
    return res.data.data;
  },

  updateSavedReport: async (id: string, patch: Partial<CrmSavedReportInput>) => {
    const res = await apiClient.patch<{ success: boolean; data: CrmSavedReport }>(`/crm/reports/${id}`, patch);
    return res.data.data;
  },

  deleteSavedReport: async (id: string) => {
    const res = await apiClient.delete<{ success: boolean; message: string }>(`/crm/reports/${id}`);
    return res.data;
  },

  runSavedReport: async (id: string) => {
    const res = await apiClient.post<{ success: boolean; report: CrmSavedReport; result: any; executedAt: string }>(`/crm/reports/${id}/run`);
    return res.data;
  },
};

// Stage ordering helper
export const stageOrder = (stage: string): number => {
  const order = ['new', 'contacted', 'qualified', 'proposal', 'negotiation', 'won', 'lost'];
  const idx = order.indexOf(stage);
  return idx === -1 ? 99 : idx;
};
