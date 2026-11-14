import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  User,
  Mail,
  Shield,
  CheckCircle2,
  Building2,
  Clock,
  Globe,
  Briefcase,
  Users,
  AlertTriangle,
  Loader2,
  Save,
} from 'lucide-react';
import { ROLE_LABELS, type Role } from '../../types/user';
import { FloatingDropdown, type DropdownOption } from '../ui/FloatingDropdown';

interface EditProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: {
    fullName: string;
    email: string;
    role: Role;
    status: string;
  };
  organization: {
    name: string;
    timezone: string;
    shiftStartTime: string;
    industry?: string | null;
    companySize?: string | null;
  };
  isSaving: boolean;
  onSave: (payload: {
    user: {
      fullName: string;
      email: string;
      role: Role;
      status: string;
    };
    organization: {
      name: string;
      timezone: string;
      shiftStartTime: string;
      industry: string;
      companySize: string;
    };
  }) => void;
  isDeleting: boolean;
  onDelete: () => void;
}

const ROLE_OPTIONS: DropdownOption<Role>[] = [
  {
    value: 'super_admin',
    label: 'Super Administrator',
    sublabel: 'Full System Ownership & Root Privileges',
    dotColor: '#f0512f',
  },
  {
    value: 'admin',
    label: 'Administrator',
    sublabel: 'Daily Operations & Account Management',
    dotColor: '#ea580c',
  },
  {
    value: 'manager',
    label: 'Team Manager',
    sublabel: 'Workflow Coordination & Approvals',
    dotColor: '#f59e0b',
  },
  {
    value: 'hr',
    label: 'Human Resources',
    sublabel: 'Lifecycle, Attendance & Policies',
    dotColor: '#10b981',
  },
  {
    value: 'recruiter',
    label: 'Talent Recruiter',
    sublabel: 'Hiring Pipelines & Candidate Screening',
    dotColor: '#6366f1',
  },
  {
    value: 'sales',
    label: 'Sales Executive',
    sublabel: 'Revenue, Leads & Deal Cycles',
    dotColor: '#0284c7',
  },
  {
    value: 'finance',
    label: 'Finance Specialist',
    sublabel: 'Budgets, Expenses & Accounting',
    dotColor: '#8b5cf6',
  },
  {
    value: 'inventory_manager',
    label: 'Inventory Manager',
    sublabel: 'Warehouse Stock, Products & Vendors',
    dotColor: '#d97706',
  },
  {
    value: 'employee',
    label: 'Team Member',
    sublabel: 'Standard Contributor & Self-Service',
    dotColor: '#64748b',
  },
  {
    value: 'intern',
    label: 'Intern',
    sublabel: 'Entry-Level Learning & Growth Tasks',
    dotColor: '#94a3b8',
  },
];

const STATUS_OPTIONS: DropdownOption<string>[] = [
  {
    value: 'active',
    label: 'Active',
    sublabel: 'Authorized full access to all workspace services',
    dotColor: '#10b981',
  },
  {
    value: 'invited',
    label: 'Invited',
    sublabel: 'Pending email credential confirmation',
    dotColor: '#f59e0b',
  },
  {
    value: 'disabled',
    label: 'Disabled',
    sublabel: 'Suspended login access to this workspace',
    dotColor: '#ef4444',
  },
];

const TIMEZONE_OPTIONS: DropdownOption<string>[] = [
  { value: 'Asia/Kolkata', label: 'Asia/Kolkata', sublabel: 'India Standard Time (UTC+5:30)' },
  { value: 'America/New_York', label: 'America/New_York', sublabel: 'Eastern Time (UTC-5:00)' },
  { value: 'America/Chicago', label: 'America/Chicago', sublabel: 'Central Time (UTC-6:00)' },
  { value: 'America/Denver', label: 'America/Denver', sublabel: 'Mountain Time (UTC-7:00)' },
  { value: 'America/Los_Angeles', label: 'America/Los_Angeles', sublabel: 'Pacific Time (UTC-8:00)' },
  { value: 'Europe/London', label: 'Europe/London', sublabel: 'Greenwich Mean Time (UTC+0:00)' },
  { value: 'Europe/Berlin', label: 'Europe/Berlin', sublabel: 'Central European Time (UTC+1:00)' },
  { value: 'Asia/Dubai', label: 'Asia/Dubai', sublabel: 'Gulf Standard Time (UTC+4:00)' },
  { value: 'Asia/Singapore', label: 'Asia/Singapore', sublabel: 'Singapore Time (UTC+8:00)' },
  { value: 'Asia/Tokyo', label: 'Asia/Tokyo', sublabel: 'Japan Standard Time (UTC+9:00)' },
  { value: 'UTC', label: 'UTC', sublabel: 'Universal Coordinated Time' },
];

const INDUSTRY_OPTIONS: DropdownOption<string>[] = [
  { value: 'Photography industry', label: 'Photography & Creative Studios', sublabel: 'Media, Production & Visual Arts' },
  { value: 'Technology & Software', label: 'Technology & Software', sublabel: 'SaaS, Cloud & IT Platforms' },
  { value: 'Financial Services & Fintech', label: 'Financial Services & Fintech', sublabel: 'Banking, Payments & Wealth' },
  { value: 'Healthcare & Pharmaceuticals', label: 'Healthcare & Pharmaceuticals', sublabel: 'Clinical, Care & Biotech' },
  { value: 'Manufacturing & Industrial', label: 'Manufacturing & Industrial', sublabel: 'Hardware, Engineering & Supply' },
  { value: 'Retail & E-commerce', label: 'Retail & E-commerce', sublabel: 'Direct-to-Consumer & Retail' },
  { value: 'Education & EdTech', label: 'Education & EdTech', sublabel: 'Schools, Universities & Learning' },
  { value: 'Consulting & Professional Services', label: 'Consulting & Professional Services', sublabel: 'Advisory, Strategy & Legal' },
  { value: 'Logistics & Supply Chain', label: 'Logistics & Supply Chain', sublabel: 'Warehousing & Freight Services' },
];

const COMPANY_SIZE_OPTIONS: DropdownOption<string>[] = [
  { value: '1-10', label: '1 - 10 employees', sublabel: 'Seed & Early Stage' },
  { value: '11-50', label: '11 - 50 employees', sublabel: 'Growing Business' },
  { value: '51-200', label: '51 - 200 employees', sublabel: 'Mid-Market Organization' },
  { value: '201-1000', label: '201 - 1000 employees', sublabel: 'Large Enterprise' },
  { value: '1000+', label: '1000+ employees', sublabel: 'Multinational Corporation' },
];

const EditProfileModal: React.FC<EditProfileModalProps> = ({
  isOpen,
  onClose,
  user,
  organization,
  isSaving,
  onSave,
  isDeleting,
  onDelete,
}) => {
  // Form states for all fields
  const [fullName, setFullName] = useState(user.fullName || '');
  const [email, setEmail] = useState(user.email || '');
  const [role, setRole] = useState<Role>(user.role || 'employee');
  const [status, setStatus] = useState(user.status || 'active');

  const [orgName, setOrgName] = useState(organization.name || '');
  const [timezone, setTimezone] = useState(organization.timezone || 'Asia/Kolkata');
  const [shiftStartTime, setShiftStartTime] = useState(organization.shiftStartTime || '09:00 AM');
  const [industry, setIndustry] = useState(organization.industry || 'Photography industry');
  const [companySize, setCompanySize] = useState(organization.companySize || '11-50');

  const [activeSection, setActiveSection] = useState<'personal' | 'organization'>('personal');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setFullName(user.fullName || '');
      setEmail(user.email || '');
      setRole(user.role || 'employee');
      setStatus(user.status || 'active');
      setOrgName(organization.name || '');
      setTimezone(organization.timezone || 'Asia/Kolkata');
      setShiftStartTime(organization.shiftStartTime || '09:00 AM');
      setIndustry(organization.industry || 'Photography industry');
      setCompanySize(organization.companySize || '11-50');
      setError(null);
    }
  }, [isOpen, user, organization]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) {
      setError('Full name cannot be empty.');
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      setError('Please provide a valid email address.');
      return;
    }
    if (!orgName.trim()) {
      setError('Organization name cannot be empty.');
      return;
    }

    setError(null);
    onSave({
      user: {
        fullName: fullName.trim(),
        email: email.trim(),
        role,
        status,
      },
      organization: {
        name: orgName.trim(),
        timezone,
        shiftStartTime,
        industry,
        companySize,
      },
    });
  };

  const handleDelete = () => {
    if (
      window.confirm(
        'Are you sure you want to delete your profile? This action will disable your account and cannot be undone.'
      )
    ) {
      onDelete();
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto">
          {/* Backdrop with guaranteed dark translucent opacity and blur */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            style={{
              backgroundColor: 'rgba(15, 23, 42, 0.75)',
              backdropFilter: 'blur(8px)',
              WebkitBackdropFilter: 'blur(8px)',
            }}
            className="fixed inset-0 cursor-pointer"
            onClick={onClose}
          />

          {/* Modal Container */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 16 }}
            transition={{ duration: 0.2 }}
            className="relative z-10 w-full max-w-2xl bg-white rounded-3xl shadow-2xl border border-[#ECE0D6] overflow-hidden my-8"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="p-6 border-b border-[#ECE0D6] flex items-center justify-between bg-[#FBF8F4]">
              <div>
                <h3 className="text-lg font-black text-[#1A1A1A] tracking-tight">
                  Edit Profile & Workspace Settings
                </h3>
                <p className="text-xs text-[#6B6B6B] mt-0.5">
                  Update all your personal credentials, organizational details, and shift schedules
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Tab switchers for Personal vs Organization */}
            <div className="px-6 pt-3 border-b border-[#ECE0D6] flex items-center gap-6 bg-white">
              <button
                type="button"
                onClick={() => setActiveSection('personal')}
                className={`py-2.5 border-b-2 text-xs font-bold transition-all cursor-pointer ${
                  activeSection === 'personal'
                    ? 'border-[#f0512f] text-[#f0512f]'
                    : 'border-transparent text-[#6B6B6B] hover:text-[#1A1A1A]'
                }`}
              >
                Personal Credentials & Role
              </button>
              <button
                type="button"
                onClick={() => setActiveSection('organization')}
                className={`py-2.5 border-b-2 text-xs font-bold transition-all cursor-pointer ${
                  activeSection === 'organization'
                    ? 'border-[#f0512f] text-[#f0512f]'
                    : 'border-transparent text-[#6B6B6B] hover:text-[#1A1A1A]'
                }`}
              >
                Organization & Shift Schedule
              </button>
            </div>

            {/* Error banner */}
            {error && (
              <div className="mx-6 mt-4 p-3 rounded-xl bg-rose-50 border border-rose-200 flex items-center gap-2 text-xs text-rose-700">
                <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* Scrollable Form Body */}
            <form onSubmit={handleSubmit} className="p-6 max-h-[60vh] overflow-y-auto space-y-5">
              {activeSection === 'personal' ? (
                <div className="space-y-4">
                  {/* Full Name */}
                  <div>
                    <label className="block text-xs font-bold text-[#1A1A1A] mb-1.5">
                      Full Name *
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="e.g. Dhruvil Soni"
                        className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-[#ECE0D6] bg-white text-[#111827] focus:outline-none focus:border-[#f97316] focus:ring-2 focus:ring-[#f97316]/20 transition-all shadow-2xs"
                      />
                      <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    </div>
                  </div>

                  {/* Email Address */}
                  <div>
                    <label className="block text-xs font-bold text-[#1A1A1A] mb-1.5">
                      Email Address *
                    </label>
                    <div className="relative">
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="e.g. name@company.com"
                        className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-[#ECE0D6] bg-white text-[#111827] focus:outline-none focus:border-[#f97316] focus:ring-2 focus:ring-[#f97316]/20 transition-all shadow-2xs"
                      />
                      <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    </div>
                  </div>

                  {/* Assigned Role Dropdown */}
                  <div>
                    <FloatingDropdown<Role>
                      label="Assigned Workspace Role"
                      options={ROLE_OPTIONS}
                      value={role}
                      onChange={(newRole) => setRole(newRole)}
                      leftIcon={<Shield className="w-4 h-4 text-slate-400" />}
                      searchable
                      searchPlaceholder="Search system role..."
                    />
                    <p className="text-[11px] text-[#9B9B9B] mt-1.5">
                      Controls access to HRMS, Recruitment, Expenses, Inventory, CRM, and Analytics.
                    </p>
                  </div>

                  {/* Account Status Dropdown */}
                  <div>
                    <FloatingDropdown<string>
                      label="Account Status"
                      options={STATUS_OPTIONS}
                      value={status}
                      onChange={(newStatus) => setStatus(newStatus)}
                      leftIcon={<CheckCircle2 className="w-4 h-4 text-slate-400" />}
                    />
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Organization Name */}
                  <div>
                    <label className="block text-xs font-bold text-[#1A1A1A] mb-1.5">
                      Organization Name *
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        value={orgName}
                        onChange={(e) => setOrgName(e.target.value)}
                        placeholder="e.g. PVF Pvt Ltd."
                        className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-[#ECE0D6] bg-white text-[#111827] focus:outline-none focus:border-[#f97316] focus:ring-2 focus:ring-[#f97316]/20 transition-all shadow-2xs"
                      />
                      <Building2 className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    </div>
                  </div>

                  {/* Shift Start Time */}
                  <div>
                    <label className="block text-xs font-bold text-[#1A1A1A] mb-1.5">
                      Shift Start Time
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        value={shiftStartTime}
                        onChange={(e) => setShiftStartTime(e.target.value)}
                        placeholder="e.g. 09:30 AM"
                        className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-[#ECE0D6] bg-white text-[#111827] focus:outline-none focus:border-[#f97316] focus:ring-2 focus:ring-[#f97316]/20 transition-all shadow-2xs"
                      />
                      <Clock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    </div>
                    <p className="text-[11px] text-[#9B9B9B] mt-1.5">
                      Used to compute on-time attendance and late arrival infractions.
                    </p>
                  </div>

                  {/* Workplace Timezone Dropdown */}
                  <div>
                    <FloatingDropdown<string>
                      label="Workplace Timezone"
                      options={TIMEZONE_OPTIONS}
                      value={timezone}
                      onChange={(newTz) => setTimezone(newTz)}
                      leftIcon={<Globe className="w-4 h-4 text-slate-400" />}
                      searchable
                      searchPlaceholder="Search timezone..."
                    />
                  </div>

                  {/* Industry & Company Size Dropdowns */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <FloatingDropdown<string>
                        label="Industry"
                        options={INDUSTRY_OPTIONS}
                        value={industry}
                        onChange={(newInd) => setIndustry(newInd)}
                        leftIcon={<Briefcase className="w-4 h-4 text-slate-400" />}
                        searchable
                        searchPlaceholder="Search industry..."
                      />
                    </div>

                    <div>
                      <FloatingDropdown<string>
                        label="Company Size"
                        options={COMPANY_SIZE_OPTIONS}
                        value={companySize}
                        onChange={(newSize) => setCompanySize(newSize)}
                        leftIcon={<Users className="w-4 h-4 text-slate-400" />}
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Actions Footer */}
              <div className="pt-4 border-t border-[#ECE0D6] flex items-center justify-between">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2.5 rounded-xl text-xs font-bold text-[#6B6B6B] hover:bg-[#FBF8F4] hover:text-[#1A1A1A] transition-colors cursor-pointer"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={isSaving}
                  style={{ backgroundColor: '#f0512f', color: '#ffffff' }}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold hover:opacity-90 active:scale-[0.98] transition-all disabled:opacity-60 cursor-pointer shadow-xs"
                >
                  {isSaving ? (
                    <Loader2 className="w-4 h-4 animate-spin text-white" />
                  ) : (
                    <Save className="w-4 h-4 text-white" />
                  )}
                  <span style={{ color: '#ffffff' }}>
                    {isSaving ? 'Saving Changes...' : 'Save All Changes'}
                  </span>
                </button>
              </div>
            </form>

            {/* Danger Zone */}
            <div className="p-6 bg-rose-50/50 border-t border-rose-100 flex items-center justify-between">
              <div>
                <p className="text-xs font-bold text-rose-700">Danger Zone</p>
                <p className="text-[11px] text-slate-500">
                  Permanently disable and deactivate your workspace profile
                </p>
              </div>
              <button
                type="button"
                onClick={handleDelete}
                disabled={isDeleting}
                className="px-3.5 py-1.5 rounded-xl text-xs font-bold text-rose-600 bg-white border border-rose-200 hover:bg-rose-50 transition-colors disabled:opacity-50 cursor-pointer"
              >
                {isDeleting ? 'Deleting...' : 'Delete Profile'}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

export { EditProfileModal };
export default EditProfileModal;
