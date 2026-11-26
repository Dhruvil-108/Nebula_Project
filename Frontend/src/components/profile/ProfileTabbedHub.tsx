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
  ShieldCheck,
  Landmark,
  GraduationCap,
  History,
  Pencil,
  AlertCircle,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ROLE_LABELS, type Role } from '../../types/user';
import { apiClient } from '../../lib/apiClient';
import type { EmployeeDossier } from '../../lib/profileApi';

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
  employee?: EmployeeDossier | null;
  onEdit?: () => void;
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

// Mini tile matching the exact HRMS employee dossier specification
const InfoTile: React.FC<{ label: string; value: string; icon?: React.ReactNode }> = ({
  label,
  value,
  icon,
}) => (
  <div className="rounded-xl border border-[#ECE0D6] p-3 bg-white">
    <p className="flex items-center gap-1.5 text-[10px] font-semibold text-[#6B6B6B] uppercase tracking-wider mb-1">
      {icon}
      {label}
    </p>
    <p className="text-xs font-semibold text-[#1A1A1A] break-words">{value}</p>
  </div>
);

type TabKey =
  | 'personal_statutory'
  | 'bank'
  | 'timeline'
  | 'education_work'
  | 'details'
  | 'attendance'
  | 'permissions';

export const ProfileTabbedHub: React.FC<ProfileTabbedHubProps> = ({
  user,
  organization,
  employee,
  onEdit,
}) => {
  const [activeTab, setActiveTab] = useState<TabKey>('personal_statutory');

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

  const hasPersonalInfo = Boolean(
    employee?.personalInfo?.dob ||
      employee?.personalInfo?.dateOfBirth ||
      employee?.personalInfo?.gender ||
      employee?.personalInfo?.bloodGroup ||
      employee?.personalInfo?.currentAddress ||
      employee?.statutoryIds?.pan ||
      employee?.statutoryIds?.aadhaar
  );

  return (
    <div className="rounded-2xl bg-white border border-slate-200/90 shadow-xs overflow-hidden">
      {/* Top Pill Tab Navigation Header Matching HRMS Dossier Spec */}
      <div className="border-b border-[#ECE0D6] p-4 bg-[#FBF8F4]/80">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
          <button
            type="button"
            onClick={() => setActiveTab('personal_statutory')}
            className={`py-1.5 px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'personal_statutory'
                ? 'bg-[#f97316] text-white shadow-xs'
                : 'text-[#6B6B6B] hover:text-[#1A1A1A]'
            }`}
          >
            Personal & Statutory
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('bank')}
            className={`py-1.5 px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'bank'
                ? 'bg-[#f97316] text-white shadow-xs'
                : 'text-[#6B6B6B] hover:text-[#1A1A1A]'
            }`}
          >
            Bank & Payroll
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('timeline')}
            className={`py-1.5 px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'timeline'
                ? 'bg-[#f97316] text-white shadow-xs'
                : 'text-[#6B6B6B] hover:text-[#1A1A1A]'
            }`}
          >
            Career Timeline ({employee?.workHistory?.length || 0})
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('education_work')}
            className={`py-1.5 px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'education_work'
                ? 'bg-[#f97316] text-white shadow-xs'
                : 'text-[#6B6B6B] hover:text-[#1A1A1A]'
            }`}
          >
            Education & Work
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('attendance')}
            className={`py-1.5 px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'attendance'
                ? 'bg-[#f97316] text-white shadow-xs'
                : 'text-[#6B6B6B] hover:text-[#1A1A1A]'
            }`}
          >
            Attendance & Clock
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('permissions')}
            className={`py-1.5 px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'permissions'
                ? 'bg-[#f97316] text-white shadow-xs'
                : 'text-[#6B6B6B] hover:text-[#1A1A1A]'
            }`}
          >
            Permissions
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('details')}
            className={`py-1.5 px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'details'
                ? 'bg-[#f97316] text-white shadow-xs'
                : 'text-[#6B6B6B] hover:text-[#1A1A1A]'
            }`}
          >
            Workspace
          </button>
        </div>
      </div>

      {/* ── TAB 1: PERSONAL & STATUTORY (Exact Mirror of User Image) ── */}
      {activeTab === 'personal_statutory' && (
        <div className="p-6 space-y-6">
          {/* Synchronized HRMS Status Banner */}
          <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-[#FFF8F2] border border-[#FED7AA]">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#EA580C]" />
              <div>
                <p className="text-xs font-bold text-[#9A3412]">
                  HRMS Employee Link Active
                  {employee?.employeeCode && (
                    <span className="ml-2 font-mono px-2 py-0.5 rounded bg-white border border-[#FDBA74] text-[#C2410C]">
                      {employee.employeeCode}
                    </span>
                  )}
                </p>
                <p className="text-[11px] text-[#C2410C]">
                  {hasPersonalInfo
                    ? 'Your Personal & Statutory profile is synced with the HRMS Employees registry.'
                    : 'Your details are currently unpopulated. Click "Fill Up / Edit Details" below to submit your details.'}
                </p>
              </div>
            </div>
            {onEdit && (
              <button
                type="button"
                onClick={onEdit}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-[#f97316] hover:bg-[#ea580c] text-white transition-all shadow-xs cursor-pointer"
              >
                <Pencil className="w-3.5 h-3.5" />
                <span>Fill Up / Edit Details</span>
              </button>
            )}
          </div>

          {/* CARD 1: PERSONAL INFORMATION */}
          <div className="p-4 rounded-xl border border-[#ECE0D6] bg-white space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold text-[#1A1A1A] uppercase tracking-wider flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-[#f97316]" /> Personal Information
              </h4>
              {onEdit && (
                <button
                  type="button"
                  onClick={onEdit}
                  className="text-xs font-semibold text-[#f97316] hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <Pencil className="w-3 h-3" /> Edit
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <InfoTile
                label="Date of Birth"
                value={formatDate(employee?.personalInfo?.dob || employee?.personalInfo?.dateOfBirth)}
              />
              <InfoTile
                label="Gender"
                value={employee?.personalInfo?.gender ? employee.personalInfo.gender.toUpperCase() : '—'}
              />
              <InfoTile
                label="Marital Status"
                value={
                  employee?.personalInfo?.maritalStatus
                    ? employee.personalInfo.maritalStatus.toUpperCase()
                    : '—'
                }
              />
              <InfoTile
                label="Blood Group"
                value={employee?.personalInfo?.bloodGroup || '—'}
              />
            </div>

            <div className="pt-2 border-t border-[#F3EDE4] space-y-2">
              <div>
                <span className="text-[11px] text-[#6B6B6B] font-medium block">Current Address:</span>
                <p className="text-xs text-[#1A1A1A] mt-0.5">
                  {employee?.personalInfo?.currentAddress || employee?.personalInfo?.address || '—'}
                </p>
              </div>
              <div>
                <span className="text-[11px] text-[#6B6B6B] font-medium block">Permanent Address:</span>
                <p className="text-xs text-[#1A1A1A] mt-0.5">
                  {employee?.personalInfo?.permanentAddress || '—'}
                </p>
              </div>
            </div>
          </div>

          {/* CARD 2: STATUTORY IDENTIFICATION */}
          <div className="p-4 rounded-xl border border-[#ECE0D6] bg-white space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold text-[#1A1A1A] uppercase tracking-wider flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-[#f97316]" /> Statutory Identification
              </h4>
              {onEdit && (
                <button
                  type="button"
                  onClick={onEdit}
                  className="text-xs font-semibold text-[#f97316] hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <Pencil className="w-3 h-3" /> Edit
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <InfoTile
                label="PAN / Tax ID"
                value={employee?.statutoryIds?.pan || employee?.statutoryIds?.taxId || '—'}
              />
              <InfoTile
                label="Aadhaar / National ID"
                value={employee?.statutoryIds?.aadhaar || employee?.statutoryIds?.nationalId || '—'}
              />
              <InfoTile
                label="Universal Account No (UAN)"
                value={employee?.statutoryIds?.uan || '—'}
              />
              <InfoTile
                label="Passport Number"
                value={employee?.statutoryIds?.passportNumber || '—'}
              />
              <InfoTile
                label="Passport Expiry"
                value={formatDate(employee?.statutoryIds?.passportExpiry)}
              />
              <InfoTile
                label="Driving License"
                value={employee?.statutoryIds?.drivingLicense || '—'}
              />
            </div>
          </div>
        </div>
      )}

      {/* ── TAB 2: BANK & PAYROLL ── */}
      {activeTab === 'bank' && (
        <div className="p-6 space-y-4">
          <div className="p-4 rounded-xl border border-[#ECE0D6] bg-white space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#F3EDE4]">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-lg bg-[#fff7ed] text-[#ea580c] border border-[#fed7aa]">
                  <Landmark className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-[#1A1A1A] uppercase tracking-wider">
                    Disbursement Bank Account
                  </h4>
                  <p className="text-[11px] text-[#6B6B6B]">
                    Primary bank account verified for direct payroll disbursement
                  </p>
                </div>
              </div>
              {onEdit && (
                <button
                  type="button"
                  onClick={onEdit}
                  className="text-xs font-semibold text-[#f97316] hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <Pencil className="w-3 h-3" /> Edit
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <InfoTile
                label="Account Holder Name"
                value={employee?.bankDetails?.accountName || employee?.fullName || user.fullName || '—'}
              />
              <InfoTile
                label="Bank Name"
                value={employee?.bankDetails?.bankName || '—'}
              />
              <InfoTile
                label="Account Number"
                value={employee?.bankDetails?.accountNumber ? `•••• ${employee.bankDetails.accountNumber.slice(-4)}` : '—'}
              />
              <InfoTile
                label="IFSC / Routing Code"
                value={employee?.bankDetails?.ifscOrRouting || '—'}
              />
              <InfoTile
                label="Branch Name"
                value={employee?.bankDetails?.branchName || '—'}
              />
            </div>
          </div>
        </div>
      )}

      {/* ── TAB 3: CAREER TIMELINE ── */}
      {activeTab === 'timeline' && (
        <div className="p-6 space-y-4">
          <div className="p-4 rounded-xl border border-[#ECE0D6] bg-white space-y-4">
            <h4 className="text-xs font-bold text-[#1A1A1A] uppercase tracking-wider flex items-center gap-1.5">
              <History className="w-3.5 h-3.5 text-[#f97316]" /> Organizational Career Progression
            </h4>
            <div className="space-y-3">
              <div className="flex items-start gap-3 p-3 rounded-xl bg-[#FBF8F4] border border-[#ECE0D6]">
                <div className="w-2.5 h-2.5 rounded-full bg-[#f97316] mt-1" />
                <div>
                  <p className="text-xs font-bold text-[#1A1A1A]">
                    Current Designation: {employee?.designation || roleLabel}
                  </p>
                  <p className="text-[11px] text-[#6B6B6B] mt-0.5">
                    Joined Organization: {formatDate(user.joinedAt)}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── TAB 4: EDUCATION & WORK ── */}
      {activeTab === 'education_work' && (
        <div className="p-6 space-y-4">
          <div className="p-4 rounded-xl border border-[#ECE0D6] bg-white space-y-4">
            <h4 className="text-xs font-bold text-[#1A1A1A] uppercase tracking-wider flex items-center gap-1.5">
              <GraduationCap className="w-3.5 h-3.5 text-[#f97316]" /> Education & Work Credentials
            </h4>
            <p className="text-xs text-[#6B6B6B]">
              Verified degrees and prior corporate work history mapped to this employee dossier.
            </p>
            {employee?.education && employee.education.length > 0 ? (
              <div className="space-y-2">
                {employee.education.map((edu: any, i: number) => (
                  <div key={i} className="p-3 rounded-lg bg-[#FBF8F4] border border-[#ECE0D6]">
                    <p className="text-xs font-bold text-[#1A1A1A]">{edu.degree} - {edu.fieldOfStudy}</p>
                    <p className="text-[11px] text-[#6B6B6B]">{edu.institution} ({edu.graduationYear || '—'})</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-400 italic">No external academic credentials submitted.</p>
            )}
          </div>
        </div>
      )}

      {/* ── TAB 5: ATTENDANCE ── */}
      {activeTab === 'attendance' && (
        <div className="p-6">
          <div className="mb-4">
            <h3 className="text-sm font-bold text-slate-900">Recent Attendance Logs</h3>
            <p className="text-xs text-slate-500 mt-0.5">Past 7 days shift attendance records</p>
          </div>
          {pastAttendanceDays.length === 0 ? (
            <div className="text-center py-8 text-xs text-slate-400">No recent attendance records.</div>
          ) : (
            <div className="space-y-2">
              {pastAttendanceDays.map((entry, idx) => {
                const { formatted, isToday } = formatEntryDate(entry.date);
                return (
                  <div
                    key={idx}
                    className={`p-3 rounded-xl border flex items-center justify-between text-xs ${
                      isToday ? 'bg-orange-50/50 border-orange-200' : 'bg-white border-slate-100'
                    }`}
                  >
                    <div>
                      <p className="font-semibold text-slate-800">{formatted}</p>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        Duration: {formatMinutesToHours(entry.workedMinutes)}
                      </p>
                    </div>
                    <span className="capitalize px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                      {entry.status}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ── TAB 6: PERMISSIONS ── */}
      {activeTab === 'permissions' && (
        <div className="p-6">
          <div className="mb-4">
            <h3 className="text-sm font-bold text-slate-900">Module Access & RBAC Matrix</h3>
            <p className="text-xs text-slate-500 mt-0.5">Your authorized capabilities based on assigned role</p>
          </div>
          <div className="space-y-2">
            {modules.map((m) => (
              <div
                key={m.id}
                className="p-3 rounded-xl border border-slate-100 bg-white flex items-center justify-between"
              >
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-slate-50 border border-slate-100">{m.icon}</div>
                  <div>
                    <p className="text-xs font-bold text-slate-900">{m.name}</p>
                    <p className="text-[11px] text-slate-400">{m.description}</p>
                  </div>
                </div>
                <span
                  className={`text-[11px] font-bold px-2 py-0.5 rounded-full uppercase ${
                    m.level === 'granted'
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : m.level === 'limited'
                      ? 'bg-amber-50 text-amber-700 border border-amber-200'
                      : 'bg-slate-100 text-slate-400 border border-slate-200'
                  }`}
                >
                  {m.level}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── TAB 7: WORKSPACE DETAILS ── */}
      {activeTab === 'details' && (
        <div className="p-6">
          <div className="mb-4">
            <h3 className="text-sm font-bold text-slate-900">Workspace Environment</h3>
            <p className="text-xs text-slate-500 mt-0.5">Organization parameters and configuration</p>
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
                <Building2 className="w-3.5 h-3.5 text-slate-400" /> Organization
              </span>
              <span className="text-xs font-semibold text-slate-800">{organization.name}</span>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between">
              <span className="text-xs text-slate-500 flex items-center gap-2">
                <Globe className="w-3.5 h-3.5 text-slate-400" /> Timezone
              </span>
              <span className="text-xs font-semibold text-slate-800">{organization.timezone}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
