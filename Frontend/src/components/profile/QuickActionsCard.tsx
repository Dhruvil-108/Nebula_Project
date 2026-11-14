import React from 'react';
import { Link } from 'react-router-dom';
import {
  CalendarPlus,
  Receipt,
  Headphones,
  UserPlus,
  ShieldCheck,
  ChevronRight,
} from 'lucide-react';
import type { Role } from '../../types/user';

interface QuickActionsCardProps {
  role: Role;
}

export const QuickActionsCard: React.FC<QuickActionsCardProps> = ({ role }) => {
  const isSuper = role === 'super_admin';
  const isAdmin = role === 'admin';
  const isHR = role === 'hr';

  const actions = [
    {
      label: 'Apply for Leave',
      description: 'Submit time off or comp-off requests',
      to: '/dashboard/hrms',
      icon: <CalendarPlus className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />,
      bg: 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200/60 dark:border-emerald-800/60',
    },
    {
      label: 'Submit Expense',
      description: 'File claims with receipt attachments',
      to: '/dashboard/expenses',
      icon: <Receipt className="w-4 h-4 text-violet-600 dark:text-violet-400" />,
      bg: 'bg-violet-50 dark:bg-violet-950/40 border-violet-200/60 dark:border-violet-800/60',
    },
    {
      label: 'Raise Support Request',
      description: 'Open a ticket for IT or HR assistance',
      to: '/dashboard/crm',
      icon: <Headphones className="w-4 h-4 text-sky-600 dark:text-sky-400" />,
      bg: 'bg-sky-50 dark:bg-sky-950/40 border-sky-200/60 dark:border-sky-800/60',
    },
    ...(isSuper || isAdmin || isHR
      ? [
          {
            label: 'Provision User Account',
            description: 'Add new workspace teammates and roles',
            to: '/dashboard/accounts',
            icon: <UserPlus className="w-4 h-4 text-[#ea580c] dark:text-[#ff7a59]" />,
            bg: 'bg-orange-50 dark:bg-orange-950/40 border-orange-200/60 dark:border-orange-800/60',
          },
        ]
      : []),
    ...(isSuper
      ? [
          {
            label: 'Permissions Matrix',
            description: 'Inspect and configure tenant RBAC scopes',
            to: '/dashboard/permissions',
            icon: <ShieldCheck className="w-4 h-4 text-rose-600 dark:text-rose-400" />,
            bg: 'bg-rose-50 dark:bg-rose-950/40 border-rose-200/60 dark:border-rose-800/60',
          },
        ]
      : []),
  ];

  return (
    <div className="rounded-2xl bg-white dark:bg-slate-900/90 border border-slate-200/90 dark:border-slate-800 shadow-xs overflow-hidden">
      {/* Header */}
      <div className="p-5 sm:p-6 border-b border-slate-100 dark:border-slate-800">
        <h2 className="text-base font-bold text-slate-900 dark:text-white tracking-tight">
          Quick Actions
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          Frequently used operational shortcuts
        </p>
      </div>

      {/* Grid */}
      <div className="p-5 sm:p-6 grid grid-cols-1 gap-2.5">
        {actions.map((act) => (
          <Link
            key={act.to}
            to={act.to}
            className="flex items-center justify-between gap-3 p-3 rounded-xl border border-slate-100 dark:border-slate-800/80 bg-slate-50/50 dark:bg-slate-800/30 hover:bg-slate-100/70 dark:hover:bg-slate-800/70 hover:border-slate-200 dark:hover:border-slate-700 transition-all group"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div
                className={`w-8 h-8 rounded-lg flex items-center justify-center border flex-shrink-0 ${act.bg}`}
              >
                {act.icon}
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 group-hover:text-[#ea580c] dark:group-hover:text-[#ff7a59] transition-colors truncate">
                  {act.label}
                </p>
                <p className="text-[11px] text-slate-500 truncate">
                  {act.description}
                </p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-slate-600 dark:group-hover:text-slate-300 transition-colors flex-shrink-0" />
          </Link>
        ))}
      </div>
    </div>
  );
};
