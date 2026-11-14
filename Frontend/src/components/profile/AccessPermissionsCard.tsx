import React from 'react';
import { Link } from 'react-router-dom';
import {
  Shield,
  CheckCircle2,
  Lock,
  MinusCircle,
  ExternalLink,
  Users,
  Briefcase,
  Receipt,
  Boxes,
  PhoneCall,
  BarChart3,
  Sliders,
} from 'lucide-react';
import { ROLE_LABELS, type Role } from '../../types/user';

interface AccessPermissionsCardProps {
  role: Role;
}

type AccessLevel = 'granted' | 'limited' | 'none';

interface ModulePermission {
  id: string;
  name: string;
  description: string;
  icon: React.ReactNode;
  level: AccessLevel;
}

const ROLE_DESCRIPTIONS: Record<Role, { headline: string; sub: string }> = {
  super_admin: {
    headline: 'Super Administrator',
    sub: 'Full system privileges across all tenant modules, accounts, system settings, and audit logs.',
  },
  admin: {
    headline: 'Administrator',
    sub: 'Oversees daily operations, account provisioning, organizational settings, and approvals.',
  },
  manager: {
    headline: 'Team Manager',
    sub: 'Team lead privileges including approving attendance, leave requests, and reviewing assigned pipeline.',
  },
  hr: {
    headline: 'Human Resources',
    sub: 'Manages employee lifecycles, attendance, leaves, recruitment pipelines, and company policies.',
  },
  recruiter: {
    headline: 'Talent Recruiter',
    sub: 'Sources, screens, coordinates interviews, and manages candidate pipelines.',
  },
  sales: {
    headline: 'Sales Executive',
    sub: 'Manages customer relationships, leads, deals, contacts, and sales pipelines.',
  },
  finance: {
    headline: 'Finance Specialist',
    sub: 'Oversees budgets, expense approvals, payment reconciliations, and financial reporting.',
  },
  inventory_manager: {
    headline: 'Inventory Manager',
    sub: 'Tracks stock levels, manages purchase orders, suppliers, and warehouse assets.',
  },
  employee: {
    headline: 'Team Member',
    sub: 'Standard employee access for daily clock-ins, leave applications, expense submissions, and profile management.',
  },
  intern: {
    headline: 'Intern',
    sub: 'Entry-level access for self-service attendance, task tracking, and leave requests.',
  },
};

const getModuleAccessList = (role: Role): ModulePermission[] => {
  const isSuper = role === 'super_admin';
  const isAdmin = role === 'admin';

  return [
    {
      id: 'hrms',
      name: 'HRMS & Attendance',
      description: 'Employee records, shifts, time tracking, leave approvals',
      icon: <Users className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />,
      level: isSuper || isAdmin || role === 'hr' ? 'granted' : 'limited',
    },
    {
      id: 'recruitment',
      name: 'Recruitment',
      description: 'Job postings, candidates, pipeline & interview schedules',
      icon: <Briefcase className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />,
      level:
        isSuper || isAdmin || role === 'recruiter' || role === 'hr'
          ? 'granted'
          : role === 'manager'
          ? 'limited'
          : 'none',
    },
    {
      id: 'expenses',
      name: 'Expenses',
      description: 'Reimbursement claims, corporate budgets & approvals',
      icon: <Receipt className="w-4 h-4 text-violet-600 dark:text-violet-400" />,
      level: isSuper || isAdmin || role === 'finance' ? 'granted' : 'limited',
    },
    {
      id: 'inventory',
      name: 'Inventory',
      description: 'Products, stock levels, suppliers & purchase orders',
      icon: <Boxes className="w-4 h-4 text-amber-600 dark:text-amber-400" />,
      level:
        isSuper || isAdmin || role === 'inventory_manager'
          ? 'granted'
          : role === 'manager' || role === 'sales'
          ? 'limited'
          : 'none',
    },
    {
      id: 'crm',
      name: 'CRM',
      description: 'Deals, customer accounts, contacts & sales funnels',
      icon: <PhoneCall className="w-4 h-4 text-sky-600 dark:text-sky-400" />,
      level:
        isSuper || isAdmin || role === 'sales'
          ? 'granted'
          : role === 'manager'
          ? 'limited'
          : 'none',
    },
    {
      id: 'analytics',
      name: 'Analytics',
      description: 'Tenant, company, and user-level cross-module intelligence',
      icon: <BarChart3 className="w-4 h-4 text-[#ea580c] dark:text-[#ff7a59]" />,
      level:
        isSuper || isAdmin || role === 'finance'
          ? 'granted'
          : role === 'manager' || role === 'hr' || role === 'sales'
          ? 'limited'
          : 'none',
    },
    {
      id: 'admin',
      name: 'Admin Panel',
      description: 'Workspace provisioning, roles, permissions & security',
      icon: <Sliders className="w-4 h-4 text-rose-600 dark:text-rose-400" />,
      level: isSuper ? 'granted' : isAdmin ? 'granted' : role === 'hr' ? 'limited' : 'none',
    },
  ];
};

export const AccessPermissionsCard: React.FC<AccessPermissionsCardProps> = ({ role }) => {
  const roleMeta = ROLE_DESCRIPTIONS[role] || ROLE_DESCRIPTIONS.employee;
  const roleLabel = ROLE_LABELS[role] || role;
  const modules = getModuleAccessList(role);

  return (
    <div className="rounded-2xl bg-white dark:bg-slate-900/90 border border-slate-200/90 dark:border-slate-800 shadow-xs overflow-hidden">
      {/* Header */}
      <div className="p-5 sm:p-6 border-b border-slate-100 dark:border-slate-800">
        <div className="flex items-center justify-between gap-2 mb-2">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Access Level & Scope
          </span>
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-orange-50 dark:bg-orange-950/40 text-[#ea580c] dark:text-[#ff7a59] border border-orange-200 dark:border-orange-800/60">
            <Shield className="w-3 h-3" />
            {roleLabel}
          </span>
        </div>
        <h2 className="text-base font-bold text-slate-900 dark:text-white tracking-tight">
          {roleMeta.headline}
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
          {roleMeta.sub}
        </p>
      </div>

      {/* Module Access List */}
      <div className="p-5 sm:p-6 space-y-3">
        <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
          Module Privileges
        </p>
        <div className="space-y-2.5">
          {modules.map((m) => (
            <div
              key={m.id}
              className="flex items-center justify-between gap-3 p-2.5 rounded-xl bg-slate-50/75 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800/60"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="p-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700/60 flex-shrink-0">
                  {m.icon}
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate">
                    {m.name}
                  </p>
                  <p className="text-[11px] text-slate-500 truncate hidden sm:block">
                    {m.description}
                  </p>
                </div>
              </div>
              <div className="flex-shrink-0">
                {m.level === 'granted' && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60">
                    <CheckCircle2 className="w-3 h-3" />
                    Granted
                  </span>
                )}
                {m.level === 'limited' && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-800/60">
                    <span className="w-1.5 h-1.5 rounded-full bg-sky-500" />
                    Limited
                  </span>
                )}
                {m.level === 'none' && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-700">
                    <MinusCircle className="w-3 h-3" />
                    No Access
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* View all permissions footer link */}
        <div className="pt-2 border-t border-slate-100 dark:border-slate-800 text-center">
          <Link
            to={role === 'super_admin' ? '/dashboard/permissions' : '/dashboard/accounts'}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#ea580c] dark:text-[#ff7a59] hover:underline"
          >
            <span>View Full Permissions Matrix</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
};
