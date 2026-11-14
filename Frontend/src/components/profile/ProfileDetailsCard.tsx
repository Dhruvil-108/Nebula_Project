import React from 'react';
import {
  User,
  Mail,
  Shield,
  CheckCircle2,
  Building2,
  Clock,
  Globe,
  Calendar,
  LogIn,
  Pencil,
} from 'lucide-react';
import { ROLE_LABELS, type Role } from '../../types/user';

interface ProfileDetailsCardProps {
  user: {
    fullName: string;
    email: string;
    role: Role;
    status: string;
    joinedAt: string;
    lastLoginAt?: string | null;
  };
  organization: {
    name: string;
    timezone: string;
    shiftStartTime: string;
    industry?: string | null;
    companySize?: string | null;
  };
  onEdit: () => void;
}

const formatDate = (iso?: string | null): string => {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return '—';
  }
};

const formatDateTime = (iso?: string | null): string => {
  if (!iso) return 'Active session';
  try {
    const d = new Date(iso);
    return `${d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })} at ${d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}`;
  } catch {
    return 'Active session';
  }
};

export const ProfileDetailsCard: React.FC<ProfileDetailsCardProps> = ({
  user,
  organization,
  onEdit,
}) => {
  const roleLabel = ROLE_LABELS[user.role] || user.role;
  const isStatusActive = (user.status || '').toLowerCase() === 'active';

  const rows = [
    {
      label: 'Full Name',
      value: user.fullName || '—',
      icon: <User className="w-4 h-4 text-slate-500 dark:text-slate-400" />,
    },
    {
      label: 'Email Address',
      value: user.email || '—',
      icon: <Mail className="w-4 h-4 text-slate-500 dark:text-slate-400" />,
    },
    {
      label: 'Assigned Role',
      customValue: (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-orange-50 dark:bg-orange-950/40 text-[#ea580c] dark:text-[#ff7a59] border border-orange-200 dark:border-orange-800/60">
          {roleLabel}
        </span>
      ),
      icon: <Shield className="w-4 h-4 text-slate-500 dark:text-slate-400" />,
    },
    {
      label: 'Account Status',
      customValue: (
        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border ${
            isStatusActive
              ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-300 dark:border-emerald-500/20'
              : 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700'
          }`}
        >
          <span
            className={`w-1.5 h-1.5 rounded-full ${
              isStatusActive ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'
            }`}
          />
          {user.status ? user.status.charAt(0).toUpperCase() + user.status.slice(1) : 'Active'}
        </span>
      ),
      icon: <CheckCircle2 className="w-4 h-4 text-slate-500 dark:text-slate-400" />,
    },
    {
      label: 'Organization',
      value: organization.name || '—',
      icon: <Building2 className="w-4 h-4 text-slate-500 dark:text-slate-400" />,
    },
    {
      label: 'Shift Start Time',
      value: organization.shiftStartTime || '09:00 AM',
      icon: <Clock className="w-4 h-4 text-slate-500 dark:text-slate-400" />,
    },
    {
      label: 'Workplace Timezone',
      value: organization.timezone || 'Asia/Kolkata',
      icon: <Globe className="w-4 h-4 text-slate-500 dark:text-slate-400" />,
    },
    {
      label: 'Member Since',
      value: formatDate(user.joinedAt),
      icon: <Calendar className="w-4 h-4 text-slate-500 dark:text-slate-400" />,
    },
    {
      label: 'Last Login',
      value: formatDateTime(user.lastLoginAt),
      icon: <LogIn className="w-4 h-4 text-slate-500 dark:text-slate-400" />,
    },
  ];

  return (
    <div className="rounded-2xl bg-white dark:bg-slate-900/90 border border-slate-200/90 dark:border-slate-800 shadow-xs overflow-hidden">
      {/* Header */}
      <div className="p-5 sm:p-6 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-slate-900 dark:text-white tracking-tight">
            Profile Details
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Your personal information & workspace identity
          </p>
        </div>
        <button
          type="button"
          onClick={onEdit}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors focus:outline-hidden focus:ring-2 focus:ring-[#f0512f]/40"
        >
          <Pencil className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
          <span>Edit Profile</span>
        </button>
      </div>

      {/* Rows */}
      <div className="p-5 sm:p-6 divide-y divide-slate-100 dark:divide-slate-800/80">
        {rows.map((row) => (
          <div
            key={row.label}
            className="py-3 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
          >
            <div className="flex items-center gap-2.5 text-slate-500 dark:text-slate-400 min-w-[140px]">
              <span className="p-1 rounded-md bg-slate-50 dark:bg-slate-800/80">
                {row.icon}
              </span>
              <span className="font-medium text-slate-600 dark:text-slate-400">
                {row.label}
              </span>
            </div>
            <div className="sm:text-right pl-6 sm:pl-0 truncate max-w-full">
              {row.customValue ? (
                row.customValue
              ) : (
                <span className="font-semibold text-slate-800 dark:text-slate-200">
                  {row.value}
                </span>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
