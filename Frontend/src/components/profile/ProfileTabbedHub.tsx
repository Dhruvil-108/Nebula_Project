import React, { useState } from 'react';
import {
  User,
  CalendarCheck,
  Shield,
  Building2,
  Mail,
  Clock,
  Globe,
  Calendar,
  LogIn,
  CheckCircle2,
  ExternalLink,
  ChevronRight,
  Boxes,
  Briefcase,
  Receipt,
  PhoneCall,
  BarChart3,
  Sliders,
  MinusCircle,
  Users,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ROLE_LABELS, type Role } from '../../types/user';
import { apiClient } from '../../lib/apiClient';

interface ProfileTabbedHubProps {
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
}

interface AttendanceDayEntry {
  date: string;
  dayOfMonth: number;
  status: string;
  workedMinutes: number;
  workedHours: number;
  isLate: boolean;
  holidayName: string | null;
}

interface AttendanceSummaryResponse {
  month: number;
  year: number;
  totalPresentDays: number;
  totalAbsentDays: number;
  totalLeaveDays: number;
  totalWorkedHours: number;
  dailyBreakdown: AttendanceDayEntry[];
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
  if (!iso) return 'Current session active';
  try {
    const d = new Date(iso);
    return `${d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })} at ${d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}`;
  } catch {
    return 'Current session active';
  }
};

const formatEntryDate = (dateStr: string): { formatted: string; isToday: boolean } => {
  try {
    const d = new Date(dateStr);
    const today = new Date();
    const isToday =
      d.getDate() === today.getDate() &&
      d.getMonth() === today.getMonth() &&
      d.getFullYear() === today.getFullYear();

    const formatted = d.toLocaleDateString('en-IN', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
    });

    return { formatted, isToday };
  } catch {
    return { formatted: dateStr, isToday: false };
  }
};

const formatMinutesToHours = (minutes: number): string => {
  if (!minutes || minutes <= 0) return '—';
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${h}h ${m}m`;
};

const getStatusBadge = (entry: AttendanceDayEntry) => {
  if (entry.isLate) {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">
        Late Arrival
      </span>
    );
  }

  switch (entry.status) {
    case 'present':
    case 'checked_in':
    case 'checked_out':
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
          Present
        </span>
      );
    case 'on_leave':
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
          On Leave
        </span>
      );
    case 'holiday':
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-sky-50 text-sky-700 border border-sky-200">
          {entry.holidayName || 'Holiday'}
        </span>
      );
    case 'weekend':
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium bg-slate-100 text-slate-600 border border-slate-200">
          Weekend
        </span>
      );
    case 'absent':
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-rose-50 text-rose-700 border border-rose-200">
          Absent
        </span>
      );
    case 'pending':
    default:
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium bg-slate-50 text-slate-500 border border-slate-200">
          Upcoming
        </span>
      );
  }
};

export const ProfileTabbedHub: React.FC<ProfileTabbedHubProps> = ({ user, organization }) => {
  const [activeTab, setActiveTab] = useState<'details' | 'attendance' | 'permissions'>('details');

  const { data: attendanceData, isLoading: attendanceLoading } = useQuery<AttendanceSummaryResponse>({
    queryKey: ['attendance', 'summary', 'recent-profile'],
    queryFn: async () => {
      const res = await apiClient.get<AttendanceSummaryResponse>('/attendance/summary');
      return res.data;
    },
    staleTime: 1000 * 60 * 2,
  });

  const pastAttendanceDays = (attendanceData?.dailyBreakdown || [])
    .filter((d) => d.status !== 'pending')
    .slice(-7)
    .reverse();

  const roleLabel = ROLE_LABELS[user.role] || user.role;
  const isSuper = user.role === 'super_admin';
  const isAdmin = user.role === 'admin';

  const modules = [
    {
      id: 'hrms',
      name: 'HRMS & Attendance',
      description: 'Employee records, shift planning, daily attendance & leave approvals',
      icon: <Users className="w-4 h-4 text-emerald-600" />,
      level: isSuper || isAdmin || user.role === 'hr' ? 'granted' : 'limited',
    },
    {
      id: 'recruitment',
      name: 'Recruitment',
      description: 'Job postings, applicant screening, interviews & pipelines',
      icon: <Briefcase className="w-4 h-4 text-indigo-600" />,
      level: isSuper || isAdmin || user.role === 'recruiter' || user.role === 'hr' ? 'granted' : 'none',
    },
    {
      id: 'expenses',
      name: 'Expenses',
      description: 'Reimbursement claims, corporate budgets & finance approvals',
      icon: <Receipt className="w-4 h-4 text-violet-600" />,
      level: isSuper || isAdmin || user.role === 'finance' ? 'granted' : 'limited',
    },
    {
      id: 'inventory',
      name: 'Inventory',
      description: 'Stock levels, warehouse products, suppliers & purchase orders',
      icon: <Boxes className="w-4 h-4 text-amber-600" />,
      level: isSuper || isAdmin || user.role === 'inventory_manager' ? 'granted' : 'none',
    },
    {
      id: 'crm',
      name: 'CRM',
      description: 'Customer accounts, leads, deals pipeline & revenue opportunities',
      icon: <PhoneCall className="w-4 h-4 text-sky-600" />,
      level: isSuper || isAdmin || user.role === 'sales' ? 'granted' : 'none',
    },
    {
      id: 'analytics',
      name: 'Analytics',
      description: 'Cross-module business intelligence, rollups & AI analytics',
      icon: <BarChart3 className="w-4 h-4 text-[#ea580c]" />,
      level: isSuper || isAdmin || user.role === 'finance' ? 'granted' : 'limited',
    },
    {
      id: 'admin',
      name: 'Admin Panel',
      description: 'Tenant organization settings, account provisioning & RBAC governance',
      icon: <Sliders className="w-4 h-4 text-rose-600" />,
      level: isSuper || isAdmin ? 'granted' : 'none',
    },
  ];

  return (
    <div className="rounded-2xl bg-white border border-slate-200/90 shadow-xs overflow-hidden">
      {/* Tab Navigation Header */}
      <div className="border-b border-slate-100 px-6 pt-4 flex flex-wrap items-center justify-between gap-4 bg-slate-50/50">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('details')}
            className={`inline-flex items-center gap-2 py-3 px-3.5 border-b-2 text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'details'
                ? 'border-[#f0512f] text-[#f0512f]'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <User className="w-4 h-4" />
            <span>Workspace Details</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('attendance')}
            className={`inline-flex items-center gap-2 py-3 px-3.5 border-b-2 text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'attendance'
                ? 'border-[#f0512f] text-[#f0512f]'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <CalendarCheck className="w-4 h-4" />
            <span>Recent Attendance</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('permissions')}
            className={`inline-flex items-center gap-2 py-3 px-3.5 border-b-2 text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'permissions'
                ? 'border-[#f0512f] text-[#f0512f]'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Shield className="w-4 h-4" />
            <span>Module Permissions</span>
          </button>
        </div>

        <span className="text-[11px] font-medium text-slate-400 hidden sm:block">
          Nebula HUB Workspace Hub
        </span>
      </div>

      {/* Tab 1: Details */}
      {activeTab === 'details' && (
        <div className="p-6">
          <div className="mb-4">
            <h3 className="text-sm font-bold text-slate-900">
              Personal & Organization Profile
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Verified account parameters and workspace environment variables
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between">
              <span className="text-xs text-slate-500 flex items-center gap-2">
                <User className="w-3.5 h-3.5 text-slate-400" /> Full Name
              </span>
              <span className="text-xs font-semibold text-slate-800">{user.fullName}</span>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between">
              <span className="text-xs text-slate-500 flex items-center gap-2">
                <Mail className="w-3.5 h-3.5 text-slate-400" /> Email Address
              </span>
              <span className="text-xs font-semibold text-slate-800">{user.email}</span>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between">
              <span className="text-xs text-slate-500 flex items-center gap-2">
                <Shield className="w-3.5 h-3.5 text-slate-400" /> Assigned Role
              </span>
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold bg-orange-50 text-[#ea580c] border border-orange-200">
                {roleLabel}
              </span>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between">
              <span className="text-xs text-slate-500 flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-slate-400" /> Account Status
              </span>
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Active
              </span>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between">
              <span className="text-xs text-slate-500 flex items-center gap-2">
                <Building2 className="w-3.5 h-3.5 text-slate-400" /> Organization
              </span>
              <span className="text-xs font-semibold text-slate-800">{organization.name}</span>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between">
              <span className="text-xs text-slate-500 flex items-center gap-2">
                <Clock className="w-3.5 h-3.5 text-slate-400" /> Shift Schedule
              </span>
              <span className="text-xs font-semibold text-slate-800">
                {organization.shiftStartTime || '09:00 AM'}
              </span>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between">
              <span className="text-xs text-slate-500 flex items-center gap-2">
                <Globe className="w-3.5 h-3.5 text-slate-400" /> Workplace Timezone
              </span>
              <span className="text-xs font-semibold text-slate-800">
                {organization.timezone || 'Asia/Kolkata'}
              </span>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between">
              <span className="text-xs text-slate-500 flex items-center gap-2">
                <Calendar className="w-3.5 h-3.5 text-slate-400" /> Member Since
              </span>
              <span className="text-xs font-semibold text-slate-800">
                {formatDate(user.joinedAt)}
              </span>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between md:col-span-2">
              <span className="text-xs text-slate-500 flex items-center gap-2">
                <LogIn className="w-3.5 h-3.5 text-slate-400" /> Last Active Sign-In
              </span>
              <span className="text-xs font-semibold text-slate-800">
                {formatDateTime(user.lastLoginAt)}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Recent Attendance */}
      {activeTab === 'attendance' && (
        <div className="p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                7-Day Attendance Activity
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Past recorded working days, punctuality tags, and hours logged
              </p>
            </div>
            <Link
              to="/dashboard/hrms"
              className="inline-flex items-center gap-1 text-xs font-bold text-[#ea580c] hover:underline"
            >
              <span>Full Timesheet</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {attendanceLoading ? (
            <div className="space-y-2 py-4">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="h-10 rounded-xl bg-slate-100 animate-pulse" />
              ))}
            </div>
          ) : pastAttendanceDays.length === 0 ? (
            <div className="py-10 text-center flex flex-col items-center justify-center gap-2 text-slate-500">
              <CalendarCheck className="w-8 h-8 text-slate-300 mb-1" />
              <p className="text-xs font-semibold text-slate-700">
                No recent attendance logs recorded yet
              </p>
              <p className="text-[11px] text-slate-400">
                Clock in using the Today's Attendance widget to start tracking your time.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-slate-100">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-100 text-slate-600 font-semibold">
                    <th className="py-2.5 px-4">Date</th>
                    <th className="py-2.5 px-4">Status</th>
                    <th className="py-2.5 px-4 text-right">Worked Hours</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {pastAttendanceDays.map((entry) => {
                    const { formatted, isToday } = formatEntryDate(entry.date);
                    return (
                      <tr key={entry.date} className="hover:bg-slate-50/60 transition-colors">
                        <td className="py-3 px-4 font-semibold text-slate-800 flex items-center gap-2">
                          <span>{formatted}</span>
                          {isToday && (
                            <span className="px-1.5 py-0.2 rounded text-[10px] font-bold bg-orange-100 text-[#ea580c]">
                              Today
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4">{getStatusBadge(entry)}</td>
                        <td className="py-3 px-4 text-right font-mono font-semibold text-slate-700">
                          {formatMinutesToHours(entry.workedMinutes)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Tab 3: Module Permissions */}
      {activeTab === 'permissions' && (
        <div className="p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Module Privileges & RBAC Matrix
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Effective access permissions granted to your role across the tenant
              </p>
            </div>
            <Link
              to="/dashboard/permissions"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#ea580c] hover:underline"
            >
              <span>Permissions Matrix</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="space-y-2.5">
            {modules.map((m) => (
              <div
                key={m.id}
                className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-50 border border-slate-100"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="p-2 rounded-lg bg-white border border-slate-200/60 flex-shrink-0">
                    {m.icon}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-800 truncate">{m.name}</p>
                    <p className="text-[11px] text-slate-500 truncate hidden sm:block">
                      {m.description}
                    </p>
                  </div>
                </div>

                <div className="flex-shrink-0">
                  {m.level === 'granted' && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                      <CheckCircle2 className="w-3 h-3" />
                      Full Access
                    </span>
                  )}
                  {m.level === 'limited' && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-sky-50 text-sky-700 border border-sky-200">
                      <span className="w-1.5 h-1.5 rounded-full bg-sky-500" />
                      Limited Scope
                    </span>
                  )}
                  {m.level === 'none' && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-slate-100 text-slate-500 border border-slate-200">
                      <MinusCircle className="w-3 h-3" />
                      No Access
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
