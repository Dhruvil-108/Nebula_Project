import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'react-toastify';
import { crmApi } from '../lib/crmApi';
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
  WeightedForecastData,
  QuotaAttainmentData,
  FunnelVelocityData,
  WinLossData,
  LeaderboardItem,
  WeeklyDigestData,
  CrmSavedReport,
  CrmSavedReportInput,
} from '../types/crm';

// ─────────────────────────────────────────────────────────
// Query Key Factory
// ─────────────────────────────────────────────────────────
export const crmKeys = {
  all: ['crm'] as const,
  leads: ['crm', 'leads'] as const,
  lead: (id: string) => ['crm', 'lead', id] as const,
  contacts: ['crm', 'contacts'] as const,
  contact: (id: string) => ['crm', 'contact', id] as const,
  companies: ['crm', 'companies'] as const,
  company: (id: string) => ['crm', 'company', id] as const,
  company360: (id: string) => ['crm', 'company-360', id] as const,
  deals: ['crm', 'deals'] as const,
  deal: (id: string) => ['crm', 'deal', id] as const,
  pipeline: (pipelineId?: string) => ['crm', 'pipeline', pipelineId || 'default'] as const,
  pipelines: ['crm', 'pipelines'] as const,
  customFields: (entityType?: string) => ['crm', 'custom-fields', entityType || 'all'] as const,
  teams: ['crm', 'teams'] as const,
  territories: ['crm', 'territories'] as const,
  assignmentRules: (entityType?: string) => ['crm', 'assignment-rules', entityType || 'all'] as const,
  campaigns: ['crm', 'campaigns'] as const,
  activities: (type: string, id: string) => ['crm', 'activities', type, id] as const,
  summary: ['crm', 'summary'] as const,
  quotes: ['crm', 'quotes'] as const,
  quote: (id: string) => ['crm', 'quote', id] as const,
  approvalInbox: ['crm', 'quotes', 'approval-inbox'] as const,
  products: ['crm', 'products'] as const,
  pricebooks: ['crm', 'pricebooks'] as const,
  taxCodes: ['crm', 'tax-codes'] as const,
  orders: ['crm', 'orders'] as const,
  order: (id: string) => ['crm', 'order', id] as const,
  invoices: ['crm', 'invoices'] as const,
  invoice: (id: string) => ['crm', 'invoice', id] as const,
  contracts: ['crm', 'contracts'] as const,
  contract: (id: string) => ['crm', 'contract', id] as const,
  salesTargets: ['crm', 'sales-targets'] as const,
  settings: ['crm', 'settings'] as const,
  templates: ['crm', 'templates'] as const,
  sequences: ['crm', 'sequences'] as const,
  workflows: ['crm', 'workflows'] as const,
  workflowRunLogs: ['crm', 'workflow-run-logs'] as const,
  tickets: ['crm', 'tickets'] as const,
  ticket: (id: string) => ['crm', 'ticket', id] as const,
  notifications: ['crm', 'notifications'] as const,
  analyticsOverview: (params?: any) => ['crm', 'analytics', 'overview', params] as const,
  forecast: (params?: any) => ['crm', 'analytics', 'forecast', params] as const,
  quotaAttainment: (params?: any) => ['crm', 'analytics', 'quota', params] as const,
  funnelVelocity: (params?: any) => ['crm', 'analytics', 'funnel-velocity', params] as const,
  winLoss: (params?: any) => ['crm', 'analytics', 'win-loss', params] as const,
  leaderboard: (params?: any) => ['crm', 'analytics', 'leaderboard', params] as const,
  digestPreview: ['crm', 'analytics', 'digest', 'preview'] as const,
  savedReports: ['crm', 'reports'] as const,
  savedReport: (id: string) => ['crm', 'reports', id] as const,
};

const getErrMessage = (err: unknown, fallback: string) => {
  const e = err as { response?: { data?: { error?: string; detail?: string; message?: string } }; message?: string };
  return e.response?.data?.error || e.response?.data?.detail || e.response?.data?.message || e.message || fallback;
};

// ─────────────────────────────────────────────────────────
// Leads
// ─────────────────────────────────────────────────────────
export const useLeads = (params: { status?: string; owner?: string; source?: string; campaignId?: string; search?: string } = {}) =>
  useQuery<Awaited<ReturnType<typeof crmApi.getLeads>>, Error>({
    queryKey: [...crmKeys.leads, params],
    queryFn: () => crmApi.getLeads(params),
  });

export const useLead = (id: string | null) =>
  useQuery<Lead, Error>({
    queryKey: crmKeys.lead(id || ''),
    queryFn: () => crmApi.getLead(id as string),
    enabled: !!id,
  });

export const useCreateLead = () => {
  const qc = useQueryClient();
  return useMutation<Lead, Error, LeadInput>({
    mutationFn: (input) => crmApi.createLead(input),
    onSuccess: (lead) => {
      toast.success(`Lead "${lead.leadName}" created.`);
      qc.invalidateQueries({ queryKey: crmKeys.leads });
      qc.invalidateQueries({ queryKey: crmKeys.summary });
    },
    onError: (err) => toast.error(getErrMessage(err, 'Failed to create lead.')),
  });
};

export const useUpdateLead = () => {
  const qc = useQueryClient();
  return useMutation<Lead, Error, { id: string; patch: Partial<LeadInput> }>({
    mutationFn: ({ id, patch }) => crmApi.updateLead(id, patch),
    onSuccess: (lead) => {
      qc.invalidateQueries({ queryKey: crmKeys.leads });
      qc.invalidateQueries({ queryKey: crmKeys.lead(lead._id) });
      qc.invalidateQueries({ queryKey: crmKeys.summary });
    },
    onError: (err) => toast.error(getErrMessage(err, 'Failed to update lead.')),
  });
};

export const useDeleteLead = () => {
  const qc = useQueryClient();
  return useMutation<{ message: string }, Error, string>({
    mutationFn: (id) => crmApi.deleteLead(id),
    onSuccess: () => {
      toast.info('Lead deleted.');
      qc.invalidateQueries({ queryKey: crmKeys.leads });
      qc.invalidateQueries({ queryKey: crmKeys.summary });
    },
    onError: (err) => toast.error(getErrMessage(err, 'Failed to delete lead.')),
  });
};

export const useConvertLead = () => {
  const qc = useQueryClient();
  return useMutation<
    { message: string; contact: { _id: string }; deal: { _id: string } },
    Error,
    { id: string; dealAmount?: number }
  >({
    mutationFn: ({ id, dealAmount }) => crmApi.convertLead(id, dealAmount),
    onSuccess: () => {
      toast.success('Lead converted to Contact + Deal.');
      qc.invalidateQueries({ queryKey: crmKeys.leads });
      qc.invalidateQueries({ queryKey: crmKeys.contacts });
      qc.invalidateQueries({ queryKey: crmKeys.companies });
      qc.invalidateQueries({ queryKey: ['crm', 'pipeline'] });
      qc.invalidateQueries({ queryKey: crmKeys.deals });
      qc.invalidateQueries({ queryKey: crmKeys.summary });
    },
    onError: (err) => toast.error(getErrMessage(err, 'Lead conversion failed.')),
  });
};

// ─────────────────────────────────────────────────────────
// Contacts
// ─────────────────────────────────────────────────────────
export const useContacts = (params: { search?: string; companyId?: string } = {}) =>
  useQuery<Awaited<ReturnType<typeof crmApi.getContacts>>, Error>({
    queryKey: [...crmKeys.contacts, params],
    queryFn: () => crmApi.getContacts(params),
  });

export const useContact = (id: string | null) =>
  useQuery<Awaited<ReturnType<typeof crmApi.getContact>>, Error>({
    queryKey: crmKeys.contact(id || ''),
    queryFn: () => crmApi.getContact(id as string),
    enabled: !!id,
  });

export const useCreateContact = () => {
  const qc = useQueryClient();
  return useMutation<Awaited<ReturnType<typeof crmApi.createContact>>, Error, ContactInput>({
    mutationFn: (input) => crmApi.createContact(input),
    onSuccess: (contact) => {
      toast.success(`Contact "${contact.fullName}" created.`);
      qc.invalidateQueries({ queryKey: crmKeys.contacts });
      qc.invalidateQueries({ queryKey: crmKeys.companies });
    },
    onError: (err) => toast.error(getErrMessage(err, 'Failed to create contact.')),
  });
};

export const useUpdateContact = () => {
  const qc = useQueryClient();
  return useMutation<
    Awaited<ReturnType<typeof crmApi.updateContact>>,
    Error,
    { id: string; patch: Partial<ContactInput> }
  >({
    mutationFn: ({ id, patch }) => crmApi.updateContact(id, patch),
    onSuccess: (contact) => {
      qc.invalidateQueries({ queryKey: crmKeys.contacts });
      qc.invalidateQueries({ queryKey: crmKeys.contact(contact._id) });
      qc.invalidateQueries({ queryKey: crmKeys.companies });
    },
    onError: (err) => toast.error(getErrMessage(err, 'Failed to update contact.')),
  });
};

export const useDeleteContact = () => {
  const qc = useQueryClient();
  return useMutation<{ message: string }, Error, string>({
    mutationFn: (id) => crmApi.deleteContact(id),
    onSuccess: () => {
      toast.info('Contact deleted.');
      qc.invalidateQueries({ queryKey: crmKeys.contacts });
      qc.invalidateQueries({ queryKey: crmKeys.companies });
      qc.invalidateQueries({ queryKey: crmKeys.deals });
    },
    onError: (err) => toast.error(getErrMessage(err, 'Failed to delete contact.')),
  });
};

// ─────────────────────────────────────────────────────────
// Companies
// ─────────────────────────────────────────────────────────
export const useCompanies = (params: { search?: string } = {}) =>
  useQuery<Awaited<ReturnType<typeof crmApi.getCompanies>>, Error>({
    queryKey: [...crmKeys.companies, params],
    queryFn: () => crmApi.getCompanies(params),
  });

export const useCompany = (id: string | null) =>
  useQuery<Awaited<ReturnType<typeof crmApi.getCompany>>, Error>({
    queryKey: crmKeys.company(id || ''),
    queryFn: () => crmApi.getCompany(id as string),
    enabled: !!id,
  });

export const useCreateCompany = () => {
  const qc = useQueryClient();
  return useMutation<Awaited<ReturnType<typeof crmApi.createCompany>>, Error, CompanyInput>({
    mutationFn: (input) => crmApi.createCompany(input),
    onSuccess: (company) => {
      toast.success(`Company "${company.name}" created.`);
      qc.invalidateQueries({ queryKey: crmKeys.companies });
    },
    onError: (err) => toast.error(getErrMessage(err, 'Failed to create company.')),
  });
};

export const useUpdateCompany = () => {
  const qc = useQueryClient();
  return useMutation<
    Awaited<ReturnType<typeof crmApi.updateCompany>>,
    Error,
    { id: string; patch: Partial<CompanyInput> }
  >({
    mutationFn: ({ id, patch }) => crmApi.updateCompany(id, patch),
    onSuccess: (company) => {
      qc.invalidateQueries({ queryKey: crmKeys.companies });
      qc.invalidateQueries({ queryKey: crmKeys.company(company._id) });
    },
    onError: (err) => toast.error(getErrMessage(err, 'Failed to update company.')),
  });
};

export const useDeleteCompany = () => {
  const qc = useQueryClient();
  return useMutation<{ message: string }, Error, string>({
    mutationFn: (id) => crmApi.deleteCompany(id),
    onSuccess: () => {
      toast.info('Company deleted.');
      qc.invalidateQueries({ queryKey: crmKeys.companies });
      qc.invalidateQueries({ queryKey: crmKeys.contacts });
      qc.invalidateQueries({ queryKey: crmKeys.deals });
    },
    onError: (err) => toast.error(getErrMessage(err, 'Failed to delete company.')),
  });
};

// ─────────────────────────────────────────────────────────
// Deals + Pipeline
// ─────────────────────────────────────────────────────────
export const usePipeline = (pipelineId?: string) =>
  useQuery<{ pipelineId: string; stages: PipelineStageConfig[]; columns: DealPipeline }, Error>({
    queryKey: crmKeys.pipeline(pipelineId),
    queryFn: () => crmApi.getPipeline(pipelineId),
  });

export const useDeals = (params: { stage?: string; salesperson?: string; pipelineId?: string; campaignId?: string; search?: string } = {}) =>
  useQuery<Awaited<ReturnType<typeof crmApi.getDeals>>, Error>({
    queryKey: [...crmKeys.deals, params],
    queryFn: () => crmApi.getDeals(params),
  });

export const useDeal = (id: string | null) =>
  useQuery<Awaited<ReturnType<typeof crmApi.getDeal>>, Error>({
    queryKey: crmKeys.deal(id || ''),
    queryFn: () => crmApi.getDeal(id as string),
    enabled: !!id,
  });

export const useCreateDeal = () => {
  const qc = useQueryClient();
  return useMutation<Awaited<ReturnType<typeof crmApi.createDeal>>, Error, DealInput>({
    mutationFn: (input) => crmApi.createDeal(input),
    onSuccess: (deal) => {
      toast.success(`Deal "${deal.dealName}" created.`);
      qc.invalidateQueries({ queryKey: ['crm', 'pipeline'] });
      qc.invalidateQueries({ queryKey: crmKeys.deals });
      qc.invalidateQueries({ queryKey: crmKeys.summary });
    },
    onError: (err) => toast.error(getErrMessage(err, 'Failed to create deal.')),
  });
};

export const useUpdateDeal = () => {
  const qc = useQueryClient();
  return useMutation<Deal, Error, { id: string; patch: Partial<DealInput> }>({
    mutationFn: ({ id, patch }) => crmApi.updateDeal(id, patch),
    onSuccess: (deal) => {
      qc.invalidateQueries({ queryKey: ['crm', 'pipeline'] });
      qc.invalidateQueries({ queryKey: crmKeys.deals });
      qc.invalidateQueries({ queryKey: crmKeys.deal(deal._id) });
      qc.invalidateQueries({ queryKey: crmKeys.summary });
    },
    onError: (err) => toast.error(getErrMessage(err, 'Failed to update deal.')),
  });
};

/**
 * Stage-move mutation with optimistic pipeline update & lost-reason support.
 */
export const useMoveDealStage = (pipelineId?: string) => {
  const qc = useQueryClient();

  return useMutation<
    Deal,
    Error,
    { dealId: string; fromStage: string; toStage: string; lostReason?: string; competitor?: string }
  >({
    mutationFn: ({ dealId, toStage, lostReason, competitor }) =>
      crmApi.updateDeal(dealId, { stage: toStage, lostReason, competitor }),

    onSuccess: (deal) => {
      qc.invalidateQueries({ queryKey: ['crm', 'pipeline'] });
      qc.invalidateQueries({ queryKey: crmKeys.deals });
      qc.invalidateQueries({ queryKey: crmKeys.summary });
      if (deal.stage === 'won' || deal.stage === 'lost') {
        toast.success(`Deal marked ${deal.stage}.`);
      }
    },
    onError: (err) => toast.error(getErrMessage(err, 'Failed to move deal.')),
  });
};

export const useDeleteDeal = () => {
  const qc = useQueryClient();
  return useMutation<{ message: string }, Error, string>({
    mutationFn: (id) => crmApi.deleteDeal(id),
    onSuccess: () => {
      toast.info('Deal deleted.');
      qc.invalidateQueries({ queryKey: ['crm', 'pipeline'] });
      qc.invalidateQueries({ queryKey: crmKeys.deals });
      qc.invalidateQueries({ queryKey: crmKeys.summary });
    },
    onError: (err) => toast.error(getErrMessage(err, 'Failed to delete deal.')),
  });
};

// ─────────────────────────────────────────────────────────
// Configurable Pipelines
// ─────────────────────────────────────────────────────────
export const usePipelines = () =>
  useQuery<PipelineWithStages[], Error>({
    queryKey: crmKeys.pipelines,
    queryFn: () => crmApi.getPipelines(),
  });

export const useCreatePipeline = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { name: string; description?: string; isDefault?: boolean; stages?: Partial<PipelineStageConfig>[] }) =>
      crmApi.createPipeline(input),
    onSuccess: () => {
      toast.success('Pipeline created.');
      qc.invalidateQueries({ queryKey: crmKeys.pipelines });
    },
    onError: (err) => toast.error(getErrMessage(err, 'Failed to create pipeline.')),
  });
};

export const useUpdatePipeline = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: any }) => crmApi.updatePipeline(id, patch),
    onSuccess: () => {
      toast.success('Pipeline updated.');
      qc.invalidateQueries({ queryKey: crmKeys.pipelines });
      qc.invalidateQueries({ queryKey: ['crm', 'pipeline'] });
    },
    onError: (err) => toast.error(getErrMessage(err, 'Failed to update pipeline.')),
  });
};

export const useDeletePipeline = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => crmApi.deletePipeline(id),
    onSuccess: () => {
      toast.info('Pipeline deleted.');
      qc.invalidateQueries({ queryKey: crmKeys.pipelines });
    },
    onError: (err) => toast.error(getErrMessage(err, 'Failed to delete pipeline.')),
  });
};

// ─────────────────────────────────────────────────────────
// Custom Fields
// ─────────────────────────────────────────────────────────
export const useCustomFields = (entityType?: string) =>
  useQuery<CustomFieldDef[], Error>({
    queryKey: crmKeys.customFields(entityType),
    queryFn: () => crmApi.getCustomFields(entityType),
  });

export const useCreateCustomField = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: Partial<CustomFieldDef>) => crmApi.createCustomField(input),
    onSuccess: () => {
      toast.success('Custom field created.');
      qc.invalidateQueries({ queryKey: ['crm', 'custom-fields'] });
    },
    onError: (err) => toast.error(getErrMessage(err, 'Failed to create custom field.')),
  });
};

export const useDeleteCustomField = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => crmApi.deleteCustomField(id),
    onSuccess: () => {
      toast.info('Custom field deleted.');
      qc.invalidateQueries({ queryKey: ['crm', 'custom-fields'] });
    },
    onError: (err) => toast.error(getErrMessage(err, 'Failed to delete custom field.')),
  });
};

// ─────────────────────────────────────────────────────────
// Teams, Territories, and Assignment Rules
// ─────────────────────────────────────────────────────────
export const useSalesTeams = () =>
  useQuery<SalesTeam[], Error>({
    queryKey: crmKeys.teams,
    queryFn: () => crmApi.getTeams(),
  });

export const useCreateSalesTeam = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { name: string; description?: string; leaderId?: string; memberIds?: string[] }) =>
      crmApi.createTeam(input),
    onSuccess: () => {
      toast.success('Sales team created.');
      qc.invalidateQueries({ queryKey: crmKeys.teams });
    },
    onError: (err) => toast.error(getErrMessage(err, 'Failed to create sales team.')),
  });
};

export const useDeleteSalesTeam = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => crmApi.deleteTeam(id),
    onSuccess: () => {
      toast.info('Sales team deleted.');
      qc.invalidateQueries({ queryKey: crmKeys.teams });
    },
    onError: (err) => toast.error(getErrMessage(err, 'Failed to delete sales team.')),
  });
};

export const useTerritories = () =>
  useQuery<Territory[], Error>({
    queryKey: crmKeys.territories,
    queryFn: () => crmApi.getTerritories(),
  });

export const useCreateTerritory = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { name: string; description?: string; criteria?: any; salesTeamId?: string; assignedUserIds?: string[] }) =>
      crmApi.createTerritory(input),
    onSuccess: () => {
      toast.success('Territory created.');
      qc.invalidateQueries({ queryKey: crmKeys.territories });
    },
    onError: (err) => toast.error(getErrMessage(err, 'Failed to create territory.')),
  });
};

export const useDeleteTerritory = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => crmApi.deleteTerritory(id),
    onSuccess: () => {
      toast.info('Territory deleted.');
      qc.invalidateQueries({ queryKey: crmKeys.territories });
    },
    onError: (err) => toast.error(getErrMessage(err, 'Failed to delete territory.')),
  });
};

export const useAssignmentRules = (entityType?: string) =>
  useQuery<AssignmentRule[], Error>({
    queryKey: crmKeys.assignmentRules(entityType),
    queryFn: () => crmApi.getAssignmentRules(entityType),
  });

export const useCreateAssignmentRule = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: Partial<AssignmentRule>) => crmApi.createAssignmentRule(input),
    onSuccess: () => {
      toast.success('Assignment rule created.');
      qc.invalidateQueries({ queryKey: ['crm', 'assignment-rules'] });
    },
    onError: (err) => toast.error(getErrMessage(err, 'Failed to create assignment rule.')),
  });
};

export const useDeleteAssignmentRule = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => crmApi.deleteAssignmentRule(id),
    onSuccess: () => {
      toast.info('Assignment rule deleted.');
      qc.invalidateQueries({ queryKey: ['crm', 'assignment-rules'] });
    },
    onError: (err) => toast.error(getErrMessage(err, 'Failed to delete assignment rule.')),
  });
};

// ─────────────────────────────────────────────────────────
// Campaigns
// ─────────────────────────────────────────────────────────
export const useCampaigns = () =>
  useQuery<Campaign[], Error>({
    queryKey: crmKeys.campaigns,
    queryFn: () => crmApi.getCampaigns(),
  });

export const useCreateCampaign = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: Partial<Campaign>) => crmApi.createCampaign(input),
    onSuccess: () => {
      toast.success('Campaign created.');
      qc.invalidateQueries({ queryKey: crmKeys.campaigns });
    },
    onError: (err) => toast.error(getErrMessage(err, 'Failed to create campaign.')),
  });
};

export const useUpdateCampaign = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: Partial<Campaign> }) => crmApi.updateCampaign(id, patch),
    onSuccess: () => {
      toast.success('Campaign updated.');
      qc.invalidateQueries({ queryKey: crmKeys.campaigns });
    },
    onError: (err) => toast.error(getErrMessage(err, 'Failed to update campaign.')),
  });
};

// ─────────────────────────────────────────────────────────
// CSV Import
// ─────────────────────────────────────────────────────────
export const useImportPreview = () =>
  useMutation<ImportPreviewResponse, Error, { entityType: string; rows: Array<Record<string, any>> }>({
    mutationFn: ({ entityType, rows }) => crmApi.previewImport(entityType, rows),
  });

export const useImportExecute = () => {
  const qc = useQueryClient();
  return useMutation<
    ImportExecuteResponse,
    Error,
    { entityType: string; rows: Array<Record<string, any>>; duplicateStrategy?: 'skip' | 'overwrite' }
  >({
    mutationFn: ({ entityType, rows, duplicateStrategy }) =>
      crmApi.executeImport(entityType, rows, duplicateStrategy),
    onSuccess: (_, vars) => {
      toast.success(`Imported ${vars.entityType} data.`);
      qc.invalidateQueries({ queryKey: ['crm'] });
    },
    onError: (err) => toast.error(getErrMessage(err, 'Import execution failed.')),
  });
};

// ─────────────────────────────────────────────────────────
// Activities
// ─────────────────────────────────────────────────────────
export const useActivities = (relatedToType: string, relatedToId: string) =>
  useQuery<Activity[], Error>({
    queryKey: crmKeys.activities(relatedToType, relatedToId),
    queryFn: () => crmApi.getActivities(relatedToType, relatedToId),
    enabled: !!relatedToId,
  });

export const useCreateActivity = () => {
  const qc = useQueryClient();
  return useMutation<Activity, Error, ActivityInput>({
    mutationFn: (input) => crmApi.createActivity(input),
    onSuccess: (act) => {
      toast.success('Activity logged.');
      qc.invalidateQueries({
        queryKey: crmKeys.activities(act.relatedToType, act.relatedToId),
      });
      if (act.relatedToType === 'lead') {
        qc.invalidateQueries({ queryKey: crmKeys.lead(act.relatedToId) });
      } else if (act.relatedToType === 'deal') {
        qc.invalidateQueries({ queryKey: crmKeys.deal(act.relatedToId) });
      }
    },
    onError: (err) => toast.error(getErrMessage(err, 'Failed to log activity.')),
  });
};

export const useLogActivity = useCreateActivity;

export const useUpdateActivity = () => {
  const qc = useQueryClient();
  return useMutation<Activity, Error, { id: string; patch: { completedAt?: string | null; content?: string; dueDate?: string | null } }>({
    mutationFn: ({ id, patch }) => crmApi.updateActivity(id, patch),
    onSuccess: (act) => {
      toast.success('Activity updated.');
      qc.invalidateQueries({
        queryKey: crmKeys.activities(act.relatedToType, act.relatedToId),
      });
    },
    onError: (err) => toast.error(getErrMessage(err, 'Failed to update activity.')),
  });
};

// ─────────────────────────────────────────────────────────
// Summary
// ─────────────────────────────────────────────────────────
export const useCrmSummary = (options?: { enabled?: boolean }) =>
  useQuery<CrmSummary, Error>({
    queryKey: crmKeys.summary,
    queryFn: () => crmApi.getSummary(),
    enabled: options?.enabled ?? true,
  });

// ─────────────────────────────────────────────────────────
// Quotes & Invoices
// ─────────────────────────────────────────────────────────
export const useQuotes = (params: { status?: string; dealId?: string; companyId?: string; search?: string; page?: number; limit?: number } = {}) =>
  useQuery({
    queryKey: [...crmKeys.quotes, params],
    queryFn: () => crmApi.getQuotes(params),
  });

export const useQuote = (id: string | null) =>
  useQuery({
    queryKey: crmKeys.quote(id || ''),
    queryFn: () => crmApi.getQuote(id as string),
    enabled: !!id,
  });

export const useCreateQuote = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: QuoteInput) => crmApi.createQuote(input),
    onSuccess: (q) => {
      toast.success(`Quote "${q.quoteNumber}" created as draft.`);
      qc.invalidateQueries({ queryKey: crmKeys.quotes });
    },
    onError: (err) => toast.error(getErrMessage(err, 'Failed to create quote.')),
  });
};

export const useUpdateQuote = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: Partial<QuoteInput> }) => crmApi.updateQuote(id, patch),
    onSuccess: (q) => {
      toast.success(`Quote "${q.quoteNumber}" updated.`);
      qc.invalidateQueries({ queryKey: crmKeys.quotes });
      qc.invalidateQueries({ queryKey: crmKeys.quote(q._id) });
    },
    onError: (err) => toast.error(getErrMessage(err, 'Failed to update quote.')),
  });
};

export const useSubmitQuote = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => crmApi.submitQuote(id),
    onSuccess: (res) => {
      toast.success(res.message);
      qc.invalidateQueries({ queryKey: crmKeys.quotes });
      qc.invalidateQueries({ queryKey: crmKeys.quote(res.quote._id) });
    },
    onError: (err) => toast.error(getErrMessage(err, 'Failed to submit quote.')),
  });
};

export const useApproveQuote = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => crmApi.approveQuote(id),
    onSuccess: (res) => {
      toast.success(res.message);
      qc.invalidateQueries({ queryKey: crmKeys.quotes });
      qc.invalidateQueries({ queryKey: crmKeys.quote(res.quote._id) });
    },
    onError: (err) => toast.error(getErrMessage(err, 'Failed to approve quote.')),
  });
};

export const useRejectQuote = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, reason }: { id: string; reason?: string }) => crmApi.rejectQuote(id, reason),
    onSuccess: (res) => {
      toast.info(res.message);
      qc.invalidateQueries({ queryKey: crmKeys.quotes });
      qc.invalidateQueries({ queryKey: crmKeys.quote(res.quote._id) });
    },
    onError: (err) => toast.error(getErrMessage(err, 'Failed to reject quote.')),
  });
};

export const useMarkQuotePaid = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => crmApi.markQuotePaid(id),
    onSuccess: (res) => {
      toast.success(res.message);
      qc.invalidateQueries({ queryKey: crmKeys.quotes });
      qc.invalidateQueries({ queryKey: crmKeys.quote(res.quote._id) });
    },
    onError: (err) => toast.error(getErrMessage(err, 'Failed to mark paid.')),
  });
};

export const useDeleteQuote = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => crmApi.deleteQuote(id),
    onSuccess: () => {
      toast.info('Quote deleted.');
      qc.invalidateQueries({ queryKey: crmKeys.quotes });
    },
    onError: (err) => toast.error(getErrMessage(err, 'Failed to delete quote.')),
  });
};

// ─────────────────────────────────────────────────────────
// CRM Settings
// ─────────────────────────────────────────────────────────
export const useCrmSettings = () =>
  useQuery({
    queryKey: crmKeys.settings,
    queryFn: () => crmApi.getCrmSettings(),
  });

export const useUpdateCrmSettings = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (patch: Partial<CrmSettings>) => crmApi.updateCrmSettings(patch),
    onSuccess: () => {
      toast.success('CRM settings updated.');
      qc.invalidateQueries({ queryKey: crmKeys.settings });
    },
    onError: (err) => toast.error(getErrMessage(err, 'Failed to update settings.')),
  });
};

// ─────────────────────────────────────────────────────────
// Data Export
// ─────────────────────────────────────────────────────────
export const useExportCrmData = () => {
  return useMutation({
    mutationFn: async (entity: 'leads' | 'deals' | 'quotes' | 'contacts' | 'companies') => {
      const blob = await crmApi.exportCrmData(entity);
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `crm_${entity}_${new Date().toISOString().split('T')[0]}.csv`);
      document.body.appendChild(link);
      link.click();
      link.parentNode?.removeChild(link);
      window.URL.revokeObjectURL(url);
    },
    onSuccess: (_, entity) => {
      toast.success(`Exported ${entity} to CSV successfully.`);
    },
    onError: (err) => toast.error(getErrMessage(err, 'Failed to export CRM data.')),
  });
};

// ─────────────────────────────────────────────────────────
// CRM AI Suite (Phase 7)
// ─────────────────────────────────────────────────────────
export const useDealAiScore = (dealId: string | null) =>
  useQuery({
    queryKey: ['crm', 'ai', 'deal', dealId],
    queryFn: () => crmApi.getDealAiRisk(dealId as string),
    enabled: !!dealId,
    staleTime: 1000 * 60 * 15,
  });

export const useDealAiRisk = useDealAiScore;

export const useLeadAiScore = (leadId: string | null) =>
  useQuery({
    queryKey: ['crm', 'ai', 'lead-score', leadId],
    queryFn: () => crmApi.getLeadAiScore(leadId as string),
    enabled: !!leadId,
    staleTime: 1000 * 60 * 15,
  });

export const useLeadAiEnrichment = (leadId: string | null) =>
  useQuery({
    queryKey: ['crm', 'ai', 'lead', leadId],
    queryFn: () => crmApi.getLeadAiEnrichment(leadId as string),
    enabled: !!leadId,
    staleTime: 1000 * 60 * 15,
  });

export const useNextBestAction = (entityType: string, entityId: string | null) =>
  useQuery({
    queryKey: ['crm', 'ai', 'nba', entityType, entityId],
    queryFn: () => crmApi.getNextBestAction(entityType, entityId as string),
    enabled: !!entityId,
    staleTime: 1000 * 60 * 10,
  });

export const useEmailAssist = () => {
  return useMutation({
    mutationFn: (data: {
      mode?: 'draft' | 'reply';
      recipientName?: string;
      companyName?: string;
      context?: string;
      incomingEmail?: string;
      goal?: string;
      tone?: string;
    }) => crmApi.assistEmail(data),
    onError: (err) => toast.error(getErrMessage(err, 'Failed to assist email.')),
  });
};

export const useDraftSalesEmail = () => {
  return useMutation({
    mutationFn: (data: { recipientName: string; companyName?: string; context: string; goal: string; tone?: string }) =>
      crmApi.draftSalesEmail(data),
    onError: (err) => toast.error(getErrMessage(err, 'Failed to draft email.')),
  });
};

export const useExtractMeetingNotes = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: { notes: string; dealId?: string; leadId?: string; stage?: string }) =>
      crmApi.extractMeetingNotes(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['crm', 'activities'] });
      qc.invalidateQueries({ queryKey: ['crm', 'ai', 'insights'] });
    },
    onError: (err) => toast.error(getErrMessage(err, 'Failed to extract meeting notes.')),
  });
};

export const useAskCrm = () => {
  return useMutation({
    mutationFn: ({ prompt, entityType }: { prompt: string; entityType?: string }) =>
      crmApi.askCrm(prompt, entityType),
    onError: (err) => toast.error(getErrMessage(err, 'Ask CRM query failed.')),
  });
};

export const useSalesCopilot = () => {
  return useMutation({
    mutationFn: (prompt: string) => crmApi.querySalesCopilot(prompt),
    onError: (err) => toast.error(getErrMessage(err, 'Sales Copilot query failed.')),
  });
};

export const useDuplicateSuggestions = (entityType: 'lead' | 'contact' | 'company', entityId: string | null) =>
  useQuery({
    queryKey: ['crm', 'ai', 'duplicates', entityType, entityId],
    queryFn: () => crmApi.getDuplicateSuggestions(entityType, entityId as string),
    enabled: !!entityId,
    staleTime: 1000 * 60 * 10,
  });

export const useBuildQuoteAi = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ prompt, dealId, companyId }: { prompt: string; dealId?: string; companyId?: string }) =>
      crmApi.buildQuoteAi(prompt, dealId, companyId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['crm', 'ai', 'insights'] });
    },
    onError: (err) => toast.error(getErrMessage(err, 'Failed to build quote from prompt.')),
  });
};

export const useForecastNarrative = (period?: string) =>
  useQuery({
    queryKey: ['crm', 'ai', 'forecast-narrative', period || 'current_month'],
    queryFn: () => crmApi.getForecastNarrative(period),
    staleTime: 1000 * 60 * 15,
  });

export const useAccount360AiSummary = (companyId: string | null) =>
  useQuery({
    queryKey: ['crm', 'ai', 'account-360', companyId],
    queryFn: () => crmApi.getAccount360AiSummary(companyId as string),
    enabled: !!companyId,
    staleTime: 1000 * 60 * 15,
  });

export const useDailyBriefing = () =>
  useQuery({
    queryKey: ['crm', 'ai', 'daily-briefing'],
    queryFn: () => crmApi.getDailyBriefing(),
    staleTime: 1000 * 60 * 15,
  });

export const useAiInsights = (params: { entityType?: string; entityId?: string; insightType?: string; status?: string; limit?: number } = {}) =>
  useQuery({
    queryKey: ['crm', 'ai', 'insights', params],
    queryFn: () => crmApi.getAiInsights(params),
  });

export const useSubmitInsightFeedback = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, feedback }: { id: string; feedback: { action: 'accepted' | 'dismissed' | 'edited'; notes?: string; editedPayload?: any } }) =>
      crmApi.submitInsightFeedback(id, feedback),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['crm', 'ai', 'insights'] });
      toast.success('Feedback recorded.');
    },
    onError: (err) => toast.error(getErrMessage(err, 'Failed to submit feedback.')),
  });
};

// ─────────────────────────────────────────────────────────
// CPQ Quotes Extensions (Versioning, E-Sign, Approval Inbox)
// ─────────────────────────────────────────────────────────
export const useApprovalInbox = () =>
  useQuery<Quote[], Error>({
    queryKey: crmKeys.approvalInbox,
    queryFn: () => crmApi.getApprovalInbox(),
  });

export const useCreateQuoteVersion = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, overrides }: { id: string; overrides?: Partial<QuoteInput> }) =>
      crmApi.createQuoteVersion(id, overrides),
    onSuccess: (newQ) => {
      toast.success(`New version "${newQ.quoteNumber}" created.`);
      qc.invalidateQueries({ queryKey: crmKeys.quotes });
    },
    onError: (err) => toast.error(getErrMessage(err, 'Failed to create quote version.')),
  });
};

export const useSendQuoteEmail = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data?: { recipientEmail?: string; emailSubject?: string; emailBody?: string } }) =>
      crmApi.sendQuoteEmail(id, data),
    onSuccess: (res) => {
      toast.success(res.message);
      qc.invalidateQueries({ queryKey: crmKeys.quotes });
      qc.invalidateQueries({ queryKey: crmKeys.quote(res.quote._id) });
    },
    onError: (err) => toast.error(getErrMessage(err, 'Failed to send quote.')),
  });
};

export const useESignQuote = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: { signerName: string; signerEmail?: string; signatureData?: string } }) =>
      crmApi.eSignQuote(id, data),
    onSuccess: (res) => {
      toast.success(res.message);
      qc.invalidateQueries({ queryKey: crmKeys.quotes });
      qc.invalidateQueries({ queryKey: crmKeys.quote(res.quote._id) });
      qc.invalidateQueries({ queryKey: crmKeys.deals });
    },
    onError: (err) => toast.error(getErrMessage(err, 'Failed to sign quote.')),
  });
};

export const useCreateSalesOrderFromQuote = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (quoteId: string) => crmApi.createSalesOrderFromQuote(quoteId),
    onSuccess: (res) => {
      toast.success(res.message);
      qc.invalidateQueries({ queryKey: crmKeys.orders });
      qc.invalidateQueries({ queryKey: crmKeys.quotes });
    },
    onError: (err) => toast.error(getErrMessage(err, 'Failed to create sales order.')),
  });
};

// ─────────────────────────────────────────────────────────
// Products, PriceBooks & Tax Codes
// ─────────────────────────────────────────────────────────
export const useProducts = (params: { category?: string; search?: string; activeOnly?: boolean } = {}) =>
  useQuery<Product[], Error>({
    queryKey: [...crmKeys.products, params],
    queryFn: () => crmApi.getProducts(params),
  });

export const useCreateProduct = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: Partial<Product>) => crmApi.createProduct(input),
    onSuccess: (p) => {
      toast.success(`Product "${p.name}" created.`);
      qc.invalidateQueries({ queryKey: crmKeys.products });
    },
    onError: (err) => toast.error(getErrMessage(err, 'Failed to create product.')),
  });
};

export const useUpdateProduct = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: Partial<Product> }) => crmApi.updateProduct(id, patch),
    onSuccess: (p) => {
      toast.success(`Product "${p.name}" updated.`);
      qc.invalidateQueries({ queryKey: crmKeys.products });
    },
    onError: (err) => toast.error(getErrMessage(err, 'Failed to update product.')),
  });
};

export const useDeleteProduct = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => crmApi.deleteProduct(id),
    onSuccess: () => {
      toast.info('Product deleted.');
      qc.invalidateQueries({ queryKey: crmKeys.products });
    },
    onError: (err) => toast.error(getErrMessage(err, 'Failed to delete product.')),
  });
};

export const usePriceBooks = () =>
  useQuery<PriceBook[], Error>({
    queryKey: crmKeys.pricebooks,
    queryFn: () => crmApi.getPriceBooks(),
  });

export const useCreatePriceBook = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: Partial<PriceBook>) => crmApi.createPriceBook(input),
    onSuccess: (pb) => {
      toast.success(`PriceBook "${pb.name}" created.`);
      qc.invalidateQueries({ queryKey: crmKeys.pricebooks });
    },
    onError: (err) => toast.error(getErrMessage(err, 'Failed to create price book.')),
  });
};

export const useUpdatePriceBook = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: Partial<PriceBook> }) => crmApi.updatePriceBook(id, patch),
    onSuccess: (pb) => {
      toast.success(`PriceBook "${pb.name}" updated.`);
      qc.invalidateQueries({ queryKey: crmKeys.pricebooks });
    },
    onError: (err) => toast.error(getErrMessage(err, 'Failed to update price book.')),
  });
};

export const useDeletePriceBook = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => crmApi.deletePriceBook(id),
    onSuccess: () => {
      toast.info('PriceBook deleted.');
      qc.invalidateQueries({ queryKey: crmKeys.pricebooks });
    },
    onError: (err) => toast.error(getErrMessage(err, 'Failed to delete price book.')),
  });
};

export const useTaxCodes = () =>
  useQuery<TaxCode[], Error>({
    queryKey: crmKeys.taxCodes,
    queryFn: () => crmApi.getTaxCodes(),
  });

// ─────────────────────────────────────────────────────────
// Sales Orders
// ─────────────────────────────────────────────────────────
export const useSalesOrders = (params: { status?: string; dealId?: string; companyId?: string; search?: string; page?: number; limit?: number } = {}) =>
  useQuery({
    queryKey: [...crmKeys.orders, params],
    queryFn: () => crmApi.getSalesOrders(params),
  });

export const useSalesOrder = (id: string | null) =>
  useQuery({
    queryKey: crmKeys.order(id || ''),
    queryFn: () => crmApi.getSalesOrder(id as string),
    enabled: !!id,
  });

export const useConfirmSalesOrder = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => crmApi.confirmSalesOrder(id),
    onSuccess: (res) => {
      toast.success(res.message);
      qc.invalidateQueries({ queryKey: crmKeys.orders });
      qc.invalidateQueries({ queryKey: crmKeys.order(res.order._id) });
    },
    onError: (err) => toast.error(getErrMessage(err, 'Failed to confirm order.')),
  });
};

export const useCancelSalesOrder = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, reason }: { id: string; reason?: string }) => crmApi.cancelSalesOrder(id, reason),
    onSuccess: (res) => {
      toast.info(res.message);
      qc.invalidateQueries({ queryKey: crmKeys.orders });
      qc.invalidateQueries({ queryKey: crmKeys.order(res.order._id) });
    },
    onError: (err) => toast.error(getErrMessage(err, 'Failed to cancel order.')),
  });
};

// ─────────────────────────────────────────────────────────
// Invoices & Payment Tracking
// ─────────────────────────────────────────────────────────
export const useInvoices = (params: { status?: string; dealId?: string; companyId?: string; search?: string; page?: number; limit?: number } = {}) =>
  useQuery({
    queryKey: [...crmKeys.invoices, params],
    queryFn: () => crmApi.getInvoices(params),
  });

export const useInvoice = (id: string | null) =>
  useQuery({
    queryKey: crmKeys.invoice(id || ''),
    queryFn: () => crmApi.getInvoice(id as string),
    enabled: !!id,
  });

export const useCreateInvoice = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { salesOrderId?: string; quoteId?: string; dueDate?: string; paymentTermsDays?: number; notes?: string }) =>
      crmApi.createInvoice(input),
    onSuccess: (res) => {
      toast.success(res.message);
      qc.invalidateQueries({ queryKey: crmKeys.invoices });
    },
    onError: (err) => toast.error(getErrMessage(err, 'Failed to create invoice.')),
  });
};

export const useRecordInvoicePayment = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ invoiceId, payment }: { invoiceId: string; payment: { amount: number; paymentMethod?: string; referenceNumber?: string; notes?: string } }) =>
      crmApi.recordInvoicePayment(invoiceId, payment),
    onSuccess: (res) => {
      toast.success(res.message);
      qc.invalidateQueries({ queryKey: crmKeys.invoices });
      qc.invalidateQueries({ queryKey: crmKeys.invoice(res.invoice._id) });
      qc.invalidateQueries({ queryKey: crmKeys.deals });
      qc.invalidateQueries({ queryKey: ['crm', 'pipeline'] });
      qc.invalidateQueries({ queryKey: crmKeys.summary });
      qc.invalidateQueries({ queryKey: crmKeys.salesTargets });
    },
    onError: (err) => toast.error(getErrMessage(err, 'Failed to record payment.')),
  });
};

// ─────────────────────────────────────────────────────────
// Contracts & Renewals
// ─────────────────────────────────────────────────────────
export const useContracts = (params: { status?: string; companyId?: string; search?: string; expiringSoon?: boolean } = {}) =>
  useQuery<Contract[], Error>({
    queryKey: [...crmKeys.contracts, params],
    queryFn: () => crmApi.getContracts(params),
  });

export const useContract = (id: string | null) =>
  useQuery<Contract, Error>({
    queryKey: crmKeys.contract(id || ''),
    queryFn: () => crmApi.getContract(id as string),
    enabled: !!id,
  });

export const useCreateContract = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: Partial<Contract>) => crmApi.createContract(input),
    onSuccess: (res) => {
      toast.success(res.message);
      qc.invalidateQueries({ queryKey: crmKeys.contracts });
    },
    onError: (err) => toast.error(getErrMessage(err, 'Failed to create contract.')),
  });
};

export const useUpdateContract = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: Partial<Contract> }) => crmApi.updateContract(id, patch),
    onSuccess: (c) => {
      toast.success(`Contract "${c.contractNumber}" updated.`);
      qc.invalidateQueries({ queryKey: crmKeys.contracts });
      qc.invalidateQueries({ queryKey: crmKeys.contract(c._id) });
    },
    onError: (err) => toast.error(getErrMessage(err, 'Failed to update contract.')),
  });
};

export const useDeleteContract = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => crmApi.deleteContract(id),
    onSuccess: () => {
      toast.info('Contract deleted.');
      qc.invalidateQueries({ queryKey: crmKeys.contracts });
    },
    onError: (err) => toast.error(getErrMessage(err, 'Failed to delete contract.')),
  });
};

// ─────────────────────────────────────────────────────────
// HRMS Sales Targets & Quota Attainment
// ─────────────────────────────────────────────────────────
export const useSalesTargets = (params: { period?: string; employeeId?: string } = {}) =>
  useQuery<SalesTarget[], Error>({
    queryKey: [...crmKeys.salesTargets, params],
    queryFn: () => crmApi.getSalesTargets(params),
  });

export const useCreateSalesTarget = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: Partial<SalesTarget>) => crmApi.createSalesTarget(input),
    onSuccess: (t) => {
      toast.success(`Sales target for ${t.period} created.`);
      qc.invalidateQueries({ queryKey: crmKeys.salesTargets });
    },
    onError: (err) => toast.error(getErrMessage(err, 'Failed to create sales target.')),
  });
};

export const useUpdateSalesTarget = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: Partial<SalesTarget> }) => crmApi.updateSalesTarget(id, patch),
    onSuccess: (t) => {
      toast.success(`Sales target for ${t.period} updated.`);
      qc.invalidateQueries({ queryKey: crmKeys.salesTargets });
    },
    onError: (err) => toast.error(getErrMessage(err, 'Failed to update sales target.')),
  });
};

// ─────────────────────────────────────────────────────────
// Account 360 (Expenses, Deals, Orders, Invoices, Contracts)
// ─────────────────────────────────────────────────────────
export const useCompany360 = (companyId: string | null) =>
  useQuery<Company360Response, Error>({
    queryKey: crmKeys.company360(companyId || ''),
    queryFn: () => crmApi.getCompany360(companyId as string),
    enabled: !!companyId,
  });

// ─────────────────────────────────────────────────────────
// Phase 4 + 5: Email Templates & Merge Fields
// ─────────────────────────────────────────────────────────
export const useEmailTemplates = (params: { category?: string; search?: string } = {}) =>
  useQuery<{ templates: any[] }, Error>({
    queryKey: [...crmKeys.templates, params],
    queryFn: () => crmApi.getEmailTemplates(params),
  });

export const useCreateEmailTemplate = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: any) => crmApi.createEmailTemplate(input),
    onSuccess: () => {
      toast.success('Email template created.');
      qc.invalidateQueries({ queryKey: crmKeys.templates });
    },
    onError: (err) => toast.error(getErrMessage(err, 'Failed to create template.')),
  });
};

export const useUpdateEmailTemplate = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: any }) => crmApi.updateEmailTemplate(id, patch),
    onSuccess: () => {
      toast.success('Email template updated.');
      qc.invalidateQueries({ queryKey: crmKeys.templates });
    },
    onError: (err) => toast.error(getErrMessage(err, 'Failed to update template.')),
  });
};

export const useDeleteEmailTemplate = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => crmApi.deleteEmailTemplate(id),
    onSuccess: () => {
      toast.info('Email template deleted.');
      qc.invalidateQueries({ queryKey: crmKeys.templates });
    },
    onError: (err) => toast.error(getErrMessage(err, 'Failed to delete template.')),
  });
};

export const useSendTemplatedEmail = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: any) => crmApi.sendTemplatedEmail(data),
    onSuccess: () => {
      toast.success('Email dispatched and logged to activity timeline.');
      qc.invalidateQueries({ queryKey: ['crm', 'activities'] });
    },
    onError: (err) => toast.error(getErrMessage(err, 'Failed to send email.')),
  });
};

// ─────────────────────────────────────────────────────────
// Follow-Up Sequences
// ─────────────────────────────────────────────────────────
export const useSequences = (params: { targetEntityType?: string; search?: string } = {}) =>
  useQuery<{ sequences: any[] }, Error>({
    queryKey: [...crmKeys.sequences, params],
    queryFn: () => crmApi.getSequences(params),
  });

export const useCreateSequence = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: any) => crmApi.createSequence(input),
    onSuccess: () => {
      toast.success('Sequence created.');
      qc.invalidateQueries({ queryKey: crmKeys.sequences });
    },
    onError: (err) => toast.error(getErrMessage(err, 'Failed to create sequence.')),
  });
};

export const useUpdateSequence = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: any }) => crmApi.updateSequence(id, patch),
    onSuccess: () => {
      toast.success('Sequence updated.');
      qc.invalidateQueries({ queryKey: crmKeys.sequences });
    },
    onError: (err) => toast.error(getErrMessage(err, 'Failed to update sequence.')),
  });
};

export const useDeleteSequence = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => crmApi.deleteSequence(id),
    onSuccess: () => {
      toast.info('Sequence deleted.');
      qc.invalidateQueries({ queryKey: crmKeys.sequences });
    },
    onError: (err) => toast.error(getErrMessage(err, 'Failed to delete sequence.')),
  });
};

export const useEnrollSequence = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: { sequenceId: string; targetEntityType: string; targetEntityId: string }) =>
      crmApi.enrollInSequence(data),
    onSuccess: () => {
      toast.success('Entity enrolled in follow-up sequence.');
      qc.invalidateQueries({ queryKey: crmKeys.sequences });
    },
    onError: (err) => toast.error(getErrMessage(err, 'Failed to enroll in sequence.')),
  });
};

// ─────────────────────────────────────────────────────────
// Workflow Engine
// ─────────────────────────────────────────────────────────
export const useCrmWorkflows = (params: { targetEntity?: string; isActive?: boolean; search?: string } = {}) =>
  useQuery<{ workflows: any[] }, Error>({
    queryKey: [...crmKeys.workflows, params],
    queryFn: () => crmApi.getWorkflows(params),
  });

export const useCreateWorkflow = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: any) => crmApi.createWorkflow(input),
    onSuccess: () => {
      toast.success('Workflow created.');
      qc.invalidateQueries({ queryKey: crmKeys.workflows });
    },
    onError: (err) => toast.error(getErrMessage(err, 'Failed to create workflow.')),
  });
};

export const useUpdateWorkflow = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: any }) => crmApi.updateWorkflow(id, patch),
    onSuccess: () => {
      toast.success('Workflow updated.');
      qc.invalidateQueries({ queryKey: crmKeys.workflows });
    },
    onError: (err) => toast.error(getErrMessage(err, 'Failed to update workflow.')),
  });
};

export const useDeleteWorkflow = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => crmApi.deleteWorkflow(id),
    onSuccess: () => {
      toast.info('Workflow deleted.');
      qc.invalidateQueries({ queryKey: crmKeys.workflows });
    },
    onError: (err) => toast.error(getErrMessage(err, 'Failed to delete workflow.')),
  });
};

export const useTestRunWorkflow = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, targetId }: { id: string; targetId?: string }) => crmApi.testRunWorkflow(id, targetId),
    onSuccess: (data) => {
      toast.success(data.message || 'Workflow test run evaluated.');
      qc.invalidateQueries({ queryKey: crmKeys.workflowRunLogs });
    },
    onError: (err) => toast.error(getErrMessage(err, 'Workflow test run failed.')),
  });
};

export const useWorkflowRunLogs = (params: { workflowId?: string; status?: string; page?: number; limit?: number } = {}) =>
  useQuery<{ logs: any[]; pagination: any }, Error>({
    queryKey: [...crmKeys.workflowRunLogs, params],
    queryFn: () => crmApi.getWorkflowRunLogs(params),
  });

// ─────────────────────────────────────────────────────────
// Support Tickets & SLA Timers
// ─────────────────────────────────────────────────────────
export const useTickets = (params: {
  status?: string;
  priority?: string;
  category?: string;
  companyId?: string;
  assignedTo?: string;
  search?: string;
  page?: number;
  limit?: number;
} = {}) =>
  useQuery<{ tickets: any[]; pagination: any }, Error>({
    queryKey: [...crmKeys.tickets, params],
    queryFn: () => crmApi.getTickets(params),
  });

export const useTicket = (id: string | null) =>
  useQuery<any, Error>({
    queryKey: crmKeys.ticket(id || ''),
    queryFn: () => crmApi.getTicket(id as string),
    enabled: !!id,
  });

export const useCreateTicket = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: any) => crmApi.createTicket(input),
    onSuccess: (data) => {
      toast.success(data.message || 'Support ticket created.');
      qc.invalidateQueries({ queryKey: crmKeys.tickets });
    },
    onError: (err) => toast.error(getErrMessage(err, 'Failed to create ticket.')),
  });
};

export const useUpdateTicket = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: any }) => crmApi.updateTicket(id, patch),
    onSuccess: (data) => {
      toast.success(data.message || 'Ticket updated.');
      qc.invalidateQueries({ queryKey: crmKeys.tickets });
      qc.invalidateQueries({ queryKey: ['crm', 'ticket'] });
    },
    onError: (err) => toast.error(getErrMessage(err, 'Failed to update ticket.')),
  });
};

export const useAddTicketMessage = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, content, isInternalNote }: { id: string; content: string; isInternalNote?: boolean }) =>
      crmApi.addTicketMessage(id, { content, isInternalNote }),
    onSuccess: () => {
      toast.success('Message posted to ticket.');
      qc.invalidateQueries({ queryKey: ['crm', 'ticket'] });
    },
    onError: (err) => toast.error(getErrMessage(err, 'Failed to post message.')),
  });
};

export const useAddTicketAttachment = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: { fileName: string; fileUrl: string; fileSize?: number; fileType?: string } }) =>
      crmApi.addTicketAttachment(id, data),
    onSuccess: () => {
      toast.success('Attachment added to ticket.');
      qc.invalidateQueries({ queryKey: ['crm', 'ticket'] });
    },
    onError: (err) => toast.error(getErrMessage(err, 'Failed to upload attachment.')),
  });
};

// ─────────────────────────────────────────────────────────
// Notification Centre & Escalation
// ─────────────────────────────────────────────────────────
export const useCrmNotifications = (params: { isRead?: boolean; limit?: number } = {}) =>
  useQuery<{ notifications: any[]; unreadCount: number }, Error>({
    queryKey: [...crmKeys.notifications, params],
    queryFn: () => crmApi.getNotifications(params),
    refetchInterval: 15000,
  });

export const useMarkNotificationRead = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => crmApi.markNotificationRead(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: crmKeys.notifications });
    },
  });
};

export const useMarkAllNotificationsRead = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => crmApi.markAllNotificationsRead(),
    onSuccess: () => {
      toast.success('All notifications marked as read.');
      qc.invalidateQueries({ queryKey: crmKeys.notifications });
    },
  });
};

export const useScanEscalations = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => crmApi.scanEscalations(),
    onSuccess: (data) => {
      toast.info(data.message);
      qc.invalidateQueries({ queryKey: crmKeys.tickets });
      qc.invalidateQueries({ queryKey: crmKeys.notifications });
    },
    onError: (err) => toast.error(getErrMessage(err, 'Failed to run escalation scan.')),
  });
};

// ─────────────────────────────────────────────────────────────
// Phase 6: Analytics & Forecasting Hooks
// ─────────────────────────────────────────────────────────────

export const useCrmAnalyticsOverview = (params: Record<string, any> = {}) =>
  useQuery<any, Error>({
    queryKey: crmKeys.analyticsOverview(params),
    queryFn: () => crmApi.getAnalyticsOverview(params),
  });

export const useCrmForecast = (params: Record<string, any> = {}) =>
  useQuery<WeightedForecastData, Error>({
    queryKey: crmKeys.forecast(params),
    queryFn: () => crmApi.getForecast(params),
  });

export const useCrmQuotaAttainment = (params: Record<string, any> = {}) =>
  useQuery<QuotaAttainmentData, Error>({
    queryKey: crmKeys.quotaAttainment(params),
    queryFn: () => crmApi.getQuotaAttainment(params),
  });

export const useCrmFunnelVelocity = (params: Record<string, any> = {}) =>
  useQuery<FunnelVelocityData, Error>({
    queryKey: crmKeys.funnelVelocity(params),
    queryFn: () => crmApi.getFunnelVelocity(params),
  });

export const useCrmWinLoss = (params: Record<string, any> = {}) =>
  useQuery<WinLossData, Error>({
    queryKey: crmKeys.winLoss(params),
    queryFn: () => crmApi.getWinLoss(params),
  });

export const useCrmLeaderboard = (params: Record<string, any> = {}) =>
  useQuery<LeaderboardItem[], Error>({
    queryKey: crmKeys.leaderboard(params),
    queryFn: () => crmApi.getLeaderboard(params),
  });

export const useCrmDigestPreview = () =>
  useQuery<{ success: boolean; digestData: WeeklyDigestData; html: string }, Error>({
    queryKey: crmKeys.digestPreview,
    queryFn: () => crmApi.previewDigest(),
  });

export const useSendCrmDigest = () => {
  return useMutation({
    mutationFn: (recipients?: string[]) => crmApi.sendWeeklyDigest(recipients),
    onSuccess: (data) => {
      toast.success(data.message || 'Weekly sales digest sent successfully.');
    },
    onError: (err) => toast.error(getErrMessage(err, 'Failed to dispatch weekly digest email.')),
  });
};

// ── Saved Reports Hooks ──
export const useCrmSavedReports = () =>
  useQuery<CrmSavedReport[], Error>({
    queryKey: crmKeys.savedReports,
    queryFn: () => crmApi.getSavedReports(),
  });

export const useCreateSavedReport = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CrmSavedReportInput) => crmApi.createSavedReport(input),
    onSuccess: () => {
      toast.success('Saved report created successfully.');
      qc.invalidateQueries({ queryKey: crmKeys.savedReports });
    },
    onError: (err) => toast.error(getErrMessage(err, 'Failed to save report.')),
  });
};

export const useUpdateSavedReport = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: Partial<CrmSavedReportInput> }) =>
      crmApi.updateSavedReport(id, patch),
    onSuccess: () => {
      toast.success('Saved report updated.');
      qc.invalidateQueries({ queryKey: crmKeys.savedReports });
    },
    onError: (err) => toast.error(getErrMessage(err, 'Failed to update report.')),
  });
};

export const useDeleteSavedReport = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => crmApi.deleteSavedReport(id),
    onSuccess: () => {
      toast.success('Saved report deleted.');
      qc.invalidateQueries({ queryKey: crmKeys.savedReports });
    },
    onError: (err) => toast.error(getErrMessage(err, 'Failed to delete report.')),
  });
};

export const useRunSavedReport = () => {
  return useMutation({
    mutationFn: (id: string) => crmApi.runSavedReport(id),
    onError: (err) => toast.error(getErrMessage(err, 'Failed to execute saved report.')),
  });
};

