import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard,
  Users,
  UserRound,
  UserPlus,
  Briefcase,
  Receipt,
  Package,
  BarChart3,
  Building2,
  ShieldCheck,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  UserPlus as LeadIcon,
  Kanban,
  BookUser,
  Handshake,
  Clock,
  CalendarOff,
  Network,
  CalendarClock as CalendarEvent,
  FileText,
  Gauge,
  ChevronsUpDown,
  Search,
  CheckSquare,
  PieChart,
  Tags,
  FileCheck,
  Sliders,
  Database,
  Truck,
  Boxes,
  ArrowLeftRight,
  ShoppingCart,
  Laptop,
  Banknote,
  Award,
  UserCheck,
  GraduationCap,
  Zap,
  Mail,
  LifeBuoy,
} from 'lucide-react';
import { clsx } from 'clsx';
import { SidebarNavItem } from './SidebarNavItem';
import { SidebarNavGroup } from './SidebarNavGroup';
import { useModuleAccess } from '../../hooks/useModuleAccess';
import { UserMenu } from './UserMenu';
import { useAuth } from '../../contexts/AuthContext';
import type { Role } from '../../types/user';
import type { FocusArea } from '../../types/organization';
import type { PermissionModule } from '../../types/permissions';
import { NebulaLogo } from '../ui/NebulaLogo';

interface NavItem {
  to: string;
  icon: React.ReactNode;
  label: string;
  emphasized?: boolean;
}

const pathToModuleMap: Record<string, PermissionModule> = {
  '/dashboard/crm': 'crm',
  '/dashboard/hrms': 'hrms',
  '/dashboard/recruitment': 'recruitment',
  '/dashboard/expenses': 'expenses',
  '/dashboard/inventory': 'inventory',
  '/dashboard/analytics': 'analytics',
};

const subPathToChildModuleMap: Record<string, PermissionModule> = {
  // CRM
  '/dashboard/crm/leads': 'crm:leads',
  '/dashboard/crm/pipeline': 'crm:pipeline',
  '/dashboard/crm/contacts': 'crm:contacts',
  '/dashboard/crm/companies': 'crm:companies',
  '/dashboard/crm/deals': 'crm:deals',
  '/dashboard/crm/quotes': 'crm:quotes',
  '/dashboard/crm/workflows': 'crm:workflows',
  '/dashboard/crm/sequences': 'crm:sequences',
  '/dashboard/crm/tickets': 'crm:tickets',
  '/dashboard/crm/analytics': 'crm:analytics',
  '/dashboard/crm/settings': 'crm:settings',

  // HRMS
  '/dashboard/hrms/employees': 'hrms:employees',
  '/dashboard/hrms/org-chart': 'hrms:org_chart',
  '/dashboard/hrms/attendance': 'hrms:attendance',
  '/dashboard/hrms/leave': 'hrms:leave',
  '/dashboard/hrms/payroll': 'hrms:payroll',
  '/dashboard/hrms/performance': 'hrms:performance',
  '/dashboard/hrms/lifecycle': 'hrms:lifecycle',
  '/dashboard/hrms/talent-planning': 'hrms:talent_planning',
  '/dashboard/hrms/departments': 'hrms:departments',
  '/dashboard/hrms/holidays': 'hrms:holidays',
  '/dashboard/hrms/documents': 'hrms:documents',
  '/dashboard/hrms/settings': 'hrms:settings',

  // Recruitment
  '/dashboard/recruitment/requisitions': 'recruitment:requisitions',
  '/dashboard/recruitment/jobs': 'recruitment:jobs',
  '/dashboard/recruitment/pipeline': 'recruitment:pipeline',
  '/dashboard/recruitment/candidates': 'recruitment:candidates',
  '/dashboard/recruitment/talent-pools': 'recruitment:talent_pools',
  '/dashboard/recruitment/referrals': 'recruitment:referrals',
  '/dashboard/recruitment/interviews': 'recruitment:interviews',
  '/dashboard/recruitment/offers': 'recruitment:offers',
  '/dashboard/recruitment/analytics': 'recruitment:analytics',
  '/dashboard/recruitment/compliance': 'recruitment:compliance',
  '/dashboard/recruitment/settings': 'recruitment:settings',

  // Expenses
  '/dashboard/expenses/my-claims': 'expenses:my_claims',
  '/dashboard/expenses/approvals': 'expenses:approvals',
  '/dashboard/expenses/budgets': 'expenses:budgets',
  '/dashboard/expenses/categories': 'expenses:categories',

  // Inventory
  '/dashboard/inventory/items': 'inventory:items',
  '/dashboard/inventory/warehouses': 'inventory:warehouses',
  '/dashboard/inventory/movements': 'inventory:movements',
  '/dashboard/inventory/procurement': 'inventory:procurement',
  '/dashboard/inventory/assets': 'inventory:assets',
  '/dashboard/inventory/ai': 'inventory:ai',
  '/dashboard/inventory/analytics': 'inventory:analytics',
  '/dashboard/inventory/suppliers': 'inventory:suppliers',
};

const getNavConfig = (
  role: Role,
  primaryFocus: FocusArea[] = []
): { primary: NavItem[]; secondary: NavItem[] } => {
  const isEmployee = role === 'employee' || role === 'intern';
  const isAllEnabled = !primaryFocus || primaryFocus.length === 0 || primaryFocus.includes('all');

  const filterByFocus = (items: NavItem[]): NavItem[] => {
    if (isAllEnabled) return items;
    return items.filter((item) => {
      if (item.to === '/dashboard') return true;
      const mod = pathToModuleMap[item.to];
      return mod ? primaryFocus.includes(mod as FocusArea) : true;
    });
  };

  // Role-targeted base module list
  let visibleModules: NavItem[] = [];

  if (role === 'super_admin' || role === 'admin') {
    visibleModules = [
      { to: '/dashboard', icon: <LayoutDashboard className="w-5 h-5" />, label: 'Dashboard' },
      { to: '/dashboard/crm', icon: <Users className="w-5 h-5" />, label: 'CRM' },
      { to: '/dashboard/hrms', icon: <UserRound className="w-5 h-5" />, label: 'HRMS' },
      { to: '/dashboard/recruitment', icon: <Briefcase className="w-5 h-5" />, label: 'Recruitment' },
      { to: '/dashboard/expenses', icon: <Receipt className="w-5 h-5" />, label: 'Expenses' },
      { to: '/dashboard/inventory', icon: <Package className="w-5 h-5" />, label: 'Inventory' },
      { to: '/dashboard/analytics', icon: <BarChart3 className="w-5 h-5" />, label: 'Analytics' },
    ];
  } else if (role === 'manager') {
    visibleModules = [
      { to: '/dashboard', icon: <LayoutDashboard className="w-5 h-5" />, label: 'Manager Dashboard' },
      { to: '/dashboard/crm', icon: <Users className="w-5 h-5" />, label: 'CRM' },
      { to: '/dashboard/hrms', icon: <UserRound className="w-5 h-5" />, label: 'HRMS' },
      { to: '/dashboard/recruitment', icon: <Briefcase className="w-5 h-5" />, label: 'Recruitment' },
      { to: '/dashboard/expenses', icon: <Receipt className="w-5 h-5" />, label: 'Expenses' },
      { to: '/dashboard/inventory', icon: <Package className="w-5 h-5" />, label: 'Inventory' },
      { to: '/dashboard/analytics', icon: <BarChart3 className="w-5 h-5" />, label: 'Analytics' },
    ];
  } else if (role === 'hr') {
    visibleModules = [
      { to: '/dashboard', icon: <LayoutDashboard className="w-5 h-5" />, label: 'HR Dashboard' },
      { to: '/dashboard/hrms', icon: <UserRound className="w-5 h-5" />, label: 'HRMS' },
      { to: '/dashboard/recruitment', icon: <Briefcase className="w-5 h-5" />, label: 'Recruitment' },
      { to: '/dashboard/expenses', icon: <Receipt className="w-5 h-5" />, label: 'Expenses' },
      { to: '/dashboard/analytics', icon: <BarChart3 className="w-5 h-5" />, label: 'Analytics' },
    ];
  } else if (role === 'recruiter') {
    visibleModules = [
      { to: '/dashboard', icon: <LayoutDashboard className="w-5 h-5" />, label: 'Recruiter Dashboard' },
      { to: '/dashboard/recruitment', icon: <Briefcase className="w-5 h-5" />, label: 'Recruitment' },
      { to: '/dashboard/hrms', icon: <UserRound className="w-5 h-5" />, label: 'HRMS' },
      { to: '/dashboard/expenses', icon: <Receipt className="w-5 h-5" />, label: 'Expenses' },
    ];
  } else if (role === 'sales') {
    visibleModules = [
      { to: '/dashboard', icon: <LayoutDashboard className="w-5 h-5" />, label: 'Sales Dashboard' },
      { to: '/dashboard/crm', icon: <Users className="w-5 h-5" />, label: 'CRM' },
      { to: '/dashboard/hrms', icon: <UserRound className="w-5 h-5" />, label: 'HRMS' },
      { to: '/dashboard/expenses', icon: <Receipt className="w-5 h-5" />, label: 'Expenses' },
      { to: '/dashboard/analytics', icon: <BarChart3 className="w-5 h-5" />, label: 'Analytics' },
    ];
  } else if (role === 'finance') {
    visibleModules = [
      { to: '/dashboard', icon: <LayoutDashboard className="w-5 h-5" />, label: 'Finance Dashboard' },
      { to: '/dashboard/expenses', icon: <Receipt className="w-5 h-5" />, label: 'Expenses' },
      { to: '/dashboard/hrms', icon: <UserRound className="w-5 h-5" />, label: 'HRMS' },
      { to: '/dashboard/inventory', icon: <Package className="w-5 h-5" />, label: 'Inventory' },
      { to: '/dashboard/analytics', icon: <BarChart3 className="w-5 h-5" />, label: 'Analytics' },
    ];
  } else if (role === 'inventory_manager' || (role as string) === 'warehouse_manager' || (role as string) === 'procurement_officer') {
    visibleModules = [
      { to: '/dashboard', icon: <LayoutDashboard className="w-5 h-5" />, label: 'Inventory Dashboard' },
      { to: '/dashboard/inventory', icon: <Package className="w-5 h-5" />, label: 'Inventory' },
      { to: '/dashboard/hrms', icon: <UserRound className="w-5 h-5" />, label: 'HRMS' },
      { to: '/dashboard/expenses', icon: <Receipt className="w-5 h-5" />, label: 'Expenses' },
      { to: '/dashboard/analytics', icon: <BarChart3 className="w-5 h-5" />, label: 'Analytics' },
    ];
  } else {
    // Default: Employee / Intern
    visibleModules = [
      { to: '/dashboard', icon: <LayoutDashboard className="w-5 h-5" />, label: 'My Dashboard' },
      { to: '/dashboard/hrms', icon: <UserRound className="w-5 h-5" />, label: 'HRMS' },
      { to: '/dashboard/expenses', icon: <Receipt className="w-5 h-5" />, label: 'Expenses' },
    ];
  }

  const emphasized: Partial<Record<Role, string>> = {
    sales: '/dashboard/crm',
    manager: '/dashboard/crm',
    hr: '/dashboard/hrms',
    recruiter: '/dashboard/recruitment',
    finance: '/dashboard/expenses',
    inventory_manager: '/dashboard/inventory',
  };

  const emphasizedPath = emphasized[role];
  const primary = filterByFocus(visibleModules).map((item) => ({
    ...item,
    emphasized: item.to === emphasizedPath,
  }));

  const secondary: NavItem[] =
    role === 'super_admin'
      ? [
        { to: '/dashboard/admin-panel', icon: <Gauge className="w-5 h-5" />, label: 'Admin Panel' },
        { to: '/dashboard/accounts', icon: <UserPlus className="w-5 h-5" />, label: 'Create Account' },
        { to: '/dashboard/permissions', icon: <ShieldCheck className="w-5 h-5" />, label: 'Permissions' },
      ]
      : role === 'admin'
        ? [
          { to: '/dashboard/admin-panel', icon: <Gauge className="w-5 h-5" />, label: 'Admin Panel' },
          { to: '/dashboard/accounts', icon: <UserPlus className="w-5 h-5" />, label: 'Create Account' },
        ]
        : role === 'hr'
          ? [
            { to: '/dashboard/accounts', icon: <UserPlus className="w-5 h-5" />, label: 'Create Account' },
          ]
          : [];

  return { primary, secondary };
};

interface SidebarProps {
  collapsed: boolean;
  onToggle: () => void;
  mobileOpen: boolean;
  onMobileClose: () => void;
  onOpenQuickJump?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  collapsed,
  onToggle,
  mobileOpen,
  onMobileClose,
  onOpenQuickJump,
}) => {
  const { user, organization } = useAuth();
  const { checkAccess } = useModuleAccess();
  const [logoError, setLogoError] = useState(false);

  useEffect(() => {
    setLogoError(false);
  }, [organization?.logoUrl]);
  const navConfig = getNavConfig(
    user?.role ?? 'employee',
    organization?.primaryFocus ?? []
  );

  const filterSubItems = (items: Array<{ to: string; icon: React.ReactNode; label: string }>) => {
    if (user?.role === 'super_admin' || user?.role === 'admin') return items;
    return items.filter((sub) => {
      const childMod = subPathToChildModuleMap[sub.to];
      if (!childMod) return true;
      return checkAccess(childMod);
    });
  };

  const sidebarContent = (
    <div
      className="post-login-sidebar flex flex-col h-full select-none"
      style={{ background: '#fafafb' }}
    >
      {/* ── Header / Logo ── */}
      <div
        className={clsx(
          'flex items-center py-3.5 transition-all duration-200',
          collapsed ? 'justify-center px-3' : 'justify-between px-4'
        )}
        style={{ borderBottom: '1px solid var(--pl-border-subtle)' }}
      >
        {collapsed ? (
          <button
            onClick={onToggle}
            className="group relative flex items-center justify-center p-1.5 rounded-xl hover:bg-slate-100 focus-visible:outline-none transition-all duration-150"
            aria-label="Expand sidebar"
            title="Expand sidebar"
          >
            <NebulaLogo compact showWordmark={false} className="group-hover:scale-105 transition-transform" />
          </button>
        ) : (
          <>
            <div className="flex min-w-0 flex-1 items-center">
              <NebulaLogo className="max-w-full" />
            </div>
            <button
              onClick={onToggle}
              className="ml-auto hidden md:flex flex-shrink-0 w-7 h-7 rounded-lg items-center justify-center transition-all duration-150 focus-visible:outline-none border border-slate-200/80 bg-white hover:bg-slate-100 text-slate-400 hover:text-slate-700 shadow-2xs"
              aria-label="Collapse sidebar"
              title="Collapse sidebar"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          </>
        )}
      </div>

      {/* ── Collapsed Workspace Icon ── */}
      {collapsed && organization && (
        <div className="px-2 pt-2 pb-1 flex justify-center">
          <div
            className="group relative flex items-center justify-center cursor-pointer"
            title={`${organization.name} • ${organization.industry || 'Active Workspace'}`}
          >
            {organization.logoUrl && !logoError ? (
              <div className="w-8 h-8 rounded-lg bg-white border border-slate-200/90 shadow-2xs flex items-center justify-center p-1 overflow-hidden hover:border-slate-300 transition-colors">
                <img
                  src={organization.logoUrl}
                  alt={organization.name}
                  className="w-full h-full object-contain"
                  onError={() => setLogoError(true)}
                />
              </div>
            ) : (
              <div
                className="w-8 h-8 rounded-lg text-white font-bold flex items-center justify-center text-xs shadow-xs"
                style={{
                  backgroundColor: organization.brandColor || undefined,
                  background: !organization.brandColor
                    ? 'linear-gradient(135deg, #f97316 0%, #d97706 100%)'
                    : undefined,
                }}
              >
                {organization.name.charAt(0).toUpperCase()}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── Workspace Card ── */}
      {!collapsed && organization && (
        <div className="px-3 pt-3 pb-1">
          <div className="group flex items-center justify-between p-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-200/90 shadow-2xs hover:border-slate-300 transition-all cursor-pointer">
            <div className="flex items-center gap-2.5 min-w-0">
              {organization.logoUrl && !logoError ? (
                <div className="w-9 h-9 rounded-lg bg-white border border-slate-200/90 shadow-2xs flex items-center justify-center p-1 flex-shrink-0 overflow-hidden group-hover:border-slate-300 transition-colors">
                  <img
                    src={organization.logoUrl}
                    alt={organization.name}
                    className="w-full h-full object-contain rounded-sm"
                    onError={() => setLogoError(true)}
                  />
                </div>
              ) : (
                <div
                  className="w-9 h-9 rounded-lg text-white font-bold flex items-center justify-center text-sm shadow-xs flex-shrink-0"
                  style={{
                    backgroundColor: organization.brandColor || undefined,
                    background: !organization.brandColor
                      ? 'linear-gradient(135deg, #f97316 0%, #d97706 100%)'
                      : undefined,
                  }}
                >
                  {organization.name.charAt(0).toUpperCase()}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-slate-800 truncate leading-tight group-hover:text-slate-900">
                  {organization.name}
                </p>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 flex-shrink-0" />
                  <span className="text-[10px] font-medium text-slate-400 truncate">
                    {organization.industry || 'Active Workspace'}
                  </span>
                </div>
              </div>
            </div>
            <ChevronsUpDown className="w-3.5 h-3.5 text-slate-400 group-hover:text-slate-600 flex-shrink-0" />
          </div>
        </div>
      )}

      {/* ── Quick Search Trigger ── */}
      {!collapsed ? (
        <div className="px-3 pt-1.5 pb-1">
          <button
            type="button"
            onClick={onOpenQuickJump}
            className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-white border border-slate-200/80 text-slate-400 hover:text-slate-600 hover:border-slate-300 text-xs shadow-2xs transition-all cursor-pointer"
            title="Open Quick Jump (Ctrl + K)"
          >
            <div className="flex items-center gap-2">
              <Search className="w-3.5 h-3.5 text-slate-400" />
              <span className="text-[12px]">Quick jump...</span>
            </div>
            <kbd className="px-1.5 py-0.5 text-[9px] font-mono font-medium bg-slate-50 border border-slate-200/80 rounded text-slate-400">
              Ctrl K
            </kbd>
          </button>
        </div>
      ) : (
        <div className="px-2 pt-1 pb-1 flex justify-center">
          <button
            type="button"
            onClick={onOpenQuickJump}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
            title="Quick jump (Ctrl + K)"
          >
            <Search className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* ── Primary nav ── */}
      <nav aria-label="Primary navigation" className="flex-1 overflow-x-hidden overflow-y-auto px-3 py-2 space-y-0.5">
        {!collapsed && (
          <p className="px-3 pt-2 pb-1.5 text-[10.5px] font-mono font-semibold uppercase tracking-wider text-slate-400">
            Core Engines
          </p>
        )}
        {navConfig.primary.map((item) => {
          const mod = pathToModuleMap[item.to];
          if (mod && !checkAccess(mod)) return null;

          if (item.to === '/dashboard/crm') {
            return (
              <SidebarNavGroup
                key={item.to}
                to={item.to}
                icon={item.icon}
                label={item.label}
                collapsed={collapsed}
                subItems={filterSubItems([
                  { to: '/dashboard/crm/leads', icon: <LeadIcon className="w-3.5 h-3.5" />, label: 'Leads' },
                  { to: '/dashboard/crm/pipeline', icon: <Kanban className="w-3.5 h-3.5" />, label: 'Pipeline' },
                  { to: '/dashboard/crm/contacts', icon: <BookUser className="w-3.5 h-3.5" />, label: 'Contacts' },
                  { to: '/dashboard/crm/companies', icon: <Building2 className="w-3.5 h-3.5" />, label: 'Companies' },
                  { to: '/dashboard/crm/deals', icon: <Handshake className="w-3.5 h-3.5" />, label: 'Deals' },
                  { to: '/dashboard/crm/quotes', icon: <FileText className="w-3.5 h-3.5" />, label: 'Quotes & Invoices' },
                  { to: '/dashboard/crm/workflows', icon: <Zap className="w-3.5 h-3.5" />, label: 'Workflows' },
                  { to: '/dashboard/crm/sequences', icon: <Mail className="w-3.5 h-3.5" />, label: 'Sequences' },
                  { to: '/dashboard/crm/tickets', icon: <LifeBuoy className="w-3.5 h-3.5" />, label: 'Support Tickets' },
                  { to: '/dashboard/crm/analytics', icon: <BarChart3 className="w-3.5 h-3.5" />, label: 'Analytics & Forecast' },
                  { to: '/dashboard/crm/settings', icon: <Sliders className="w-3.5 h-3.5" />, label: 'Settings' },
                ])}
              />
            );
          }

          if (item.to === '/dashboard/hrms') {
            const isEmployeeRole = user?.role === 'employee' || user?.role === 'intern';
            const isRecruiterRole = user?.role === 'recruiter';
            const isSalesRole = user?.role === 'sales';

            // Filter subItems based on role
            let hrmsSubItems = [
              { to: '/dashboard/hrms', icon: <LayoutDashboard className="w-3.5 h-3.5" />, label: 'Overview' },
              { to: '/dashboard/hrms/employees', icon: <Users className="w-3.5 h-3.5" />, label: 'Employees' },
              { to: '/dashboard/hrms/org-chart', icon: <Network className="w-3.5 h-3.5" />, label: 'Org Chart' },
              { to: '/dashboard/hrms/attendance', icon: <Clock className="w-3.5 h-3.5" />, label: 'Attendance' },
              { to: '/dashboard/hrms/leave', icon: <CalendarOff className="w-3.5 h-3.5" />, label: 'Leave' },
              { to: '/dashboard/hrms/payroll', icon: <Banknote className="w-3.5 h-3.5" />, label: 'Payroll' },
              { to: '/dashboard/hrms/performance', icon: <Award className="w-3.5 h-3.5" />, label: 'Performance' },
              { to: '/dashboard/hrms/lifecycle', icon: <UserCheck className="w-3.5 h-3.5" />, label: 'Lifecycle & Desk' },
              { to: '/dashboard/hrms/talent-planning', icon: <GraduationCap className="w-3.5 h-3.5" />, label: 'Talent & Planning' },
              { to: '/dashboard/hrms/departments', icon: <Building2 className="w-3.5 h-3.5" />, label: 'Departments' },
              { to: '/dashboard/hrms/holidays', icon: <CalendarEvent className="w-3.5 h-3.5" />, label: 'Holidays' },
              { to: '/dashboard/hrms/documents', icon: <FileText className="w-3.5 h-3.5" />, label: 'Documents' },
              { to: '/dashboard/hrms/settings', icon: <Sliders className="w-3.5 h-3.5" />, label: 'Settings' },
            ];

            if (isEmployeeRole || isRecruiterRole || isSalesRole) {
              hrmsSubItems = [
                { to: '/dashboard/hrms/attendance', icon: <Clock className="w-3.5 h-3.5" />, label: 'My Attendance' },
                { to: '/dashboard/hrms/leave', icon: <CalendarOff className="w-3.5 h-3.5" />, label: 'My Leaves' },
                { to: '/dashboard/hrms/holidays', icon: <CalendarEvent className="w-3.5 h-3.5" />, label: 'Holidays' },
                { to: '/dashboard/hrms/documents', icon: <FileText className="w-3.5 h-3.5" />, label: 'My Documents' },
              ];
            } else if (user?.role === 'finance') {
              hrmsSubItems = [
                { to: '/dashboard/hrms', icon: <LayoutDashboard className="w-3.5 h-3.5" />, label: 'Overview' },
                { to: '/dashboard/hrms/payroll', icon: <Banknote className="w-3.5 h-3.5" />, label: 'Payroll & Disbursal' },
                { to: '/dashboard/hrms/employees', icon: <Users className="w-3.5 h-3.5" />, label: 'Staff Directory' },
                { to: '/dashboard/hrms/leave', icon: <CalendarOff className="w-3.5 h-3.5" />, label: 'Leave' },
                { to: '/dashboard/hrms/attendance', icon: <Clock className="w-3.5 h-3.5" />, label: 'Attendance' },
              ];
            }

            return (
              <SidebarNavGroup
                key={item.to}
                to={item.to}
                icon={item.icon}
                label={item.label}
                collapsed={collapsed}
                subItems={filterSubItems(hrmsSubItems)}
              />
            );
          }

          if (item.to === '/dashboard/recruitment') {
            const isManagerRole = user?.role === 'manager';
            let recSubItems = [
              { to: '/dashboard/recruitment', icon: <LayoutDashboard className="w-3.5 h-3.5" />, label: 'Overview' },
              { to: '/dashboard/recruitment/requisitions', icon: <FileCheck className="w-3.5 h-3.5" />, label: 'Requisitions' },
              { to: '/dashboard/recruitment/jobs', icon: <Briefcase className="w-3.5 h-3.5" />, label: 'Job Openings' },
              { to: '/dashboard/recruitment/pipeline', icon: <Kanban className="w-3.5 h-3.5" />, label: 'ATS Pipeline' },
              { to: '/dashboard/recruitment/candidates', icon: <Users className="w-3.5 h-3.5" />, label: 'Candidates' },
              { to: '/dashboard/recruitment/talent-pools', icon: <Database className="w-3.5 h-3.5" />, label: 'Talent Pools' },
              { to: '/dashboard/recruitment/referrals', icon: <UserPlus className="w-3.5 h-3.5" />, label: 'Referrals' },
              { to: '/dashboard/recruitment/interviews', icon: <CalendarEvent className="w-3.5 h-3.5" />, label: 'Interviews' },
              { to: '/dashboard/recruitment/offers', icon: <FileText className="w-3.5 h-3.5" />, label: 'Offers & Hire' },
              { to: '/dashboard/recruitment/analytics', icon: <BarChart3 className="w-3.5 h-3.5" />, label: 'Analytics & ROI' },
              { to: '/dashboard/recruitment/compliance', icon: <ShieldCheck className="w-3.5 h-3.5" />, label: 'EEO Compliance' },
              { to: '/dashboard/recruitment/settings', icon: <Sliders className="w-3.5 h-3.5" />, label: 'Settings' },
            ];

            if (isManagerRole) {
              recSubItems = [
                { to: '/dashboard/recruitment/requisitions', icon: <FileCheck className="w-3.5 h-3.5" />, label: 'Department Requisitions' },
                { to: '/dashboard/recruitment/jobs', icon: <Briefcase className="w-3.5 h-3.5" />, label: 'Active Jobs' },
                { to: '/dashboard/recruitment/candidates', icon: <Users className="w-3.5 h-3.5" />, label: 'Candidate Review' },
                { to: '/dashboard/recruitment/interviews', icon: <CalendarEvent className="w-3.5 h-3.5" />, label: 'Interview Debriefs' },
                { to: '/dashboard/recruitment/offers', icon: <FileText className="w-3.5 h-3.5" />, label: 'Offer Sign-offs' },
              ];
            }

            return (
              <SidebarNavGroup
                key={item.to}
                to={item.to}
                icon={item.icon}
                label={item.label}
                collapsed={collapsed}
                subItems={filterSubItems(recSubItems)}
              />
            );
          }

          if (item.to === '/dashboard/expenses') {
            const isEmployeeOrSales = user?.role === 'employee' || user?.role === 'intern' || user?.role === 'sales' || user?.role === 'recruiter';
            const isManagerRole = user?.role === 'manager';

            let expSubItems = [
              { to: '/dashboard/expenses', icon: <LayoutDashboard className="w-3.5 h-3.5" />, label: 'Overview' },
              { to: '/dashboard/expenses/my-claims', icon: <Receipt className="w-3.5 h-3.5" />, label: 'My Claims' },
              { to: '/dashboard/expenses/approvals', icon: <CheckSquare className="w-3.5 h-3.5" />, label: 'Approvals' },
              { to: '/dashboard/expenses/budgets', icon: <PieChart className="w-3.5 h-3.5" />, label: 'Budgets' },
              { to: '/dashboard/expenses/categories', icon: <Tags className="w-3.5 h-3.5" />, label: 'Categories & Policy' },
            ];

            if (isEmployeeOrSales) {
              expSubItems = [
                { to: '/dashboard/expenses/my-claims', icon: <Receipt className="w-3.5 h-3.5" />, label: 'My Claims & Scan' },
              ];
            } else if (isManagerRole) {
              expSubItems = [
                { to: '/dashboard/expenses/my-claims', icon: <Receipt className="w-3.5 h-3.5" />, label: 'My Claims' },
                { to: '/dashboard/expenses/approvals', icon: <CheckSquare className="w-3.5 h-3.5" />, label: 'Team Approvals' },
                { to: '/dashboard/expenses/budgets', icon: <PieChart className="w-3.5 h-3.5" />, label: 'Department Budget' },
              ];
            }

            return (
              <SidebarNavGroup
                key={item.to}
                to={item.to}
                icon={item.icon}
                label={item.label}
                collapsed={collapsed}
                subItems={filterSubItems(expSubItems)}
              />
            );
          }

          if (item.to === '/dashboard/inventory') {
            return (
              <SidebarNavGroup
                key={item.to}
                to={item.to}
                icon={item.icon}
                label={item.label}
                collapsed={collapsed}
                subItems={filterSubItems([
                  { to: '/dashboard/inventory', icon: <LayoutDashboard className="w-3.5 h-3.5" />, label: 'Overview' },
                  { to: '/dashboard/inventory/items', icon: <Boxes className="w-3.5 h-3.5" />, label: 'Items & Catalog' },
                  { to: '/dashboard/inventory/warehouses', icon: <Building2 className="w-3.5 h-3.5" />, label: 'Warehouses & Bins' },
                  { to: '/dashboard/inventory/movements', icon: <ArrowLeftRight className="w-3.5 h-3.5" />, label: 'Stock & Movements' },
                  { to: '/dashboard/inventory/procurement', icon: <ShoppingCart className="w-3.5 h-3.5" />, label: 'Procurement & POs' },
                  { to: '/dashboard/inventory/assets', icon: <Laptop className="w-3.5 h-3.5" />, label: 'Equipment & Assets' },
                  { to: '/dashboard/inventory/ai', icon: <Sparkles className="w-3.5 h-3.5" />, label: 'AI Copilot & Radar' },
                  { to: '/dashboard/inventory/analytics', icon: <BarChart3 className="w-3.5 h-3.5" />, label: 'Analytics & Reports' },
                  { to: '/dashboard/inventory/suppliers', icon: <Truck className="w-3.5 h-3.5" />, label: 'Suppliers' },
                ])}
              />
            );
          }

          return (
            <SidebarNavItem
              key={item.to}
              to={item.to}
              icon={item.icon}
              label={item.label}
              collapsed={collapsed}
              emphasized={item.emphasized}
            />
          );
        })}

        {/* ── Organization nav ── */}
        {navConfig.secondary.length > 0 && (
          <div
            className="pt-3 mt-3 space-y-0.5"
            style={{ borderTop: '1px solid var(--pl-border-subtle)' }}
          >
            {!collapsed && (
              <p className="px-3 pt-2 pb-1.5 text-[10.5px] font-mono font-semibold uppercase tracking-wider text-slate-400">
                Platform & Admin
              </p>
            )}
            {navConfig.secondary.map((item) => (
              <SidebarNavItem
                key={item.to}
                to={item.to}
                icon={item.icon}
                label={item.label}
                collapsed={collapsed}
              />
            ))}
          </div>
        )}
      </nav>

      {/* ── User menu ── */}
      <div
        className="px-3 pb-3 pt-2"
        style={{ borderTop: '1px solid var(--pl-border-subtle)' }}
      >
        <UserMenu collapsed={collapsed} />
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile overlay */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm md:hidden"
            onClick={onMobileClose}
            aria-hidden="true"
          />
        )}
      </AnimatePresence>

      {/* Mobile drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.aside
            initial={{ x: -280 }}
            animate={{ x: 0 }}
            exit={{ x: -280 }}
            transition={{ type: 'spring', damping: 28, stiffness: 280 }}
            className="post-login-sidebar fixed inset-y-0 left-0 z-50 w-72 md:hidden"
            style={{
              background: 'var(--pl-sidebar-bg)',
              borderRight: '1px solid var(--pl-border-subtle)',
              boxShadow: '4px 0 24px -8px rgba(0,0,0,0.08)',
            }}
            aria-label="Mobile navigation"
          >
            {sidebarContent}
          </motion.aside>
        )}
      </AnimatePresence>

      {/* Desktop sidebar */}
      <motion.aside
        animate={{ width: collapsed ? 72 : 256 }}
        transition={{ type: 'spring', damping: 30, stiffness: 280 }}
        className="post-login-sidebar hidden md:flex flex-col flex-shrink-0 overflow-hidden"
        style={{
          background: '#fafafb',
          borderRight: '1px solid #e2e8f0',
          boxShadow: '1px 0 2px 0 rgba(0,0,0,0.02)',
        }}
        aria-label="Primary navigation"
      >
        {sidebarContent}
      </motion.aside>
    </>
  );
};
