import React from 'react';
import {
  Mail,
  Building2,
  Globe,
  Calendar,
  Clock,
  Sparkles,
  Pencil,
  Shield,
  CheckCircle2,
} from 'lucide-react';
import { ProfileAvatar } from './ProfileAvatar';
import { ROLE_LABELS, type Role } from '../../types/user';

interface ProfileIdentityCardProps {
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
  };
  onEdit: () => void;
}

const ROLE_DESCRIPTIONS: Record<Role, string> = {
  super_admin: 'Full system ownership across all tenants, workspaces, and governance policies.',
  admin: 'Oversees daily operations, account provisioning, organizational settings, and approvals.',
  manager: 'Leads the team, tracks performance, and coordinates daily workflow execution.',
  hr: 'Manages employee lifecycles, attendance, leaves, and talent recruitment.',
  recruiter: 'Sources, screens, coordinates interviews, and manages candidate pipelines.',
  sales: 'Drives revenue growth by managing customer accounts, leads, and sales deals.',
  finance: 'Manages budgets, expense approvals, payment reconciliations, and reporting.',
  inventory_manager: 'Tracks stock levels, manages purchase orders, suppliers, and warehouse assets.',
  employee: 'Contributing to the organization’s success through skilled daily work.',
  intern: 'Gaining real-world experience and growing within the organization.',
};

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

export const ProfileIdentityCard: React.FC<ProfileIdentityCardProps> = ({
  user,
  organization,
  onEdit,
}) => {
  const roleLabel = ROLE_LABELS[user.role] || user.role;
  const description = ROLE_DESCRIPTIONS[user.role] || ROLE_DESCRIPTIONS.employee;
  const isStatusActive = (user.status || '').toLowerCase() === 'active';

  return (
    <div className="rounded-2xl bg-white border border-slate-200/90 shadow-xs overflow-hidden">
      {/* Top Brand Accent Hairline */}
      <div className="h-1.5 w-full bg-[#f0512f]" />

      <div className="p-6 text-center">
        {/* Avatar */}
        <div className="flex justify-center mb-4">
          <ProfileAvatar
            fullName={user.fullName}
            sizeClass="w-24 h-24"
            textClass="text-3xl font-black"
            accentColor="#f0512f"
            editable
          />
        </div>

        {/* Name and Badges */}
        <h2 className="text-xl font-black text-slate-900 tracking-tight">
          {user.fullName}
        </h2>

        <div className="flex flex-wrap items-center justify-center gap-2 mt-2 mb-3">
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-orange-50 text-[#ea580c] border border-orange-200/80">
            <Sparkles className="w-3 h-3" />
            {roleLabel}
          </span>
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
              isStatusActive
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                : 'bg-slate-100 text-slate-700 border-slate-200'
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                isStatusActive ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'
              }`}
            />
            {user.status ? user.status.charAt(0).toUpperCase() + user.status.slice(1) : 'Active'}
          </span>
        </div>

        {/* Bio / Description */}
        <p className="text-xs text-slate-500 leading-relaxed max-w-xs mx-auto mb-5">
          {description}
        </p>

        {/* Edit Button */}
        <button
          type="button"
          onClick={onEdit}
          className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-200/80 transition-colors focus:outline-hidden focus:ring-2 focus:ring-[#f0512f]/40 mb-5"
        >
          <Pencil className="w-3.5 h-3.5 text-slate-500" />
          <span>Edit Profile Details</span>
        </button>

        {/* Quick Meta List */}
        <div className="pt-4 border-t border-slate-100 text-left space-y-2.5 text-xs">
          <div className="flex items-center gap-2.5 text-slate-600">
            <div className="w-7 h-7 rounded-lg bg-slate-50 flex items-center justify-center text-slate-400 flex-shrink-0">
              <Mail className="w-3.5 h-3.5" />
            </div>
            <span className="truncate">{user.email}</span>
          </div>

          <div className="flex items-center gap-2.5 text-slate-600">
            <div className="w-7 h-7 rounded-lg bg-slate-50 flex items-center justify-center text-slate-400 flex-shrink-0">
              <Building2 className="w-3.5 h-3.5" />
            </div>
            <span className="truncate">{organization.name}</span>
          </div>

          <div className="flex items-center gap-2.5 text-slate-600">
            <div className="w-7 h-7 rounded-lg bg-slate-50 flex items-center justify-center text-slate-400 flex-shrink-0">
              <Clock className="w-3.5 h-3.5" />
            </div>
            <span className="truncate">Shift: {organization.shiftStartTime || '09:00 AM'}</span>
          </div>

          <div className="flex items-center gap-2.5 text-slate-600">
            <div className="w-7 h-7 rounded-lg bg-slate-50 flex items-center justify-center text-slate-400 flex-shrink-0">
              <Globe className="w-3.5 h-3.5" />
            </div>
            <span className="truncate">{organization.timezone || 'Asia/Kolkata'}</span>
          </div>

          <div className="flex items-center gap-2.5 text-slate-600">
            <div className="w-7 h-7 rounded-lg bg-slate-50 flex items-center justify-center text-slate-400 flex-shrink-0">
              <Calendar className="w-3.5 h-3.5" />
            </div>
            <span className="truncate">Joined {formatDate(user.joinedAt)}</span>
          </div>
        </div>
      </div>
    </div>
  );
};
