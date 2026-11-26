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
  ShieldCheck,
  Landmark,
  Phone,
  Calendar,
  CreditCard,
  FileText,
  MapPin,
} from 'lucide-react';
import { ROLE_LABELS, type Role } from '../../types/user';
import { FloatingDropdown, type DropdownOption } from '../ui/FloatingDropdown';
import type { EmployeeDossier } from '../../lib/profileApi';

interface EditProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: {
    fullName: string;
    email: string;
    phone?: string;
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
  employee?: EmployeeDossier | null;
  isSaving: boolean;
  onSave: (payload: any) => void;
  isDeleting: boolean;
  onDelete: () => void;
}

const ROLE_OPTIONS: DropdownOption<Role>[] = [
  { value: 'super_admin', label: 'Super Administrator', sublabel: 'Full System Ownership & Root Privileges', dotColor: '#f0512f' },
  { value: 'admin', label: 'Administrator', sublabel: 'Daily Operations & Account Management', dotColor: '#ea580c' },
  { value: 'manager', label: 'Team Manager', sublabel: 'Workflow Coordination & Approvals', dotColor: '#f59e0b' },
  { value: 'hr', label: 'Human Resources', sublabel: 'Lifecycle, Attendance & Policies', dotColor: '#10b981' },
  { value: 'recruiter', label: 'Talent Recruiter', sublabel: 'Hiring Pipelines & Candidate Screening', dotColor: '#6366f1' },
  { value: 'sales', label: 'Sales Executive', sublabel: 'Revenue, Leads & Deal Cycles', dotColor: '#0284c7' },
  { value: 'finance', label: 'Finance Specialist', sublabel: 'Budgets, Expenses & Accounting', dotColor: '#8b5cf6' },
  { value: 'inventory_manager', label: 'Inventory Manager', sublabel: 'Warehouse Stock, Products & Vendors', dotColor: '#d97706' },
  { value: 'employee', label: 'Team Member', sublabel: 'Standard Contributor & Self-Service', dotColor: '#64748b' },
  { value: 'intern', label: 'Intern', sublabel: 'Entry-Level Learning & Growth Tasks', dotColor: '#94a3b8' },
];

const STATUS_OPTIONS: DropdownOption<string>[] = [
  { value: 'active', label: 'Active', sublabel: 'Authorized full access to all workspace services', dotColor: '#10b981' },
  { value: 'invited', label: 'Invited', sublabel: 'Pending email credential confirmation', dotColor: '#f59e0b' },
  { value: 'disabled', label: 'Disabled', sublabel: 'Suspended login access to this workspace', dotColor: '#ef4444' },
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
  { value: 'Photography industry', label: 'Photography & Creative Studios' },
  { value: 'Technology & Software', label: 'Technology & Software' },
  { value: 'Financial Services & Fintech', label: 'Financial Services & Fintech' },
  { value: 'Healthcare & Pharmaceuticals', label: 'Healthcare & Pharmaceuticals' },
  { value: 'Manufacturing & Industrial', label: 'Manufacturing & Industrial' },
  { value: 'Retail & E-commerce', label: 'Retail & E-commerce' },
  { value: 'Education & EdTech', label: 'Education & EdTech' },
  { value: 'Consulting & Professional Services', label: 'Consulting & Professional Services' },
];

const COMPANY_SIZE_OPTIONS: DropdownOption<string>[] = [
  { value: '1-10', label: '1 - 10 employees' },
  { value: '11-50', label: '11 - 50 employees' },
  { value: '51-200', label: '51 - 200 employees' },
  { value: '201-1000', label: '201 - 1000 employees' },
  { value: '1000+', label: '1000+ employees' },
];

const toDateInput = (val?: string | null): string => {
  if (!val) return '';
  try {
    const d = new Date(val);
    if (isNaN(d.getTime())) return '';
    return d.toISOString().split('T')[0];
  } catch {
    return '';
  }
};

export const EditProfileModal: React.FC<EditProfileModalProps> = ({
  isOpen,
  onClose,
  user,
  organization,
  employee,
  isSaving,
  onSave,
  isDeleting,
  onDelete,
}) => {
  const isSuperOrAdmin = user.role === 'super_admin' || user.role === 'admin';

  // Section switcher
  const [activeTab, setActiveTab] = useState<'personal_statutory' | 'bank' | 'account' | 'organization'>('personal_statutory');
  const [error, setError] = useState<string | null>(null);

  // User credentials
  const [fullName, setFullName] = useState(user.fullName || '');
  const [email, setEmail] = useState(user.email || '');
  const [phone, setPhone] = useState(user.phone || employee?.phone || '');
  const [role, setRole] = useState<Role>(user.role || 'employee');
  const [status, setStatus] = useState(user.status || 'active');

  // Personal Information
  const [dob, setDob] = useState(toDateInput(employee?.personalInfo?.dob || employee?.personalInfo?.dateOfBirth));
  const [gender, setGender] = useState(employee?.personalInfo?.gender || '');
  const [maritalStatus, setMaritalStatus] = useState(employee?.personalInfo?.maritalStatus || '');
  const [bloodGroup, setBloodGroup] = useState(employee?.personalInfo?.bloodGroup || '');
  const [currentAddress, setCurrentAddress] = useState(employee?.personalInfo?.currentAddress || employee?.personalInfo?.address || '');
  const [permanentAddress, setPermanentAddress] = useState(employee?.personalInfo?.permanentAddress || '');

  // Statutory Identification
  const [pan, setPan] = useState(employee?.statutoryIds?.pan || employee?.statutoryIds?.taxId || '');
  const [aadhaar, setAadhaar] = useState(employee?.statutoryIds?.aadhaar || employee?.statutoryIds?.nationalId || '');
  const [uan, setUan] = useState(employee?.statutoryIds?.uan || '');
  const [passportNumber, setPassportNumber] = useState(employee?.statutoryIds?.passportNumber || '');
  const [passportExpiry, setPassportExpiry] = useState(toDateInput(employee?.statutoryIds?.passportExpiry));
  const [drivingLicense, setDrivingLicense] = useState(employee?.statutoryIds?.drivingLicense || '');

  // Bank & Payroll Details
  const [accountName, setAccountName] = useState(employee?.bankDetails?.accountName || employee?.fullName || user.fullName || '');
  const [bankName, setBankName] = useState(employee?.bankDetails?.bankName || '');
  const [accountNumber, setAccountNumber] = useState(employee?.bankDetails?.accountNumber || '');
  const [ifscOrRouting, setIfscOrRouting] = useState(employee?.bankDetails?.ifscOrRouting || '');
  const [branchName, setBranchName] = useState(employee?.bankDetails?.branchName || '');

  // Organization settings
  const [orgName, setOrgName] = useState(organization.name || '');
  const [timezone, setTimezone] = useState(organization.timezone || 'Asia/Kolkata');
  const [shiftStartTime, setShiftStartTime] = useState(organization.shiftStartTime || '09:00 AM');
  const [industry, setIndustry] = useState(organization.industry || 'Technology & Software');
  const [companySize, setCompanySize] = useState(organization.companySize || '11-50');

  useEffect(() => {
    if (isOpen) {
      setFullName(user.fullName || '');
      setEmail(user.email || '');
      setPhone(user.phone || employee?.phone || '');
      setRole(user.role || 'employee');
      setStatus(user.status || 'active');

      setDob(toDateInput(employee?.personalInfo?.dob || employee?.personalInfo?.dateOfBirth));
      setGender(employee?.personalInfo?.gender || '');
      setMaritalStatus(employee?.personalInfo?.maritalStatus || '');
      setBloodGroup(employee?.personalInfo?.bloodGroup || '');
      setCurrentAddress(employee?.personalInfo?.currentAddress || employee?.personalInfo?.address || '');
      setPermanentAddress(employee?.personalInfo?.permanentAddress || '');

      setPan(employee?.statutoryIds?.pan || employee?.statutoryIds?.taxId || '');
      setAadhaar(employee?.statutoryIds?.aadhaar || employee?.statutoryIds?.nationalId || '');
      setUan(employee?.statutoryIds?.uan || '');
      setPassportNumber(employee?.statutoryIds?.passportNumber || '');
      setPassportExpiry(toDateInput(employee?.statutoryIds?.passportExpiry));
      setDrivingLicense(employee?.statutoryIds?.drivingLicense || '');

      setAccountName(employee?.bankDetails?.accountName || user.fullName || '');
      setBankName(employee?.bankDetails?.bankName || '');
      setAccountNumber(employee?.bankDetails?.accountNumber || '');
      setIfscOrRouting(employee?.bankDetails?.ifscOrRouting || '');
      setBranchName(employee?.bankDetails?.branchName || '');

      setOrgName(organization.name || '');
      setTimezone(organization.timezone || 'Asia/Kolkata');
      setShiftStartTime(organization.shiftStartTime || '09:00 AM');
      setIndustry(organization.industry || 'Technology & Software');
      setCompanySize(organization.companySize || '11-50');

      setError(null);
    }
  }, [isOpen, user, organization, employee]);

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

    setError(null);
    onSave({
      user: {
        fullName: fullName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        role,
        status,
      },
      organization: isSuperOrAdmin
        ? {
            name: orgName.trim(),
            timezone,
            shiftStartTime,
            industry,
            companySize,
          }
        : undefined,
      personalInfo: {
        dob: dob || null,
        dateOfBirth: dob || null,
        gender: gender.trim(),
        maritalStatus: maritalStatus.trim(),
        bloodGroup: bloodGroup.trim(),
        currentAddress: currentAddress.trim(),
        permanentAddress: permanentAddress.trim(),
        address: currentAddress.trim(),
      },
      statutoryIds: {
        pan: pan.trim().toUpperCase(),
        taxId: pan.trim().toUpperCase(),
        aadhaar: aadhaar.trim(),
        nationalId: aadhaar.trim(),
        uan: uan.trim().toUpperCase(),
        passportNumber: passportNumber.trim().toUpperCase(),
        passportExpiry: passportExpiry || null,
        drivingLicense: drivingLicense.trim().toUpperCase(),
      },
      bankDetails: {
        accountName: accountName.trim(),
        bankName: bankName.trim(),
        accountNumber: accountNumber.trim(),
        ifscOrRouting: ifscOrRouting.trim().toUpperCase(),
        branchName: branchName.trim(),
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
          {/* Backdrop with dark blur */}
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
                <h3 className="text-lg font-black text-[#1A1A1A] tracking-tight flex items-center gap-2">
                  <User className="w-5 h-5 text-[#f0512f]" />
                  Edit Profile & Employee Dossier
                </h3>
                <p className="text-xs text-[#6B6B6B] mt-0.5">
                  Update personal, statutory, and payroll information synced directly to the HRMS module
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

            {/* Tab switchers matching HRMS Employee Sub-Module Tabs */}
            <div className="px-6 pt-3 border-b border-[#ECE0D6] flex items-center gap-4 bg-white overflow-x-auto scrollbar-none">
              <button
                type="button"
                onClick={() => setActiveTab('personal_statutory')}
                className={`py-2.5 border-b-2 text-xs font-bold transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
                  activeTab === 'personal_statutory'
                    ? 'border-[#f0512f] text-[#f0512f]'
                    : 'border-transparent text-[#6B6B6B] hover:text-[#1A1A1A]'
                }`}
              >
                <ShieldCheck className="w-4 h-4" /> Personal & Statutory
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('bank')}
                className={`py-2.5 border-b-2 text-xs font-bold transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
                  activeTab === 'bank'
                    ? 'border-[#f0512f] text-[#f0512f]'
                    : 'border-transparent text-[#6B6B6B] hover:text-[#1A1A1A]'
                }`}
              >
                <Landmark className="w-4 h-4" /> Bank & Payroll
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('account')}
                className={`py-2.5 border-b-2 text-xs font-bold transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
                  activeTab === 'account'
                    ? 'border-[#f0512f] text-[#f0512f]'
                    : 'border-transparent text-[#6B6B6B] hover:text-[#1A1A1A]'
                }`}
              >
                <User className="w-4 h-4" /> Account Credentials
              </button>

              {isSuperOrAdmin && (
                <button
                  type="button"
                  onClick={() => setActiveTab('organization')}
                  className={`py-2.5 border-b-2 text-xs font-bold transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
                    activeTab === 'organization'
                      ? 'border-[#f0512f] text-[#f0512f]'
                      : 'border-transparent text-[#6B6B6B] hover:text-[#1A1A1A]'
                  }`}
                >
                  <Building2 className="w-4 h-4" /> Organization Settings
                </button>
              )}
            </div>

            {/* Error banner */}
            {error && (
              <div className="mx-6 mt-4 p-3 rounded-xl bg-rose-50 border border-rose-200 flex items-center gap-2 text-xs text-rose-700">
                <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* Scrollable Form Body */}
            <form onSubmit={handleSubmit} className="p-6 max-h-[62vh] overflow-y-auto space-y-5">
              {/* ── TAB 1: PERSONAL & STATUTORY ── */}
              {activeTab === 'personal_statutory' && (
                <div className="space-y-5">
                  {/* Personal Information Group */}
                  <div className="p-4 rounded-2xl border border-[#ECE0D6] bg-[#FBF8F4]/50 space-y-4">
                    <h4 className="text-xs font-bold text-[#1A1A1A] uppercase tracking-wider flex items-center gap-1.5">
                      <Users className="w-4 h-4 text-[#f0512f]" /> Personal Information
                    </h4>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label className="block text-xs font-semibold text-[#1A1A1A] mb-1">
                          Date of Birth
                        </label>
                        <input
                          type="date"
                          value={dob}
                          onChange={(e) => setDob(e.target.value)}
                          className="w-full px-3 py-2 text-xs rounded-xl border border-[#ECE0D6] bg-white text-[#111827] focus:outline-none focus:border-[#f97316] focus:ring-2 focus:ring-[#f97316]/20 transition-all shadow-2xs"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-[#1A1A1A] mb-1">
                          Gender
                        </label>
                        <select
                          value={gender}
                          onChange={(e) => setGender(e.target.value)}
                          className="w-full px-3 py-2 text-xs rounded-xl border border-[#ECE0D6] bg-white text-[#111827] focus:outline-none focus:border-[#f97316] focus:ring-2 focus:ring-[#f97316]/20 transition-all shadow-2xs"
                        >
                          <option value="">Select Gender</option>
                          <option value="male">Male</option>
                          <option value="female">Female</option>
                          <option value="other">Other</option>
                          <option value="prefer_not_to_say">Prefer Not to Say</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-[#1A1A1A] mb-1">
                          Marital Status
                        </label>
                        <select
                          value={maritalStatus}
                          onChange={(e) => setMaritalStatus(e.target.value)}
                          className="w-full px-3 py-2 text-xs rounded-xl border border-[#ECE0D6] bg-white text-[#111827] focus:outline-none focus:border-[#f97316] focus:ring-2 focus:ring-[#f97316]/20 transition-all shadow-2xs"
                        >
                          <option value="">Select Marital Status</option>
                          <option value="single">Single</option>
                          <option value="married">Married</option>
                          <option value="divorced">Divorced</option>
                          <option value="widowed">Widowed</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-[#1A1A1A] mb-1">
                          Blood Group
                        </label>
                        <select
                          value={bloodGroup}
                          onChange={(e) => setBloodGroup(e.target.value)}
                          className="w-full px-3 py-2 text-xs rounded-xl border border-[#ECE0D6] bg-white text-[#111827] focus:outline-none focus:border-[#f97316] focus:ring-2 focus:ring-[#f97316]/20 transition-all shadow-2xs"
                        >
                          <option value="">Select Blood Group</option>
                          {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((bg) => (
                            <option key={bg} value={bg}>{bg}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="space-y-3 pt-2 border-t border-[#ECE0D6]">
                      <div>
                        <label className="block text-xs font-semibold text-[#1A1A1A] mb-1">
                          Current Address
                        </label>
                        <textarea
                          rows={2}
                          value={currentAddress}
                          onChange={(e) => setCurrentAddress(e.target.value)}
                          placeholder="Current residential address..."
                          className="w-full px-3 py-2 text-xs rounded-xl border border-[#ECE0D6] bg-white text-[#111827] focus:outline-none focus:border-[#f97316] focus:ring-2 focus:ring-[#f97316]/20 transition-all shadow-2xs resize-none"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-[#1A1A1A] mb-1">
                          Permanent Address
                        </label>
                        <textarea
                          rows={2}
                          value={permanentAddress}
                          onChange={(e) => setPermanentAddress(e.target.value)}
                          placeholder="Permanent domicile address..."
                          className="w-full px-3 py-2 text-xs rounded-xl border border-[#ECE0D6] bg-white text-[#111827] focus:outline-none focus:border-[#f97316] focus:ring-2 focus:ring-[#f97316]/20 transition-all shadow-2xs resize-none"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Statutory Identification Group */}
                  <div className="p-4 rounded-2xl border border-[#ECE0D6] bg-[#FBF8F4]/50 space-y-4">
                    <h4 className="text-xs font-bold text-[#1A1A1A] uppercase tracking-wider flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 text-[#f0512f]" /> Statutory Identification
                    </h4>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label className="block text-xs font-semibold text-[#1A1A1A] mb-1">
                          PAN / Tax ID
                        </label>
                        <input
                          type="text"
                          value={pan}
                          onChange={(e) => setPan(e.target.value)}
                          placeholder="e.g. ABCDE1234F"
                          className="w-full px-3 py-2 text-xs rounded-xl border border-[#ECE0D6] bg-white text-[#111827] uppercase focus:outline-none focus:border-[#f97316] focus:ring-2 focus:ring-[#f97316]/20 transition-all shadow-2xs"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-[#1A1A1A] mb-1">
                          Aadhaar / National ID
                        </label>
                        <input
                          type="text"
                          value={aadhaar}
                          onChange={(e) => setAadhaar(e.target.value)}
                          placeholder="e.g. 1234 5678 9012"
                          className="w-full px-3 py-2 text-xs rounded-xl border border-[#ECE0D6] bg-white text-[#111827] focus:outline-none focus:border-[#f97316] focus:ring-2 focus:ring-[#f97316]/20 transition-all shadow-2xs"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-[#1A1A1A] mb-1">
                          Universal Account No (UAN)
                        </label>
                        <input
                          type="text"
                          value={uan}
                          onChange={(e) => setUan(e.target.value)}
                          placeholder="e.g. 100987654321"
                          className="w-full px-3 py-2 text-xs rounded-xl border border-[#ECE0D6] bg-white text-[#111827] uppercase focus:outline-none focus:border-[#f97316] focus:ring-2 focus:ring-[#f97316]/20 transition-all shadow-2xs"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-[#1A1A1A] mb-1">
                          Passport Number
                        </label>
                        <input
                          type="text"
                          value={passportNumber}
                          onChange={(e) => setPassportNumber(e.target.value)}
                          placeholder="e.g. Z1234567"
                          className="w-full px-3 py-2 text-xs rounded-xl border border-[#ECE0D6] bg-white text-[#111827] uppercase focus:outline-none focus:border-[#f97316] focus:ring-2 focus:ring-[#f97316]/20 transition-all shadow-2xs"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-[#1A1A1A] mb-1">
                          Passport Expiry
                        </label>
                        <input
                          type="date"
                          value={passportExpiry}
                          onChange={(e) => setPassportExpiry(e.target.value)}
                          className="w-full px-3 py-2 text-xs rounded-xl border border-[#ECE0D6] bg-white text-[#111827] focus:outline-none focus:border-[#f97316] focus:ring-2 focus:ring-[#f97316]/20 transition-all shadow-2xs"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-[#1A1A1A] mb-1">
                          Driving License
                        </label>
                        <input
                          type="text"
                          value={drivingLicense}
                          onChange={(e) => setDrivingLicense(e.target.value)}
                          placeholder="e.g. DL-1420110012345"
                          className="w-full px-3 py-2 text-xs rounded-xl border border-[#ECE0D6] bg-white text-[#111827] uppercase focus:outline-none focus:border-[#f97316] focus:ring-2 focus:ring-[#f97316]/20 transition-all shadow-2xs"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* ── TAB 2: BANK & PAYROLL ── */}
              {activeTab === 'bank' && (
                <div className="p-4 rounded-2xl border border-[#ECE0D6] bg-[#FBF8F4]/50 space-y-4">
                  <h4 className="text-xs font-bold text-[#1A1A1A] uppercase tracking-wider flex items-center gap-1.5">
                    <Landmark className="w-4 h-4 text-[#f0512f]" /> Disbursement Bank Account
                  </h4>

                  <div className="space-y-3.5">
                    <div>
                      <label className="block text-xs font-semibold text-[#1A1A1A] mb-1">
                        Account Holder Name
                      </label>
                      <input
                        type="text"
                        value={accountName}
                        onChange={(e) => setAccountName(e.target.value)}
                        placeholder="As shown in bank passbook..."
                        className="w-full px-3 py-2 text-xs rounded-xl border border-[#ECE0D6] bg-white text-[#111827] focus:outline-none focus:border-[#f97316] focus:ring-2 focus:ring-[#f97316]/20 transition-all shadow-2xs"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label className="block text-xs font-semibold text-[#1A1A1A] mb-1">
                          Bank Name
                        </label>
                        <input
                          type="text"
                          value={bankName}
                          onChange={(e) => setBankName(e.target.value)}
                          placeholder="e.g. HDFC Bank, ICICI Bank"
                          className="w-full px-3 py-2 text-xs rounded-xl border border-[#ECE0D6] bg-white text-[#111827] focus:outline-none focus:border-[#f97316] focus:ring-2 focus:ring-[#f97316]/20 transition-all shadow-2xs"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-[#1A1A1A] mb-1">
                          Account Number
                        </label>
                        <input
                          type="text"
                          value={accountNumber}
                          onChange={(e) => setAccountNumber(e.target.value)}
                          placeholder="e.g. 50100234567890"
                          className="w-full px-3 py-2 text-xs rounded-xl border border-[#ECE0D6] bg-white text-[#111827] focus:outline-none focus:border-[#f97316] focus:ring-2 focus:ring-[#f97316]/20 transition-all shadow-2xs"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-[#1A1A1A] mb-1">
                          IFSC / Routing Code
                        </label>
                        <input
                          type="text"
                          value={ifscOrRouting}
                          onChange={(e) => setIfscOrRouting(e.target.value)}
                          placeholder="e.g. HDFC0001234"
                          className="w-full px-3 py-2 text-xs rounded-xl border border-[#ECE0D6] bg-white text-[#111827] uppercase focus:outline-none focus:border-[#f97316] focus:ring-2 focus:ring-[#f97316]/20 transition-all shadow-2xs"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-[#1A1A1A] mb-1">
                          Branch Name
                        </label>
                        <input
                          type="text"
                          value={branchName}
                          onChange={(e) => setBranchName(e.target.value)}
                          placeholder="e.g. MG Road Branch"
                          className="w-full px-3 py-2 text-xs rounded-xl border border-[#ECE0D6] bg-white text-[#111827] focus:outline-none focus:border-[#f97316] focus:ring-2 focus:ring-[#f97316]/20 transition-all shadow-2xs"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* ── TAB 3: ACCOUNT CREDENTIALS ── */}
              {activeTab === 'account' && (
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-[#1A1A1A] mb-1.5">
                      Full Name *
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="e.g. John Doe"
                        className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-[#ECE0D6] bg-white text-[#111827] focus:outline-none focus:border-[#f97316] focus:ring-2 focus:ring-[#f97316]/20 transition-all shadow-2xs"
                      />
                      <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    </div>
                  </div>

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

                  <div>
                    <label className="block text-xs font-bold text-[#1A1A1A] mb-1.5">
                      Contact Phone
                    </label>
                    <div className="relative">
                      <input
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="e.g. +91 98765 43210"
                        className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-[#ECE0D6] bg-white text-[#111827] focus:outline-none focus:border-[#f97316] focus:ring-2 focus:ring-[#f97316]/20 transition-all shadow-2xs"
                      />
                      <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    </div>
                  </div>

                  {isSuperOrAdmin && (
                    <>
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
                      </div>

                      <div>
                        <FloatingDropdown<string>
                          label="Account Status"
                          options={STATUS_OPTIONS}
                          value={status}
                          onChange={(newStatus) => setStatus(newStatus)}
                          leftIcon={<CheckCircle2 className="w-4 h-4 text-slate-400" />}
                        />
                      </div>
                    </>
                  )}
                </div>
              )}

              {/* ── TAB 4: ORGANIZATION (Only for Admin / Super Admin) ── */}
              {isSuperOrAdmin && activeTab === 'organization' && (
                <div className="space-y-4">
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
                  </div>

                  <div>
                    <FloatingDropdown<string>
                      label="Workplace Timezone"
                      options={TIMEZONE_OPTIONS}
                      value={timezone}
                      onChange={(newTz) => setTimezone(newTz)}
                      leftIcon={<Globe className="w-4 h-4 text-slate-400" />}
                      searchable
                    />
                  </div>

                  <div>
                    <FloatingDropdown<string>
                      label="Industry Vertical"
                      options={INDUSTRY_OPTIONS}
                      value={industry}
                      onChange={(newInd) => setIndustry(newInd)}
                      leftIcon={<Briefcase className="w-4 h-4 text-slate-400" />}
                    />
                  </div>

                  <div>
                    <FloatingDropdown<string>
                      label="Company Size Band"
                      options={COMPANY_SIZE_OPTIONS}
                      value={companySize}
                      onChange={(newSize) => setCompanySize(newSize)}
                      leftIcon={<Users className="w-4 h-4 text-slate-400" />}
                    />
                  </div>
                </div>
              )}

              {/* Form Action Buttons */}
              <div className="pt-4 border-t border-[#ECE0D6] flex items-center justify-between">
                <div>
                  {isSuperOrAdmin && (
                    <button
                      type="button"
                      onClick={handleDelete}
                      disabled={isDeleting}
                      className="px-3.5 py-2 rounded-xl text-xs font-bold text-rose-600 hover:bg-rose-50 border border-rose-200 transition-all cursor-pointer"
                    >
                      {isDeleting ? 'Disabling...' : 'Disable Account'}
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-4 py-2 rounded-xl text-xs font-bold text-[#6B6B6B] hover:bg-slate-100 transition-all cursor-pointer"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={isSaving}
                    style={{ backgroundColor: '#f0512f', color: '#ffffff' }}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold transition-opacity hover:opacity-90 active:scale-[0.98] cursor-pointer shadow-xs"
                  >
                    {isSaving ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-white" />
                        <span style={{ color: '#ffffff' }}>Saving...</span>
                      </>
                    ) : (
                      <>
                        <Save className="w-3.5 h-3.5 text-white" />
                        <span style={{ color: '#ffffff' }}>Save Changes</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

export default EditProfileModal;