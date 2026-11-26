// ─────────────────────────────────────────────────────────
// CRM domain types — mirror the API shapes exactly
// ─────────────────────────────────────────────────────────

export type PipelineStage =
  | 'new'
  | 'contacted'
  | 'qualified'
  | 'proposal'
  | 'negotiation'
  | 'won'
  | 'lost';

export const PIPELINE_STAGES: PipelineStage[] = [
  'new',
  'contacted',
  'qualified',
  'proposal',
  'negotiation',
  'won',
  'lost',
];

export const STAGE_LABELS: Record<PipelineStage, string> = {
  new: 'New',
  contacted: 'Contacted',
  qualified: 'Qualified',
  proposal: 'Proposal',
  negotiation: 'Negotiation',
  won: 'Won',
  lost: 'Lost',
};

// ── Lead Specific Lifecycle Statuses ──
export type LeadStatus = 'new' | 'contacted' | 'qualified' | 'converted' | 'disqualified';

export const LEAD_STATUSES: LeadStatus[] = [
  'new',
  'contacted',
  'qualified',
  'converted',
  'disqualified',
];

export const LEAD_STATUS_LABELS: Record<LeadStatus, string> = {
  new: 'New',
  contacted: 'Contacted',
  qualified: 'Qualified',
  converted: 'Converted',
  disqualified: 'Disqualified',
};

// ── Commercial & Workflow Status Variants (Quotes / Proposals / Invoices) ──
export type CommercialStatus =
  | 'draft'
  | 'pending_approval'
  | 'sent'
  | 'accepted'
  | 'rejected'
  | 'overdue'
  | 'paid';

export const COMMERCIAL_STATUSES: CommercialStatus[] = [
  'draft',
  'pending_approval',
  'sent',
  'accepted',
  'rejected',
  'overdue',
  'paid',
];

export const COMMERCIAL_STATUS_LABELS: Record<CommercialStatus, string> = {
  draft: 'Draft',
  pending_approval: 'Pending Approval',
  sent: 'Sent',
  accepted: 'Accepted',
  rejected: 'Rejected',
  overdue: 'Overdue',
  paid: 'Paid',
};

export type CrmStatus = PipelineStage | CommercialStatus | LeadStatus;

export const CRM_STATUS_LABELS: Record<string, string> = {
  ...STAGE_LABELS,
  ...LEAD_STATUS_LABELS,
  ...COMMERCIAL_STATUS_LABELS,
};

export type LeadSource = 'website' | 'referral' | 'cold_call' | 'social' | 'event' | 'other';

export const LEAD_SOURCES: LeadSource[] = ['website', 'referral', 'cold_call', 'social', 'event', 'other'];

export const SOURCE_LABELS: Record<LeadSource, string> = {
  website: 'Website',
  referral: 'Referral',
  cold_call: 'Cold Call',
  social: 'Social',
  event: 'Event',
  other: 'Other',
};

export type ActivityType = 'note' | 'call' | 'email' | 'meeting' | 'task';

// ── Embedded user summary (populated owner/salesperson/createdBy) ──
export interface CrmUserSummary {
  _id: string;
  fullName: string;
  email: string;
  role?: string;
}

// ── Lead ──
export interface Lead {
  _id: string;
  organizationId: string;
  leadName: string;
  company: string;
  email: string;
  phone: string;
  source: LeadSource;
  industry: string;
  status: LeadStatus;
  owner: CrmUserSummary | null;
  notes: string;
  tags?: string[];
  customFields?: Record<string, any>;
  campaignId?: Pick<Campaign, '_id' | 'name' | 'type'> | string | null;
  salesTeamId?: string | null;
  territoryId?: string | null;
  convertedDealId?: Pick<Deal, '_id' | 'dealName' | 'amount' | 'stage'> | string | null;
  convertedContactId?: Pick<Contact, '_id' | 'fullName' | 'email' | 'phone'> | string | null;
  convertedCompanyId?: Pick<Company, '_id' | 'name'> | string | null;
  convertedAt?: string | null;
  createdAt: string;
  updatedAt: string;
  /** Present only on detail endpoint */
  activities?: Activity[];
}

export interface LeadInput {
  leadName: string;
  company?: string;
  email?: string;
  phone?: string;
  source?: LeadSource;
  industry?: string;
  status?: LeadStatus;
  owner?: string;
  notes?: string;
  tags?: string[];
  customFields?: Record<string, any>;
  campaignId?: string | null;
  salesTeamId?: string | null;
  territoryId?: string | null;
}

// ── Company ──
export interface Company {
  _id: string;
  organizationId: string;
  name: string;
  industry: string;
  website: string;
  phone: string;
  address: string;
  tags?: string[];
  customFields?: Record<string, any>;
  domain?: string;
  parentCompanyId?: any;
  healthScore?: number;
  healthStatus?: string;
  annualRevenue?: number;
  employeesCount?: number;
  createdAt: string;
  updatedAt: string;
  /** List endpoint enrichments */
  contactCount?: number;
  dealCount?: number;
  /** Detail endpoint enrichments */
  contacts?: ContactSummary[];
  deals?: Deal[];
}

export interface CompanyInput {
  name: string;
  industry?: string;
  website?: string;
  phone?: string;
  address?: string;
  tags?: string[];
  customFields?: Record<string, any>;
}

// ── Contact ──
export interface ContactSummary {
  _id: string;
  organizationId: string;
  fullName: string;
  email: string;
  phone: string;
  companyId: Pick<Company, '_id' | 'name'> | null;
  title: string;
  jobTitle?: string;
  owner: CrmUserSummary | null;
  tags?: string[];
  customFields?: Record<string, any>;
  createdAt: string;
  updatedAt: string;
  /** Detail endpoint enrichment */
  deals?: Deal[];
  activities?: Activity[];
}

export type Contact = ContactSummary & {
  title: string;
  jobTitle?: string;
};

export interface ContactInput {
  fullName: string;
  email?: string;
  phone?: string;
  companyId?: string | null;
  title?: string;
  owner?: string;
  tags?: string[];
  customFields?: Record<string, any>;
}

// ── Deal Stage History ──
export interface StageHistoryEntry {
  fromStage: string;
  toStage: string;
  changedAt: string;
  changedBy?: CrmUserSummary | null;
  durationSeconds?: number;
}

// ── Deal ──
export interface Deal {
  _id: string;
  organizationId: string;
  pipelineId?: Pick<Pipeline, '_id' | 'name' | 'isDefault'> | string | null;
  dealName: string;
  companyId: Pick<Company, '_id' | 'name'> | null;
  contactId: Pick<Contact, '_id' | 'fullName'> | null;
  amount: number;
  currency?: string;
  probability: number;
  expectedCloseDate: string | null;
  stage: string;
  stageHistory?: StageHistoryEntry[];
  lostReason?: string;
  competitor?: string;
  salesperson: CrmUserSummary | null;
  tags?: string[];
  customFields?: Record<string, any>;
  campaignId?: Pick<Campaign, '_id' | 'name' | 'type'> | string | null;
  salesTeamId?: string | null;
  territoryId?: string | null;
  wonAt?: string | null;
  createdAt: string;
  updatedAt: string;
  /** Detail endpoint enrichment */
  activities?: Activity[];
}

export type DealPipeline = Record<string, Deal[]>;

export interface DealInput {
  dealName: string;
  companyId?: string | null;
  contactId?: string | null;
  amount: number;
  probability?: number;
  expectedCloseDate?: string | null;
  stage?: string;
  pipelineId?: string | null;
  salesperson?: string;
  campaignId?: string | null;
  lostReason?: string;
  competitor?: string;
  tags?: string[];
  customFields?: Record<string, any>;
}

// ── Pipeline & PipelineStage ──
export interface PipelineStageConfig {
  _id?: string;
  name: string;
  key: string;
  order: number;
  probability: number;
  isWon?: boolean;
  isLost?: boolean;
}

export interface Pipeline {
  _id: string;
  organizationId: string;
  name: string;
  isDefault: boolean;
  description?: string;
  stages?: PipelineStageConfig[];
  createdAt: string;
  updatedAt: string;
}

export interface PipelineWithStages extends Pipeline {
  stages: PipelineStageConfig[];
}

// ── Custom Field Definitions ──
export type CustomFieldType = 'text' | 'number' | 'date' | 'select' | 'boolean';
export type CustomFieldEntityType = 'lead' | 'deal' | 'contact' | 'company';

export interface CustomFieldDef {
  _id: string;
  organizationId: string;
  entityType: CustomFieldEntityType;
  name: string;
  label: string;
  type: CustomFieldType;
  options: string[];
  required: boolean;
  order: number;
  createdAt: string;
}

// ── Sales Teams & Territories ──
export interface SalesTeam {
  _id: string;
  organizationId: string;
  name: string;
  description?: string;
  leaderId?: CrmUserSummary | null;
  memberIds: CrmUserSummary[];
  createdAt: string;
}

export interface Territory {
  _id: string;
  organizationId: string;
  name: string;
  description?: string;
  criteria: {
    countries?: string[];
    states?: string[];
    industries?: string[];
  };
  salesTeamId?: Pick<SalesTeam, '_id' | 'name'> | null;
  assignedUserIds: CrmUserSummary[];
  createdAt: string;
}

export interface AssignmentRule {
  _id: string;
  organizationId: string;
  name: string;
  entityType: 'lead' | 'deal';
  criteria: {
    sources?: string[];
    industries?: string[];
    countries?: string[];
  };
  assignToType: 'user' | 'team' | 'territory' | 'round_robin';
  targetUserId?: CrmUserSummary | null;
  targetTeamId?: Pick<SalesTeam, '_id' | 'name'> | null;
  targetTerritoryId?: Pick<Territory, '_id' | 'name'> | null;
  roundRobinUserIds?: CrmUserSummary[];
  priority: number;
  isActive: boolean;
  createdAt: string;
}

// ── Campaign ──
export type CampaignType = 'email' | 'webinar' | 'ad' | 'event' | 'referral' | 'other';
export type CampaignStatus = 'planning' | 'active' | 'completed' | 'cancelled';

export interface Campaign {
  _id: string;
  organizationId: string;
  name: string;
  type: CampaignType;
  status: CampaignStatus;
  budget: number;
  actualCost: number;
  expectedRevenue: number;
  actualRevenue?: number;
  startDate?: string | null;
  endDate?: string | null;
  description?: string;
  leadsCount?: number;
  dealsCount?: number;
  createdAt: string;
}

// ── CSV Import ──
export interface DuplicateMatch {
  rowIndex: number;
  identifier: string;
  existingId: string;
  matchedOn: string;
}

export interface ImportPreviewResponse {
  totalRows: number;
  sampleRows: Array<Record<string, any>>;
  duplicateCount: number;
  duplicates: DuplicateMatch[];
}

export interface ImportExecuteResponse {
  message: string;
  totalProcessed: number;
  importedCount: number;
  updatedCount: number;
  skippedCount: number;
  errors: Array<{ rowIndex: number; error: string }>;
}

// ── Activity ──
export interface Activity {
  _id: string;
  organizationId: string;
  type: ActivityType;
  relatedToType: 'lead' | 'contact' | 'company' | 'deal' | 'employee';
  relatedToId: string;
  content: string;
  dueDate: string | null;
  completedAt: string | null;
  createdBy: CrmUserSummary | null;
  createdAt: string;
  updatedAt: string;
}

export interface ActivityInput {
  type: ActivityType;
  relatedToType: Activity['relatedToType'];
  relatedToId: string;
  content: string;
  dueDate?: string | null;
  priority?: string;
}

// ── Summary (KPI contract) ──
export interface CrmSummary {
  activeLeads: number;
  pipelineDeals: number;
  pipelineValue: number;
  wonThisMonth: number;
  wonThisMonthValue: number;
  conversionRate: number | null;
}

// ── Shared option shapes for selects ──
export interface SelectOption {
  value: string;
  label: string;
}

// ── Quotes & Invoices Line Item Shape ──
export interface QuoteLineItem {
  productId?: string | null;
  inventoryItemId?: string | null;
  inventoryAvailableQty?: number | null;
  isStockSufficient?: boolean;
  description: string;
  quantity: number;
  unitPrice: number;
  discountPercent: number;
  taxPercent: number;
  lineSubtotal: number;
  lineDiscount: number;
  lineTax: number;
  lineTotal: number;
  total?: number;
}

// ── Quote ──
export interface Quote {
  _id: string;
  organizationId: string;
  quoteNumber: string;
  version: number;
  parentQuoteId?: Pick<Quote, '_id' | 'quoteNumber' | 'version'> | string | null;
  title?: string;
  dealId?: Pick<Deal, '_id' | 'dealName' | 'amount'> | null;
  companyId?: Pick<Company, '_id' | 'name'> | null;
  contactId?: Pick<Contact, '_id' | 'fullName' | 'email'> | null;
  currency: string;
  status: CommercialStatus;
  lineItems: QuoteLineItem[];
  subtotal: number;
  totalDiscount: number;
  totalTax: number;
  grandTotal: number;
  discountGovernance?: {
    maxDiscountPercent: number;
    requestedDiscountPercent: number;
    thresholdPercent: number;
    isDeviation: boolean;
    approverRoleRequired: string;
    justification?: string;
  };
  discountExceedsThreshold?: boolean;
  submittedBy?: CrmUserSummary | null;
  submittedAt?: string | null;
  sentAt?: string | null;
  sentToEmail?: string;
  eSign?: {
    signedAt?: string | null;
    signerName?: string;
    signerEmail?: string;
    signatureData?: string;
    signerIp?: string;
  };
  approvedBy?: CrmUserSummary | null;
  approvedAt?: string | null;
  rejectedBy?: CrmUserSummary | null;
  rejectedAt?: string | null;
  rejectionReason?: string;
  paidAt?: string | null;
  validUntil?: string | null;
  expiryDate?: string | null;
  issueDate?: string | null;
  paymentTermsDays: number;
  terms?: string;
  notes?: string;
  createdBy?: CrmUserSummary | null;
  createdAt: string;
  updatedAt: string;
}

export interface QuoteInput {
  title?: string;
  dealId?: string | null;
  companyId?: string | null;
  contactId?: string | null;
  validUntil?: string | null;
  expiryDate?: string | null;
  issueDate?: string | null;
  paymentTermsDays?: number;
  lineItems: Array<{
    productId?: string | null;
    inventoryItemId?: string | null;
    description: string;
    quantity: number;
    unitPrice: number;
    discountPercent?: number;
    taxPercent?: number;
  }>;
  currency?: string;
  terms?: string;
  notes?: string;
  justification?: string;
}

// ── Product & PriceBook ──
export interface Product {
  _id: string;
  organizationId: string;
  sku: string;
  name: string;
  description: string;
  category: string;
  unitPrice: number;
  costPrice: number;
  currency: string;
  taxCodeId?: Pick<TaxCode, '_id' | 'code' | 'name' | 'ratePercent'> | string | null;
  taxRatePercent: number;
  inventoryItemId?: { _id: string; sku: string; name: string; currentStock: number } | string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PriceBookEntry {
  productId: Product | string;
  unitPrice: number;
  minQuantity: number;
}

export interface PriceBook {
  _id: string;
  organizationId: string;
  name: string;
  description: string;
  currency: string;
  isStandard: boolean;
  isActive: boolean;
  entries: PriceBookEntry[];
  createdAt: string;
  updatedAt: string;
}

export interface TaxCode {
  _id: string;
  code: string;
  name: string;
  ratePercent: number;
  isRecoverable: boolean;
  active: boolean;
}

// ── Sales Order ──
export type SalesOrderStatus = 'draft' | 'confirmed' | 'fulfilled' | 'cancelled';

export interface SalesOrder {
  _id: string;
  organizationId: string;
  orderNumber: string;
  quoteId?: Pick<Quote, '_id' | 'quoteNumber' | 'version' | 'grandTotal'> | null;
  dealId?: Pick<Deal, '_id' | 'dealName' | 'amount' | 'stage'> | null;
  companyId?: Pick<Company, '_id' | 'name' | 'industry'> | null;
  contactId?: Pick<Contact, '_id' | 'fullName' | 'email'> | null;
  orderDate: string;
  status: SalesOrderStatus;
  currency: string;
  lineItems: QuoteLineItem[];
  subtotal: number;
  totalDiscount: number;
  totalTax: number;
  grandTotal: number;
  shippingAddress: string;
  notes: string;
  stockReserved: boolean;
  reservationIds?: string[];
  confirmedAt?: string | null;
  confirmedBy?: CrmUserSummary | null;
  cancelledAt?: string | null;
  cancelledBy?: CrmUserSummary | null;
  cancelReason?: string;
  createdBy?: CrmUserSummary | null;
  createdAt: string;
  updatedAt: string;
}

// ── Invoice & Payments ──
export type InvoiceStatus = 'draft' | 'issued' | 'partially_paid' | 'paid' | 'overdue' | 'cancelled';

export interface PaymentEntry {
  _id?: string;
  amount: number;
  paymentDate: string;
  paymentMethod: string;
  referenceNumber?: string;
  notes?: string;
  recordedBy?: CrmUserSummary | null;
}

export interface Invoice {
  _id: string;
  organizationId: string;
  invoiceNumber: string;
  salesOrderId?: Pick<SalesOrder, '_id' | 'orderNumber' | 'status'> | null;
  quoteId?: Pick<Quote, '_id' | 'quoteNumber' | 'version'> | null;
  dealId?: Pick<Deal, '_id' | 'dealName' | 'amount' | 'stage'> | null;
  companyId?: Pick<Company, '_id' | 'name' | 'industry'> | null;
  contactId?: Pick<Contact, '_id' | 'fullName' | 'email'> | null;
  issueDate: string;
  dueDate: string;
  currency: string;
  lineItems: QuoteLineItem[];
  subtotal: number;
  totalDiscount: number;
  totalTax: number;
  grandTotal: number;
  paidAmount: number;
  remainingAmount: number;
  status: InvoiceStatus;
  paymentTermsDays: number;
  payments: PaymentEntry[];
  notes: string;
  createdBy?: CrmUserSummary | null;
  createdAt: string;
  updatedAt: string;
}

// ── Contract ──
export type ContractStatus = 'draft' | 'active' | 'renewal_pending' | 'renewed' | 'expired' | 'terminated';

export interface Contract {
  _id: string;
  organizationId: string;
  contractNumber: string;
  title: string;
  dealId?: Pick<Deal, '_id' | 'dealName' | 'amount'> | null;
  companyId: Pick<Company, '_id' | 'name' | 'industry'>;
  salesOrderId?: Pick<SalesOrder, '_id' | 'orderNumber' | 'grandTotal'> | null;
  quoteId?: Pick<Quote, '_id' | 'quoteNumber' | 'version'> | null;
  startDate: string;
  endDate: string;
  renewalDate: string;
  noticePeriodDays: number;
  autoRenew: boolean;
  value: number;
  currency: string;
  status: ContractStatus;
  terms?: string;
  notes?: string;
  createdBy?: CrmUserSummary | null;
  createdAt: string;
  updatedAt: string;
}

// ── HRMS Sales Target & Commission ──
export interface CommissionTier {
  minAttainmentPercent: number;
  commissionPercent: number;
}

export interface SalesTarget {
  _id: string;
  organizationId: string;
  employeeId: CrmUserSummary;
  period: string;
  targetAmount: number;
  achievedAmount: number;
  attainmentPercent: number;
  currency: string;
  commissionTiers: CommissionTier[];
  commissionEarned: number;
  status: 'active' | 'closed';
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

// ── Account 360 with Billable Expenses ──
export interface BillableExpenseItem {
  claimId: string;
  claimNumber: string;
  expenseDate: string;
  merchant: string;
  description: string;
  amount: number;
  currency: string;
  dealId?: string | null;
  isBillableToClient: boolean;
  status: string;
}

export interface Company360Response {
  company: Company;
  kpis: {
    totalPipelineValue: number;
    totalWonRevenue: number;
    totalInvoiced: number;
    totalPaid: number;
    outstandingReceivables: number;
    activeContractValue: number;
    totalBillableExpenses: number;
    openTicketsCount?: number;
    breachedTicketsCount?: number;
  };
  hierarchy?: {
    parentCompany?: Partial<Company> | null;
    subsidiaries?: Partial<Company>[];
    subsidiariesCount?: number;
  };
  healthScore?: number;
  healthStatus?: 'healthy' | 'neutral' | 'at_risk' | 'critical';
  healthScoreBreakdown?: {
    paymentScore: { score: number; max: number; overdueInvoices: number };
    supportScore: { score: number; max: number; openTickets: number; breachedTickets: number };
    commercialScore: { score: number; max: number; wonDeals: number; activeContracts: number };
  };
  contacts: Contact[];
  deals: Deal[];
  quotes: Quote[];
  orders: SalesOrder[];
  invoices: Invoice[];
  contracts: Contract[];
  tickets?: Ticket[];
  billableExpenses: {
    totalAmount: number;
    items: BillableExpenseItem[];
  };
  activities: Activity[];
}

// ── CRM Settings ──
export interface CrmSettings {
  _id?: string;
  organizationId: string;
  currency: string;
  quoteDiscountApprovalThreshold: number;
  defaultPaymentTermsDays: number;
  dealLossReasons: string[];
  aiEnabled: boolean;
  updatedAt?: string;
}

// ── CRM AI Suite Types ──
export interface DealAiInsight {
  dealId: string;
  winProbability: number;
  healthScore: number;
  sentiment: 'positive' | 'neutral' | 'at_risk';
  keyStrengths: string[];
  riskFlags: string[];
  nextBestAction: string;
  whyExplanation: string;
  isStalled?: boolean;
  stalledReason?: string;
  daysInCurrentStage?: number;
  daysSinceActivity?: number | null;
  insightId?: string | null;
  isRulesFallback?: boolean;
}

export interface DealRiskAiResponse extends DealAiInsight {}

export interface LeadScoreAiResponse {
  leadId?: string;
  qualificationScore: number;
  grade: 'A' | 'B' | 'C' | 'D';
  positiveFactors: string[];
  negativeFactors: string[];
  recommendedUrgency: 'immediate' | 'high' | 'medium' | 'low';
  talkingPoints: string[];
  whyExplanation: string;
  insightId?: string | null;
  isRulesFallback?: boolean;
}

export interface NextBestActionResponse {
  title: string;
  actionType: 'call' | 'email' | 'meeting' | 'task';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  suggestedDueDateDays: number;
  suggestedDueDate: string;
  suggestedContent: string;
  rationale: string;
  confidence: number;
  insightId?: string | null;
  isRulesFallback?: boolean;
}

export interface EmailAssistResponse {
  subject: string;
  body: string;
  tone: string;
  keyPointsCovered: string[];
  whyExplanation: string;
  insightId?: string | null;
  isRulesFallback?: boolean;
}

export interface MeetingNotesExtractResponse {
  executiveSummary: string;
  keyDiscussionPoints: string[];
  actionItems: Array<{
    title: string;
    priority: 'low' | 'medium' | 'high' | 'urgent';
    dueDateDaysFromNow: number;
    assigneeSuggestion?: string;
  }>;
  suggestedStage?: string | null;
  stageProgressionReason?: string;
  sentiment: 'positive' | 'neutral' | 'negative';
  whyExplanation: string;
  insightId?: string | null;
  isRulesFallback?: boolean;
}

export interface AskCrmSearchResponse {
  query: string;
  filterSpec: {
    entity: 'deal' | 'lead' | 'contact' | 'company';
    explanation: string;
    filters: Record<string, any>;
    sort?: Record<string, number>;
    limit?: number;
  };
  explanation: string;
  resultCount: number;
  results: any[];
  insightId?: string | null;
  isRulesFallback?: boolean;
}

export interface DuplicateCandidate {
  candidateId?: string;
  name: string;
  email?: string;
  company?: string;
  similarityScore: number;
  matchingFields: string[];
  confidence: 'high' | 'medium' | 'low';
  rationale: string;
}

export interface DuplicateMergeResponse {
  duplicates: DuplicateCandidate[];
  recommendedPrimaryId?: string;
  recommendedMergedFields?: Record<string, any>;
  whyExplanation: string;
  insightId?: string | null;
  isRulesFallback?: boolean;
}

export interface QuoteBuilderLineItem {
  description: string;
  quantity: number;
  unitPrice: number;
  discountPercent: number;
  taxPercent: number;
  total: number;
}

export interface QuoteBuilderResponse {
  title: string;
  currency: string;
  lineItems: QuoteBuilderLineItem[];
  subtotal: number;
  totalDiscount: number;
  totalTax: number;
  grandTotal: number;
  paymentTerms?: string;
  notes?: string;
  whyExplanation: string;
  insightId?: string | null;
  isRulesFallback?: boolean;
}

export interface ForecastNarrativeResponse {
  headline: string;
  confidenceLevel: 'high' | 'moderate' | 'cautious';
  narrativeSummary: string;
  commitPacing: string;
  upsideOpportunities: string[];
  vulnerableDeals: string[];
  recommendedActions: string[];
  projectedCloseAmount: number;
  wonTotal: number;
  commitTotal: number;
  bestCaseTotal: number;
  pipelineTotal: number;
  weightedTotal: number;
  aggregateTarget: number;
  whyExplanation: string;
  insightId?: string | null;
  isRulesFallback?: boolean;
}

export interface Account360AiSummaryResponse {
  accountHealthScore: number;
  relationshipTier: 'strategic' | 'core' | 'emerging' | 'at_risk';
  executiveSummary: string;
  keyStakeholderDynamics: string;
  revenueTrend: 'accelerating' | 'stable' | 'declining';
  expansionOpportunities: string[];
  riskFactors: string[];
  recommendedNextStep: string;
  totalWonVal: number;
  openDealsVal: number;
  whyExplanation: string;
  insightId?: string | null;
  isRulesFallback?: boolean;
}

export interface DailyBriefingResponse {
  greeting: string;
  motivationalQuote: string;
  focusPriorities: string[];
  urgentTasks: Array<{
    id?: string;
    title: string;
    due?: string;
    priority?: string;
    relatedTo?: string;
  }>;
  dealsToWatch: Array<{
    id?: string;
    name: string;
    amount?: number;
    stage?: string;
    issue: string;
  }>;
  leadsToContact: Array<{
    id?: string;
    name: string;
    company?: string;
    source?: string;
  }>;
  dailyMomentum: string;
  whyExplanation: string;
  insightId?: string | null;
  isRulesFallback?: boolean;
}

export interface AIInsightRecord {
  _id: string;
  organizationId: string;
  userId?: { _id: string; fullName: string } | string | null;
  insightType: string;
  entityType: string;
  entityId?: string | null;
  title: string;
  suggestion?: string;
  whyExplanation?: string;
  data?: any;
  status: 'pending' | 'accepted' | 'dismissed' | 'edited';
  feedback?: {
    action: 'accepted' | 'dismissed' | 'edited';
    actionAt: string;
    actionBy?: string;
    notes?: string;
    editedPayload?: any;
  };
  provider: string;
  model: string;
  isRulesFallback: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface LeadAiEnrichment {
  leadId: string;
  qualificationScore: number;
  summary: string;
  talkingPoints: string[];
  suggestedStrategy: string;
  estimatedBudgetRange?: string;
  whyExplanation: string;
}

export interface SalesCopilotResponse {
  query: string;
  answer: string;
  suggestedFollowUps: string[];
  dataPoints?: Array<{ label: string; value: string | number }>;
}

export interface DraftEmailResponse {
  subject: string;
  body: string;
  tone: 'professional' | 'persuasive' | 'casual';
  whyExplanation: string;
}

// ── Phase 4 + 5: Email Templates & Merge Fields ──
export type TemplateCategory =
  | 'general'
  | 'lead_nurture'
  | 'follow_up'
  | 'proposal'
  | 'contract_renewal'
  | 'support_ticket'
  | 'onboarding';

export interface EmailTemplate {
  _id: string;
  organizationId: string;
  name: string;
  category: TemplateCategory;
  subject: string;
  bodyHtml: string;
  bodyText?: string;
  mergeFields: string[];
  isActive: boolean;
  createdBy?: string;
  createdAt: string;
  updatedAt: string;
}

// ── Follow-Up Sequences ──
export interface SequenceStep {
  stepNumber: number;
  delayDays: number;
  delayHours: number;
  actionType: 'send_email' | 'create_task' | 'notify_rep';
  templateId?: string | EmailTemplate | null;
  taskTitle?: string;
  taskPriority?: 'low' | 'medium' | 'high' | 'urgent';
  isAutomated: boolean;
}

export interface FollowUpSequence {
  _id: string;
  organizationId: string;
  name: string;
  description?: string;
  targetEntityType: 'lead' | 'contact' | 'deal';
  triggerType: 'manual' | 'stage_change' | 'lead_created';
  steps: SequenceStep[];
  isActive: boolean;
  createdBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface SequenceEnrollment {
  _id: string;
  organizationId: string;
  sequenceId: string | FollowUpSequence;
  targetEntityType: 'lead' | 'contact' | 'deal';
  targetEntityId: string;
  currentStepIndex: number;
  status: 'active' | 'paused' | 'completed' | 'cancelled';
  nextRunAt: string;
  completedAt?: string | null;
  history: Array<{
    stepNumber: number;
    actionType: string;
    executedAt: string;
    status: 'success' | 'failed' | 'skipped';
    note?: string;
  }>;
  createdAt: string;
}

// ── Workflow Engine & Visual Builder ──
export type WorkflowTargetEntity =
  | 'lead'
  | 'deal'
  | 'contact'
  | 'company'
  | 'quote'
  | 'sales_order'
  | 'invoice'
  | 'ticket'
  | 'task';

export type WorkflowTriggerType =
  | 'record_created'
  | 'record_updated'
  | 'stage_changed'
  | 'time_based';

export type WorkflowConditionOperator =
  | 'equals'
  | 'not_equals'
  | 'greater_than'
  | 'less_than'
  | 'contains'
  | 'in'
  | 'not_in'
  | 'is_empty'
  | 'is_not_empty';

export interface WorkflowCondition {
  field: string;
  operator: WorkflowConditionOperator;
  value: any;
}

export interface WorkflowAction {
  type: 'create_task' | 'send_email' | 'notify' | 'assign_owner' | 'update_field';
  taskTitle?: string;
  taskDueDays?: number;
  taskPriority?: 'low' | 'medium' | 'high' | 'urgent';
  taskAssignedTo?: string;
  emailTemplateId?: string;
  emailSubject?: string;
  emailBody?: string;
  recipientType?: 'contact' | 'owner' | 'manager' | 'custom_email';
  customRecipientEmail?: string;
  notifyTitle?: string;
  notifyMessage?: string;
  notifyTarget?: 'owner' | 'assigned_rep' | 'manager' | 'specific_user';
  notifyUserId?: string;
  assignMethod?: 'specific_user' | 'round_robin_team' | 'territory_rule';
  assignedUserId?: string;
  assignedTeamId?: string;
  updateField?: string;
  updateValue?: any;
}

export interface CrmWorkflow {
  _id: string;
  organizationId: string;
  name: string;
  description?: string;
  targetEntity: WorkflowTargetEntity;
  trigger: {
    type: WorkflowTriggerType;
    field?: string;
    fromValue?: any;
    toValue?: any;
    hoursAfter?: number;
    timeReferenceField?: string;
  };
  conditions: WorkflowCondition[];
  actions: WorkflowAction[];
  isActive: boolean;
  runCount: number;
  lastRunAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CrmWorkflowRunLog {
  _id: string;
  organizationId: string;
  workflowId: string;
  workflowName: string;
  targetEntity: string;
  targetId: string;
  triggerType: string;
  status: 'success' | 'failed' | 'skipped';
  conditionsEvaluated: Array<{
    field: string;
    operator: string;
    expectedValue: any;
    actualValue: any;
    matched: boolean;
  }>;
  actionsExecuted: Array<{
    actionType: string;
    status: 'success' | 'failed';
    resultDetails?: any;
    error?: string;
  }>;
  executionDurationMs: number;
  errorMessage?: string;
  createdAt: string;
}

// ── Support Tickets & SLA Timers ──
export type TicketPriority = 'low' | 'medium' | 'high' | 'urgent';
export type TicketStatus = 'new' | 'open' | 'in_progress' | 'waiting_on_client' | 'resolved' | 'closed';
export type TicketCategory = 'technical' | 'billing' | 'feature_request' | 'onboarding' | 'general';

export interface TicketAttachment {
  _id?: string;
  fileName: string;
  fileUrl: string;
  fileSize: number;
  fileType: string;
  uploadedAt: string;
  uploadedBy?: { _id: string; fullName: string; email: string };
}

export interface TicketMessage {
  _id?: string;
  senderId?: { _id: string; fullName: string; email: string; avatar?: string } | string | null;
  senderName: string;
  senderType: 'agent' | 'customer' | 'system';
  content: string;
  isInternalNote: boolean;
  createdAt: string;
}

export interface Ticket {
  _id: string;
  organizationId: string;
  ticketNumber: string;
  title: string;
  description: string;
  companyId?: Partial<Company> | string | null;
  contactId?: Partial<Contact> | string | null;
  dealId?: Partial<Deal> | string | null;
  assignedTo?: { _id: string; fullName: string; email: string; avatar?: string } | null;
  priority: TicketPriority;
  status: TicketStatus;
  category: TicketCategory;
  firstResponseDueAt?: string;
  firstResponseAt?: string | null;
  slaDueAt: string;
  resolvedAt?: string | null;
  slaBreached: boolean;
  attachments: TicketAttachment[];
  messages: TicketMessage[];
  tags: string[];
  createdAt: string;
  updatedAt: string;
}

// ── Notification Centre ──
export type CrmNotificationType =
  | 'workflow'
  | 'escalation'
  | 'deal_won'
  | 'approval_requested'
  | 'approval_outcome'
  | 'sla_warning'
  | 'task_due'
  | 'sequence_step'
  | 'ticket_assigned';

export interface CrmNotification {
  _id: string;
  organizationId: string;
  userId: string;
  title: string;
  message: string;
  type: CrmNotificationType;
  entityType?: string;
  entityId?: string;
  linkUrl?: string;
  isRead: boolean;
  readAt?: string | null;
  createdAt: string;
}

// ─────────────────────────────────────────────────────────────
// Phase 6: Analytics, Forecast & Performance Suite Types
// ─────────────────────────────────────────────────────────────

export interface ForecastSummary {
  totalPipelineAmount: number;
  totalWeightedPipeline: number;
  pipelineCount: number;
  totalCommitAmount: number;
  totalWeightedCommit: number;
  commitCount: number;
  totalBestCaseAmount: number;
  totalWeightedBestCase: number;
  bestCaseCount: number;
  closedWonAmount: number;
  wonCount: number;
  totalProjectedRevenue: number;
}

export interface ForecastTimelineItem {
  month: string;
  commit: number;
  bestCase: number;
  pipeline: number;
  weightedTotal: number;
  closedWon: number;
  dealCount: number;
}

export interface RepForecastItem {
  repId: string;
  repName: string;
  repEmail: string;
  dealCount: number;
  commitAmount: number;
  bestCaseAmount: number;
  pipelineAmount: number;
  weightedAmount: number;
  closedWonAmount: number;
}

export interface TeamForecastItem {
  teamId: string;
  teamName: string;
  dealCount: number;
  pipelineAmount: number;
  weightedAmount: number;
  closedWonAmount: number;
}

export interface WeightedForecastData {
  summary: ForecastSummary;
  timeline: ForecastTimelineItem[];
  byRep: RepForecastItem[];
  byTeam: TeamForecastItem[];
}

export interface RepAttainmentItem {
  targetId: string;
  employeeId: string;
  fullName: string;
  email: string;
  period: string;
  quota: number;
  achieved: number;
  attainmentPercent: number;
  gap: number;
  openPipeline: number;
  status: 'exceeded' | 'on_track' | 'at_risk' | 'behind';
  commissionEarned: number;
  currency: string;
}

export interface TeamAttainmentItem {
  teamId: string;
  teamName: string;
  leaderName: string;
  memberCount: number;
  quota: number;
  achieved: number;
  attainmentPercent: number;
  gap: number;
  openPipeline: number;
  status: 'exceeded' | 'on_track' | 'at_risk';
}

export interface QuotaAttainmentData {
  summary: {
    totalQuota: number;
    totalAchieved: number;
    overallAttainmentPercent: number;
    totalRepsCount: number;
    repsOnTrackCount: number;
  };
  repAttainment: RepAttainmentItem[];
  teamAttainment: TeamAttainmentItem[];
}

export interface FunnelStageItem {
  stage: string;
  count: number;
  totalAmount: number;
  conversionFromPrevious: number;
  conversionFromFirst: number;
  dropOffCount: number;
  dropOffRate: number;
}

export interface StageVelocityItem {
  stage: string;
  averageDays: number;
  averageHours: number;
  sampleCount: number;
  stalledCount: number;
}

export interface FunnelVelocityData {
  funnel: FunnelStageItem[];
  stageVelocity: StageVelocityItem[];
  summary: {
    totalDealsAnalyzed: number;
    overallFunnelConversionRate: number;
    avgSalesCycleDays: number;
    avgTimeToLossDays: number;
    bottleneckStage: string;
    bottleneckDurationDays: number;
  };
}

export interface WinLossReasonItem {
  reason: string;
  count: number;
  totalAmount: number;
  percentOfLost: number;
}

export interface WinLossCompetitorItem {
  competitor: string;
  count: number;
  totalAmount: number;
  percentOfLostRevenue: number;
}

export interface WinLossSourceItem {
  source: string;
  wonCount: number;
  lostCount: number;
  wonRevenue: number;
  lostRevenue: number;
  totalClosed: number;
  winRate: number;
}

export interface WinLossSizeTierItem {
  tier: string;
  wonCount: number;
  lostCount: number;
  wonRevenue: number;
  lostRevenue: number;
  totalClosed: number;
  winRate: number;
}

export interface WinLossData {
  summary: {
    wonCount: number;
    wonRevenue: number;
    lostCount: number;
    lostRevenue: number;
    totalClosed: number;
    winRate: number;
  };
  byReason: WinLossReasonItem[];
  byCompetitor: WinLossCompetitorItem[];
  bySource: WinLossSourceItem[];
  bySizeTier: WinLossSizeTierItem[];
}

export interface LeaderboardItem {
  rank: number;
  userId: string;
  fullName: string;
  email: string;
  avatar?: string;
  role: string;
  dealsWon: number;
  revenueWon: number;
  dealsLost: number;
  dealsOpen: number;
  activePipelineValue: number;
  quota?: number;
  attainmentPercent?: number | null;
  winRate: number;
  avgDealSize: number;
}

export interface WeeklyDigestData {
  period: { start: string; end: string };
  kpis: {
    createdCountThisWeek: number;
    createdValueThisWeek: number;
    wonCountThisWeek: number;
    wonValueThisWeek: number;
    lostCountThisWeek: number;
    lostValueThisWeek: number;
    totalPipelineValue: number;
    totalPipelineCount: number;
    quotaPace: number;
  };
  topPerformer: LeaderboardItem | null;
  imminentDeals: Array<{
    id: string;
    name: string;
    companyName: string;
    amount: number;
    stage: string;
    probability: number;
    expectedCloseDate: string;
    salesperson: string;
  }>;
  stalledDeals: Array<{
    id: string;
    name: string;
    companyName: string;
    amount: number;
    stage: string;
    daysInStage: number;
    salesperson: string;
  }>;
}

export type CrmReportType =
  | 'forecast'
  | 'quota_attainment'
  | 'funnel_velocity'
  | 'win_loss'
  | 'leaderboard'
  | 'deals_custom';

export interface CrmSavedReport {
  _id: string;
  organizationId: string;
  name: string;
  description: string;
  reportType: CrmReportType;
  filters: {
    dateRange?: {
      period?: string;
      startDate?: string | null;
      endDate?: string | null;
    };
    salesperson?: string | null;
    salesTeamId?: string | null;
    pipelineId?: string | null;
    stages?: string[];
    minAmount?: number | null;
    maxAmount?: number | null;
    sources?: string[];
    lostReasons?: string[];
    competitors?: string[];
  };
  frequency: 'on_demand' | 'daily' | 'weekly' | 'monthly';
  recipients: string[];
  isPublic: boolean;
  isFavorite: boolean;
  lastRunAt?: string | null;
  createdBy?: { _id: string; fullName: string; email: string };
  createdAt: string;
  updatedAt: string;
}

export interface CrmSavedReportInput {
  name: string;
  description?: string;
  reportType: CrmReportType;
  filters?: any;
  frequency?: 'on_demand' | 'daily' | 'weekly' | 'monthly';
  recipients?: string[];
  isPublic?: boolean;
  isFavorite?: boolean;
}


