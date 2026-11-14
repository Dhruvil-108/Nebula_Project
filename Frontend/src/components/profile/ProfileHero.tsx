import React from 'react';
import { motion } from 'framer-motion';
import {
  Mail,
  Building2,
  Globe,
  Calendar,
  Sparkles,
  Shield,
  Timer,
} from 'lucide-react';
import { ProfileAvatar } from './ProfileAvatar';
import { AttendanceWidget } from './AttendanceWidget';
import { ROLE_LABELS, type Role } from '../../types/user';

interface ProfileHeroProps {
  user: {
    fullName: string;
    email: string;
    role: Role;
    joinedAt: string;
  };
  organization: {
    name: string;
    timezone: string;
  };
  attendance: {
    todayStatus: 'checked_in' | 'checked_out' | 'on_break' | 'not_checked_in';
    todayCheckIn: string | null;
    todayCheckOut: string | null;
    todayWorkedMinutes: number;
    todayIsLate: boolean;
  };
}

const ROLE_DESCRIPTIONS: Record<Role, { headline: string; sub: string; accentColor: string }> = {
  super_admin: {
    headline: 'Super Administrator',
    sub: 'Full system ownership across all tenants, workspaces, and governance policies.',
    accentColor: '#f97316',
  },
  admin: {
    headline: 'Workspace Administrator',
    sub: 'Oversees daily operations, account provisioning, and organizational settings.',
    accentColor: '#f97316',
  },
  manager: {
    headline: 'Operations Manager',
    sub: 'Leads team performance, reviews approvals, and coordinates workflow execution.',
    accentColor: '#f97316',
  },
  hr: {
    headline: 'Human Resources Lead',
    sub: 'Manages workforce lifecycle, leave allocations, and organizational welfare.',
    accentColor: '#f97316',
  },
  recruiter: {
    headline: 'Talent Acquisition Partner',
    sub: 'Sources, interviews, and hires prospective talent for active openings.',
    accentColor: '#f97316',
  },
  sales: {
    headline: 'Account Executive',
    sub: 'Drives revenue acquisition, manages deal pipelines, and closes opportunities.',
    accentColor: '#f97316',
  },
  finance: {
    headline: 'Financial Controller',
    sub: 'Governs departmental budgets, expense reimbursements, and payroll runs.',
    accentColor: '#f97316',
  },
  inventory_manager: {
    headline: 'Supply Chain Manager',
    sub: 'Supervises warehouse inventory, item valuation, and supplier compliance.',
    accentColor: '#f97316',
  },
  employee: {
    headline: 'Team Specialist',
    sub: 'Contributing skilled daily execution toward organizational goals.',
    accentColor: '#f97316',
  },
  intern: {
    headline: 'Emerging Professional',
    sub: 'Gaining hands-on business operations experience and technical growth.',
    accentColor: '#f97316',
  },
};

const HIGH_CONTRAST_ROLE_BADGES: Record<Role, string> = {
  super_admin: 'bg-orange-500/20 text-orange-200 border-orange-400/40',
  admin: 'bg-blue-500/20 text-blue-200 border-blue-400/40',
  manager: 'bg-sky-500/20 text-sky-200 border-sky-400/40',
  hr: 'bg-purple-500/20 text-purple-200 border-purple-400/40',
  recruiter: 'bg-pink-500/20 text-pink-200 border-pink-400/40',
  sales: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/40',
  finance: 'bg-amber-500/20 text-amber-200 border-amber-400/40',
  inventory_manager: 'bg-teal-500/20 text-teal-200 border-teal-400/40',
  employee: 'bg-slate-700/60 text-slate-100 border-slate-600',
  intern: 'bg-slate-700/60 text-slate-100 border-slate-600',
};

export const ProfileHero: React.FC<ProfileHeroProps> = ({
  user,
  organization,
  attendance,
}) => {
  const roleConfig = ROLE_DESCRIPTIONS[user.role] || ROLE_DESCRIPTIONS.employee;
  const roleBadgeStyle = HIGH_CONTRAST_ROLE_BADGES[user.role] || HIGH_CONTRAST_ROLE_BADGES.employee;

  const formatDate = (iso: string): string => {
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

  const isCheckedIn = attendance.todayStatus === 'checked_in';
  const isOnBreak = attendance.todayStatus === 'on_break';

  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="relative overflow-hidden rounded-3xl border border-slate-800 bg-[#0b0f17] shadow-2xl shadow-black/50"
      style={{
        background: `radial-gradient(ellipse at top left, ${roleConfig.accentColor}25 0%, #0b0f17 70%)`,
      }}
    >
      {/* Subtle ambient blur */}
      <div
        className="absolute -top-24 -left-24 w-80 h-80 rounded-full blur-3xl opacity-20 pointer-events-none"
        style={{ background: roleConfig.accentColor }}
      />

      <div className="relative z-10 p-6 md:p-8 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
        {/* Left: Identity & Meta */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5 sm:gap-6 flex-1 min-w-0">
          <ProfileAvatar
            fullName={user.fullName}
            sizeClass="w-20 h-20 md:w-24 md:h-24"
            textClass="text-2xl md:text-3xl"
            accentColor={roleConfig.accentColor}
            editable
          />

          <div className="flex-1 min-w-0">
            {/* Badges row */}
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border shadow-xs ${roleBadgeStyle}`}
              >
                <Shield className="w-3.5 h-3.5" />
                <span>{ROLE_LABELS[user.role] || user.role}</span>
              </span>

              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                  isCheckedIn
                    ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                    : isOnBreak
                    ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                    : 'bg-slate-800/80 text-slate-300 border-slate-700'
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    isCheckedIn
                      ? 'bg-emerald-400 animate-pulse'
                      : isOnBreak
                      ? 'bg-amber-400 animate-pulse'
                      : 'bg-slate-500'
                  }`}
                />
                <span>
                  {isCheckedIn
                    ? 'Checked In'
                    : isOnBreak
                    ? 'On Break'
                    : attendance.todayStatus === 'checked_out'
                    ? 'Checked Out'
                    : 'Not Checked In'}
                </span>
              </span>

              {attendance.todayIsLate && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium border text-amber-300 bg-amber-500/15 border-amber-500/30">
                  <Timer className="w-3 h-3 text-amber-400" />
                  <span>Late Arrival</span>
                </span>
              )}
            </div>

            {/* User Full Name (H1) */}
            <h1 className="text-2xl md:text-3xl font-black text-white tracking-tight truncate">
              {user.fullName}
            </h1>

            {/* Role one-liner description */}
            <p className="text-xs md:text-sm text-slate-300 mt-0.5 mb-3 leading-relaxed max-w-xl">
              {roleConfig.sub}
            </p>

            {/* Meta row with clean readable contrast */}
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-300">
              <span className="flex items-center gap-1.5 text-slate-300">
                <Mail className="w-3.5 h-3.5 text-slate-400" />
                <span className="truncate">{user.email}</span>
              </span>

              <span className="flex items-center gap-1.5 text-slate-300">
                <Building2 className="w-3.5 h-3.5 text-slate-400" />
                <span className="truncate">{organization.name}</span>
              </span>

              <span className="flex items-center gap-1.5 text-slate-300">
                <Globe className="w-3.5 h-3.5 text-slate-400" />
                <span>{organization.timezone}</span>
              </span>

              <span className="flex items-center gap-1.5 text-slate-300">
                <Calendar className="w-3.5 h-3.5 text-slate-400" />
                <span>Joined {formatDate(user.joinedAt)}</span>
              </span>
            </div>
          </div>
        </div>

        {/* Right: Attendance Widget */}
        <AttendanceWidget
          todayStatus={attendance.todayStatus}
          todayCheckIn={attendance.todayCheckIn}
          todayCheckOut={attendance.todayCheckOut}
          todayWorkedMinutes={attendance.todayWorkedMinutes}
          todayIsLate={attendance.todayIsLate}
        />
      </div>
    </motion.div>
  );
};
