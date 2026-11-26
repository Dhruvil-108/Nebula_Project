// ─────────────────────────────────────────────────────────
// Permissions Types — Super Admin Matrix
// ─────────────────────────────────────────────────────────

export type PermissionRole =
  | 'admin'
  | 'manager'
  | 'hr'
  | 'recruiter'
  | 'sales'
  | 'finance'
  | 'inventory_manager'
  | 'inventory_admin'
  | 'warehouse_manager'
  | 'storekeeper'
  | 'procurement_officer'
  | 'auditor'
  | 'employee'
  | 'intern';

export type PermissionParentModule =
  | 'crm'
  | 'hrms'
  | 'recruitment'
  | 'expenses'
  | 'inventory'
  | 'analytics'
  | 'settings';

export type PermissionModule =
  // Parent Modules
  | 'crm'
  | 'hrms'
  | 'recruitment'
  | 'expenses'
  | 'inventory'
  | 'analytics'
  | 'settings'
  // CRM Child Sub-Modules
  | 'crm:leads'
  | 'crm:pipeline'
  | 'crm:contacts'
  | 'crm:companies'
  | 'crm:deals'
  | 'crm:quotes'
  | 'crm:workflows'
  | 'crm:sequences'
  | 'crm:tickets'
  | 'crm:analytics'
  | 'crm:settings'
  // HRMS Child Sub-Modules
  | 'hrms:employees'
  | 'hrms:org_chart'
  | 'hrms:attendance'
  | 'hrms:leave'
  | 'hrms:payroll'
  | 'hrms:performance'
  | 'hrms:lifecycle'
  | 'hrms:talent_planning'
  | 'hrms:departments'
  | 'hrms:holidays'
  | 'hrms:documents'
  | 'hrms:ai'
  | 'hrms:sensitive'
  | 'hrms:settings'
  // Recruitment Child Sub-Modules
  | 'recruitment:requisitions'
  | 'recruitment:jobs'
  | 'recruitment:pipeline'
  | 'recruitment:candidates'
  | 'recruitment:talent_pools'
  | 'recruitment:referrals'
  | 'recruitment:interviews'
  | 'recruitment:offers'
  | 'recruitment:analytics'
  | 'recruitment:compliance'
  | 'recruitment:settings'
  // Expenses Child Sub-Modules
  | 'expenses:my_claims'
  | 'expenses:approvals'
  | 'expenses:budgets'
  | 'expenses:categories'
  // Inventory Child Sub-Modules
  | 'inventory:items'
  | 'inventory:warehouses'
  | 'inventory:movements'
  | 'inventory:procurement'
  | 'inventory:assets'
  | 'inventory:ai'
  | 'inventory:analytics'
  | 'inventory:suppliers'
  // Analytics Child Sub-Modules
  | 'analytics:executive'
  | 'analytics:crm'
  | 'analytics:hrms'
  | 'analytics:recruitment'
  | 'analytics:expenses'
  | 'analytics:inventory'
  | 'analytics:ai';

export type PermissionAction =
  | 'view'
  | 'create'
  | 'edit'
  | 'delete'
  | 'approve'
  | 'export'
  | 'manage_settings';

export const PARENT_MODULES: PermissionParentModule[] = [
  'crm',
  'hrms',
  'recruitment',
  'expenses',
  'inventory',
  'analytics',
  'settings',
];

export const PARENT_TO_CHILDREN: Record<PermissionParentModule, PermissionModule[]> = {
  crm: [
    'crm:leads',
    'crm:pipeline',
    'crm:contacts',
    'crm:companies',
    'crm:deals',
    'crm:quotes',
    'crm:workflows',
    'crm:sequences',
    'crm:tickets',
    'crm:analytics',
    'crm:settings',
  ],
  hrms: [
    'hrms:employees',
    'hrms:org_chart',
    'hrms:attendance',
    'hrms:leave',
    'hrms:payroll',
    'hrms:performance',
    'hrms:lifecycle',
    'hrms:talent_planning',
    'hrms:departments',
    'hrms:holidays',
    'hrms:documents',
    'hrms:ai',
    'hrms:sensitive',
    'hrms:settings',
  ],
  recruitment: [
    'recruitment:requisitions',
    'recruitment:jobs',
    'recruitment:pipeline',
    'recruitment:candidates',
    'recruitment:talent_pools',
    'recruitment:referrals',
    'recruitment:interviews',
    'recruitment:offers',
    'recruitment:analytics',
    'recruitment:compliance',
    'recruitment:settings',
  ],
  expenses: [
    'expenses:my_claims',
    'expenses:approvals',
    'expenses:budgets',
    'expenses:categories',
  ],
  inventory: [
    'inventory:items',
    'inventory:warehouses',
    'inventory:movements',
    'inventory:procurement',
    'inventory:assets',
    'inventory:ai',
    'inventory:analytics',
    'inventory:suppliers',
  ],
  analytics: [
    'analytics:executive',
    'analytics:crm',
    'analytics:hrms',
    'analytics:recruitment',
    'analytics:expenses',
    'analytics:inventory',
    'analytics:ai',
  ],
  settings: [],
};

export const CHILD_TO_PARENT: Partial<Record<PermissionModule, PermissionParentModule>> = {
  // CRM
  'crm:leads': 'crm',
  'crm:pipeline': 'crm',
  'crm:contacts': 'crm',
  'crm:companies': 'crm',
  'crm:deals': 'crm',
  'crm:quotes': 'crm',
  'crm:workflows': 'crm',
  'crm:sequences': 'crm',
  'crm:tickets': 'crm',
  'crm:analytics': 'crm',
  'crm:settings': 'crm',
  // HRMS
  'hrms:employees': 'hrms',
  'hrms:org_chart': 'hrms',
  'hrms:attendance': 'hrms',
  'hrms:leave': 'hrms',
  'hrms:payroll': 'hrms',
  'hrms:performance': 'hrms',
  'hrms:lifecycle': 'hrms',
  'hrms:talent_planning': 'hrms',
  'hrms:departments': 'hrms',
  'hrms:holidays': 'hrms',
  'hrms:documents': 'hrms',
  'hrms:ai': 'hrms',
  'hrms:sensitive': 'hrms',
  'hrms:settings': 'hrms',
  // Recruitment
  'recruitment:requisitions': 'recruitment',
  'recruitment:jobs': 'recruitment',
  'recruitment:pipeline': 'recruitment',
  'recruitment:candidates': 'recruitment',
  'recruitment:talent_pools': 'recruitment',
  'recruitment:referrals': 'recruitment',
  'recruitment:interviews': 'recruitment',
  'recruitment:offers': 'recruitment',
  'recruitment:analytics': 'recruitment',
  'recruitment:compliance': 'recruitment',
  'recruitment:settings': 'recruitment',
  // Expenses
  'expenses:my_claims': 'expenses',
  'expenses:approvals': 'expenses',
  'expenses:budgets': 'expenses',
  'expenses:categories': 'expenses',
  // Inventory
  'inventory:items': 'inventory',
  'inventory:warehouses': 'inventory',
  'inventory:movements': 'inventory',
  'inventory:procurement': 'inventory',
  'inventory:assets': 'inventory',
  'inventory:ai': 'inventory',
  'inventory:analytics': 'inventory',
  'inventory:suppliers': 'inventory',
  // Analytics
  'analytics:executive': 'analytics',
  'analytics:crm': 'analytics',
  'analytics:hrms': 'analytics',
  'analytics:recruitment': 'analytics',
  'analytics:expenses': 'analytics',
  'analytics:inventory': 'analytics',
  'analytics:ai': 'analytics',
};

export interface PermissionCatalog {
  modules: PermissionModule[];
  parentModules?: PermissionParentModule[];
  parentToChildren?: Record<string, string[]>;
  childToParent?: Record<string, string>;
  actions: PermissionAction[];
  roles: PermissionRole[];
  activeRoles?: PermissionRole[];
}

export interface PermissionRow {
  role: PermissionRole;
  module: PermissionModule;
  enabled: boolean;
  actions: PermissionAction[];
}

export interface PermissionMatrixResponse {
  matrix: PermissionRow[];
  activeRoles?: PermissionRole[];
  catalog?: PermissionCatalog;
}

export interface PermissionUpdate {
  updates: PermissionRow[];
}

export interface ModuleMetaItem {
  label: string;
  description: string;
  color: string;
  badgeBg: string;
  badgeBorder: string;
  parent?: PermissionParentModule;
  isParent?: boolean;
}

/** Human-friendly module and submodule definitions */
export const MODULE_METADATA: Record<PermissionModule, ModuleMetaItem> = {
  // ── Core Parent Modules ──
  crm: {
    label: 'CRM',
    description: 'Leads, pipeline, deals & customer relationships parent module',
    color: 'text-orange-600',
    badgeBg: 'bg-orange-50',
    badgeBorder: 'border-orange-200',
    isParent: true,
  },
  hrms: {
    label: 'HRMS',
    description: 'Attendance, leaves, directory & human resource management parent module',
    color: 'text-amber-600',
    badgeBg: 'bg-amber-50',
    badgeBorder: 'border-amber-200',
    isParent: true,
  },
  recruitment: {
    label: 'Recruitment',
    description: 'Job postings, candidates & ATS interview pipelines parent module',
    color: 'text-rose-600',
    badgeBg: 'bg-rose-50',
    badgeBorder: 'border-rose-200',
    isParent: true,
  },
  expenses: {
    label: 'Expenses',
    description: 'Claims, approvals, budgets & spend tracking parent module',
    color: 'text-emerald-600',
    badgeBg: 'bg-emerald-50',
    badgeBorder: 'border-emerald-200',
    isParent: true,
  },
  inventory: {
    label: 'Inventory',
    description: 'Products, stock tracking, warehouses & supply chain parent module',
    color: 'text-blue-600',
    badgeBg: 'bg-blue-50',
    badgeBorder: 'border-blue-200',
    isParent: true,
  },
  analytics: {
    label: 'Analytics',
    description: 'Unified cross-functional BI reports & executive dashboards parent module',
    color: 'text-purple-600',
    badgeBg: 'bg-purple-50',
    badgeBorder: 'border-purple-200',
    isParent: true,
  },
  settings: {
    label: 'Settings',
    description: 'System configurations & organization preferences',
    color: 'text-slate-600',
    badgeBg: 'bg-slate-50',
    badgeBorder: 'border-slate-200',
    isParent: true,
  },

  // ── CRM Sub-Modules ──
  'crm:leads': {
    label: 'CRM · Leads',
    description: 'Inbound lead acquisition, scoring & qualification',
    color: 'text-orange-600',
    badgeBg: 'bg-orange-50/60',
    badgeBorder: 'border-orange-200/60',
    parent: 'crm',
  },
  'crm:pipeline': {
    label: 'CRM · Pipeline',
    description: 'Visual sales funnel & deal stage progression',
    color: 'text-orange-600',
    badgeBg: 'bg-orange-50/60',
    badgeBorder: 'border-orange-200/60',
    parent: 'crm',
  },
  'crm:contacts': {
    label: 'CRM · Contacts',
    description: 'Client individual contacts & communication history',
    color: 'text-orange-600',
    badgeBg: 'bg-orange-50/60',
    badgeBorder: 'border-orange-200/60',
    parent: 'crm',
  },
  'crm:companies': {
    label: 'CRM · Companies',
    description: 'Corporate accounts & 360-degree company intelligence',
    color: 'text-orange-600',
    badgeBg: 'bg-orange-50/60',
    badgeBorder: 'border-orange-200/60',
    parent: 'crm',
  },
  'crm:deals': {
    label: 'CRM · Deals',
    description: 'Deal negotiations, contract value & closing milestones',
    color: 'text-orange-600',
    badgeBg: 'bg-orange-50/60',
    badgeBorder: 'border-orange-200/60',
    parent: 'crm',
  },
  'crm:quotes': {
    label: 'CRM · Quotes & Invoices',
    description: 'Commercial pricing proposals, estimates & invoices',
    color: 'text-orange-600',
    badgeBg: 'bg-orange-50/60',
    badgeBorder: 'border-orange-200/60',
    parent: 'crm',
  },
  'crm:workflows': {
    label: 'CRM · Workflows',
    description: 'Automated triggers, stage webhooks & action chains',
    color: 'text-orange-600',
    badgeBg: 'bg-orange-50/60',
    badgeBorder: 'border-orange-200/60',
    parent: 'crm',
  },
  'crm:sequences': {
    label: 'CRM · Sequences',
    description: 'Outreach cadences & multi-touch email sequences',
    color: 'text-orange-600',
    badgeBg: 'bg-orange-50/60',
    badgeBorder: 'border-orange-200/60',
    parent: 'crm',
  },
  'crm:tickets': {
    label: 'CRM · Support Tickets',
    description: 'Customer inquiries, issues & SLA ticket management',
    color: 'text-orange-600',
    badgeBg: 'bg-orange-50/60',
    badgeBorder: 'border-orange-200/60',
    parent: 'crm',
  },
  'crm:analytics': {
    label: 'CRM · Analytics',
    description: 'Sales velocity, win/loss conversion rates & forecasting',
    color: 'text-orange-600',
    badgeBg: 'bg-orange-50/60',
    badgeBorder: 'border-orange-200/60',
    parent: 'crm',
  },
  'crm:settings': {
    label: 'CRM · Settings',
    description: 'Pipelines, custom fields & lead distribution rules',
    color: 'text-orange-600',
    badgeBg: 'bg-orange-50/60',
    badgeBorder: 'border-orange-200/60',
    parent: 'crm',
  },

  // ── HRMS Sub-Modules ──
  'hrms:employees': {
    label: 'HRMS · Employees',
    description: 'Staff directory, team profiles & employee records',
    color: 'text-amber-600',
    badgeBg: 'bg-amber-50/60',
    badgeBorder: 'border-amber-200/60',
    parent: 'hrms',
  },
  'hrms:org_chart': {
    label: 'HRMS · Org Chart',
    description: 'Reporting hierarchy & department organizational tree',
    color: 'text-amber-600',
    badgeBg: 'bg-amber-50/60',
    badgeBorder: 'border-amber-200/60',
    parent: 'hrms',
  },
  'hrms:attendance': {
    label: 'HRMS · Attendance',
    description: 'Check-in/out records, work hours & timesheets',
    color: 'text-amber-600',
    badgeBg: 'bg-amber-50/60',
    badgeBorder: 'border-amber-200/60',
    parent: 'hrms',
  },
  'hrms:leave': {
    label: 'HRMS · Leave',
    description: 'Vacation requests, sick leave balances & approvals',
    color: 'text-amber-600',
    badgeBg: 'bg-amber-50/60',
    badgeBorder: 'border-amber-200/60',
    parent: 'hrms',
  },
  'hrms:payroll': {
    label: 'HRMS · Payroll',
    description: 'Salary structures, payroll cycles & payslips',
    color: 'text-amber-600',
    badgeBg: 'bg-amber-50/60',
    badgeBorder: 'border-amber-200/60',
    parent: 'hrms',
  },
  'hrms:performance': {
    label: 'HRMS · Performance',
    description: 'Goals, OKRs, reviews & 360-degree feedback',
    color: 'text-amber-600',
    badgeBg: 'bg-amber-50/60',
    badgeBorder: 'border-amber-200/60',
    parent: 'hrms',
  },
  'hrms:lifecycle': {
    label: 'HRMS · Lifecycle',
    description: 'Onboarding checklists, role transitions & offboarding',
    color: 'text-amber-600',
    badgeBg: 'bg-amber-50/60',
    badgeBorder: 'border-amber-200/60',
    parent: 'hrms',
  },
  'hrms:talent_planning': {
    label: 'HRMS · Talent Planning',
    description: 'Skills matrix, 9-box grid & succession planning',
    color: 'text-amber-600',
    badgeBg: 'bg-amber-50/60',
    badgeBorder: 'border-amber-200/60',
    parent: 'hrms',
  },
  'hrms:departments': {
    label: 'HRMS · Departments',
    description: 'Department units, team heads & cost centers',
    color: 'text-amber-600',
    badgeBg: 'bg-amber-50/60',
    badgeBorder: 'border-amber-200/60',
    parent: 'hrms',
  },
  'hrms:holidays': {
    label: 'HRMS · Holidays',
    description: 'Company holiday calendar & regional work schedules',
    color: 'text-amber-600',
    badgeBg: 'bg-amber-50/60',
    badgeBorder: 'border-amber-200/60',
    parent: 'hrms',
  },
  'hrms:documents': {
    label: 'HRMS · Documents',
    description: 'Employee contracts, certifications & policies',
    color: 'text-amber-600',
    badgeBg: 'bg-amber-50/60',
    badgeBorder: 'border-amber-200/60',
    parent: 'hrms',
  },
  'hrms:ai': {
    label: 'HRMS · AI Copilot',
    description: 'AI assistant for HR analytics & employee inquiries',
    color: 'text-amber-600',
    badgeBg: 'bg-amber-50/60',
    badgeBorder: 'border-amber-200/60',
    parent: 'hrms',
  },
  'hrms:sensitive': {
    label: 'HRMS · Sensitive Data',
    description: 'Bank account numbers, SSN/tax IDs & compensation data',
    color: 'text-red-600',
    badgeBg: 'bg-red-50/60',
    badgeBorder: 'border-red-200/60',
    parent: 'hrms',
  },
  'hrms:settings': {
    label: 'HRMS · Settings',
    description: 'Leave policies, work hours & approval chains',
    color: 'text-amber-600',
    badgeBg: 'bg-amber-50/60',
    badgeBorder: 'border-amber-200/60',
    parent: 'hrms',
  },

  // ── Recruitment Sub-Modules ──
  'recruitment:requisitions': {
    label: 'Recruitment · Requisitions',
    description: 'Hiring headcount requests, budget approvals & roles',
    color: 'text-rose-600',
    badgeBg: 'bg-rose-50/60',
    badgeBorder: 'border-rose-200/60',
    parent: 'recruitment',
  },
  'recruitment:jobs': {
    label: 'Recruitment · Job Openings',
    description: 'Job postings, descriptions & careers page sync',
    color: 'text-rose-600',
    badgeBg: 'bg-rose-50/60',
    badgeBorder: 'border-rose-200/60',
    parent: 'recruitment',
  },
  'recruitment:pipeline': {
    label: 'Recruitment · ATS Pipeline',
    description: 'Candidate stage progression, scoring & Kanban board',
    color: 'text-rose-600',
    badgeBg: 'bg-rose-50/60',
    badgeBorder: 'border-rose-200/60',
    parent: 'recruitment',
  },
  'recruitment:candidates': {
    label: 'Recruitment · Candidates',
    description: 'Applicant resumes, parsed profiles & communications',
    color: 'text-rose-600',
    badgeBg: 'bg-rose-50/60',
    badgeBorder: 'border-rose-200/60',
    parent: 'recruitment',
  },
  'recruitment:talent_pools': {
    label: 'Recruitment · Talent Pools',
    description: 'Sourced candidate databases & nurture lists',
    color: 'text-rose-600',
    badgeBg: 'bg-rose-50/60',
    badgeBorder: 'border-rose-200/60',
    parent: 'recruitment',
  },
  'recruitment:referrals': {
    label: 'Recruitment · Referrals',
    description: 'Internal employee referral submissions & bonus tracking',
    color: 'text-rose-600',
    badgeBg: 'bg-rose-50/60',
    badgeBorder: 'border-rose-200/60',
    parent: 'recruitment',
  },
  'recruitment:interviews': {
    label: 'Recruitment · Interviews',
    description: 'Interview rounds, scorecards & panel schedules',
    color: 'text-rose-600',
    badgeBg: 'bg-rose-50/60',
    badgeBorder: 'border-rose-200/60',
    parent: 'recruitment',
  },
  'recruitment:offers': {
    label: 'Recruitment · Offers',
    description: 'Offer letters, compensation approval & e-signing',
    color: 'text-rose-600',
    badgeBg: 'bg-rose-50/60',
    badgeBorder: 'border-rose-200/60',
    parent: 'recruitment',
  },
  'recruitment:analytics': {
    label: 'Recruitment · Analytics',
    description: 'Time-to-hire, source effectiveness & candidate conversion',
    color: 'text-rose-600',
    badgeBg: 'bg-rose-50/60',
    badgeBorder: 'border-rose-200/60',
    parent: 'recruitment',
  },
  'recruitment:compliance': {
    label: 'Recruitment · Compliance',
    description: 'EEO reporting, GDPR data retention & hiring audit logs',
    color: 'text-rose-600',
    badgeBg: 'bg-rose-50/60',
    badgeBorder: 'border-rose-200/60',
    parent: 'recruitment',
  },
  'recruitment:settings': {
    label: 'Recruitment · Settings',
    description: 'ATS stages, scorecard templates & email templates',
    color: 'text-rose-600',
    badgeBg: 'bg-rose-50/60',
    badgeBorder: 'border-rose-200/60',
    parent: 'recruitment',
  },

  // ── Expenses Sub-Modules ──
  'expenses:my_claims': {
    label: 'Expenses · My Claims',
    description: 'Receipt scanning, reimbursement claims & status',
    color: 'text-emerald-600',
    badgeBg: 'bg-emerald-50/60',
    badgeBorder: 'border-emerald-200/60',
    parent: 'expenses',
  },
  'expenses:approvals': {
    label: 'Expenses · Approvals',
    description: 'Manager approval queue & finance disbursal review',
    color: 'text-emerald-600',
    badgeBg: 'bg-emerald-50/60',
    badgeBorder: 'border-emerald-200/60',
    parent: 'expenses',
  },
  'expenses:budgets': {
    label: 'Expenses · Budgets',
    description: 'Departmental budgets, cost allocations & limits',
    color: 'text-emerald-600',
    badgeBg: 'bg-emerald-50/60',
    badgeBorder: 'border-emerald-200/60',
    parent: 'expenses',
  },
  'expenses:categories': {
    label: 'Expenses · Categories',
    description: 'Expense categories, tax rules & policy thresholds',
    color: 'text-emerald-600',
    badgeBg: 'bg-emerald-50/60',
    badgeBorder: 'border-emerald-200/60',
    parent: 'expenses',
  },

  // ── Inventory Sub-Modules ──
  'inventory:items': {
    label: 'Inventory · Items & Catalog',
    description: 'Product SKUs, catalog pricing & reorder thresholds',
    color: 'text-blue-600',
    badgeBg: 'bg-blue-50/60',
    badgeBorder: 'border-blue-200/60',
    parent: 'inventory',
  },
  'inventory:warehouses': {
    label: 'Inventory · Warehouses',
    description: 'Storage locations, aisles, zones & bin layouts',
    color: 'text-blue-600',
    badgeBg: 'bg-blue-50/60',
    badgeBorder: 'border-blue-200/60',
    parent: 'inventory',
  },
  'inventory:movements': {
    label: 'Inventory · Stock Movements',
    description: 'Stock transfers, receipting, adjustments & write-offs',
    color: 'text-blue-600',
    badgeBg: 'bg-blue-50/60',
    badgeBorder: 'border-blue-200/60',
    parent: 'inventory',
  },
  'inventory:procurement': {
    label: 'Inventory · Procurement',
    description: 'Purchase orders, supplier bids & receiving receipts',
    color: 'text-blue-600',
    badgeBg: 'bg-blue-50/60',
    badgeBorder: 'border-blue-200/60',
    parent: 'inventory',
  },
  'inventory:assets': {
    label: 'Inventory · Assets',
    description: 'Company hardware, serial tracking & assignments',
    color: 'text-blue-600',
    badgeBg: 'bg-blue-50/60',
    badgeBorder: 'border-blue-200/60',
    parent: 'inventory',
  },
  'inventory:ai': {
    label: 'Inventory · AI Radar',
    description: 'Demand forecasting & stockout risk prediction',
    color: 'text-blue-600',
    badgeBg: 'bg-blue-50/60',
    badgeBorder: 'border-blue-200/60',
    parent: 'inventory',
  },
  'inventory:analytics': {
    label: 'Inventory · Analytics',
    description: 'Inventory valuation, stock turnover & dead stock audit',
    color: 'text-blue-600',
    badgeBg: 'bg-blue-50/60',
    badgeBorder: 'border-blue-200/60',
    parent: 'inventory',
  },
  'inventory:suppliers': {
    label: 'Inventory · Suppliers',
    description: 'Vendor directory, lead times & rating history',
    color: 'text-blue-600',
    badgeBg: 'bg-blue-50/60',
    badgeBorder: 'border-blue-200/60',
    parent: 'inventory',
  },

  // ── Analytics Sub-Modules ──
  'analytics:executive': {
    label: 'Analytics · Executive',
    description: 'High-level executive metrics, KPIs & company performance',
    color: 'text-purple-600',
    badgeBg: 'bg-purple-50/60',
    badgeBorder: 'border-purple-200/60',
    parent: 'analytics',
  },
  'analytics:crm': {
    label: 'Analytics · CRM',
    description: 'Revenue trends, deal velocity & pipeline performance',
    color: 'text-purple-600',
    badgeBg: 'bg-purple-50/60',
    badgeBorder: 'border-purple-200/60',
    parent: 'analytics',
  },
  'analytics:hrms': {
    label: 'Analytics · HRMS',
    description: 'Headcount growth, retention rates & attendance analytics',
    color: 'text-purple-600',
    badgeBg: 'bg-purple-50/60',
    badgeBorder: 'border-purple-200/60',
    parent: 'analytics',
  },
  'analytics:recruitment': {
    label: 'Analytics · Recruitment',
    description: 'Offer acceptance ratios, candidate channel efficiency',
    color: 'text-purple-600',
    badgeBg: 'bg-purple-50/60',
    badgeBorder: 'border-purple-200/60',
    parent: 'analytics',
  },
  'analytics:expenses': {
    label: 'Analytics · Expenses',
    description: 'Cash outflow by category & budget variance analysis',
    color: 'text-purple-600',
    badgeBg: 'bg-purple-50/60',
    badgeBorder: 'border-purple-200/60',
    parent: 'analytics',
  },
  'analytics:inventory': {
    label: 'Analytics · Inventory',
    description: 'Holding costs, shrinkage & supply chain bottlenecks',
    color: 'text-purple-600',
    badgeBg: 'bg-purple-50/60',
    badgeBorder: 'border-purple-200/60',
    parent: 'analytics',
  },
  'analytics:ai': {
    label: 'Analytics · AI Synthesis',
    description: 'Automated executive narrative summaries & insights',
    color: 'text-purple-600',
    badgeBg: 'bg-purple-50/60',
    badgeBorder: 'border-purple-200/60',
    parent: 'analytics',
  },
};
