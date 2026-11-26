import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { AlertCircle, RotateCcw, Home, Pencil, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import { apiClient } from '../lib/apiClient';
import { updateProfile, deleteProfile, type EmployeeDossier } from '../lib/profileApi';
import type { Role } from '../types/user';

import { ProfileIdentityCard } from '../components/profile/ProfileIdentityCard';
import { AttendanceWidget } from '../components/profile/AttendanceWidget';
import { ProfileStatCardRow } from '../components/profile/ProfileStatCardRow';
import { ProfileTabbedHub } from '../components/profile/ProfileTabbedHub';
import { SecurityCard } from '../components/profile/SecurityCard';
import { QuickActionsCard } from '../components/profile/QuickActionsCard';
import EditProfileModal from '../components/profile/EditProfileModal';

// ─────────────────────────────────────────────────────────
// Profile Data Contract
// ─────────────────────────────────────────────────────────

export interface ProfileData {
  user: {
    id: string;
    fullName: string;
    email: string;
    phone?: string;
    role: Role;
    status: string;
    joinedAt: string;
    lastLoginAt: string | null;
  };
  organization: {
    id: string;
    name: string;
    timezone: string;
    shiftStartTime: string;
    industry: string | null;
    companySize: string | null;
  };
  attendance: {
    todayStatus: 'checked_in' | 'checked_out' | 'on_break' | 'not_checked_in';
    todayCheckIn: string | null;
    todayCheckOut: string | null;
    todayWorkedMinutes: number;
    todayIsLate: boolean;
    daysPresent: number;
    workedHoursThisMonth: number;
    lateArrivalsThisMonth: number;
    allTimeDaysPresent: number;
  };
  employee?: EmployeeDossier | null;
}

// ─────────────────────────────────────────────────────────
// Skeleton Loader
// ─────────────────────────────────────────────────────────

const ProfileSkeleton: React.FC = () => (
  <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6 animate-pulse">
    <div className="h-10 w-64 rounded-xl bg-slate-200" />
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-4 space-y-6">
        <div className="h-96 rounded-2xl bg-white border border-slate-200" />
        <div className="h-64 rounded-2xl bg-white border border-slate-200" />
      </div>
      <div className="lg:col-span-8 space-y-6">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-24 rounded-2xl bg-white border border-slate-200" />
          ))}
        </div>
        <div className="h-96 rounded-2xl bg-white border border-slate-200" />
        <div className="h-48 rounded-2xl bg-white border border-slate-200" />
      </div>
    </div>
  </div>
);

// ─────────────────────────────────────────────────────────
// Main Component
// ─────────────────────────────────────────────────────────

export const ProfilePage: React.FC = () => {
  const queryClient = useQueryClient();
  const [editOpen, setEditOpen] = useState(false);

  const {
    data: profile,
    isLoading,
    isError,
    refetch,
  } = useQuery<ProfileData>({
    queryKey: ['profile', 'me'],
    queryFn: async () => {
      const res = await apiClient.get<ProfileData>('/users/me/profile');
      return res.data;
    },
    staleTime: 1000 * 60 * 2,
  });

  const updateMutation = useMutation({
    mutationFn: updateProfile,
    onSuccess: () => {
      toast.success('Profile details successfully updated.');
      queryClient.invalidateQueries({ queryKey: ['profile', 'me'] });
      setEditOpen(false);
    },
    onError: (err: any) => {
      const msg = err?.response?.data?.error || err?.message || 'Failed to update profile.';
      toast.error(msg);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: deleteProfile,
    onSuccess: () => {
      toast.info('Profile deleted. Logging out...');
      window.location.href = '/login';
    },
    onError: (err: any) => {
      const msg = err?.response?.data?.error || err?.message || 'Failed to delete profile.';
      toast.error(msg);
    },
  });

  if (isLoading) {
    return <ProfileSkeleton />;
  }

  if (isError || !profile) {
    return (
      <div className="max-w-xl mx-auto min-h-[60vh] flex flex-col items-center justify-center p-6 text-center">
        <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 border border-rose-200 flex items-center justify-center mb-4">
          <AlertCircle className="w-6 h-6" />
        </div>
        <h2 className="text-lg font-bold text-slate-900">
          Unable to Load Profile
        </h2>
        <p className="text-xs text-slate-500 mt-1 max-w-sm">
          We encountered an issue retrieving your workspace profile details. Please try refreshing.
        </p>
        <div className="flex items-center gap-3 mt-6">
          <button
            type="button"
            onClick={() => refetch()}
            style={{ backgroundColor: '#f0512f', color: '#ffffff' }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-opacity hover:opacity-90 cursor-pointer shadow-xs"
          >
            <RotateCcw className="w-3.5 h-3.5 text-white" />
            <span style={{ color: '#ffffff' }}>Try Again</span>
          </button>
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors"
          >
            <Home className="w-3.5 h-3.5 text-slate-500" />
            <span>Dashboard</span>
          </Link>
        </div>
      </div>
    );
  }

  const { user, organization, attendance } = profile;

  return (
    <div className="profile-page max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* ── Top Header Bar (Matching CRM & Expense pages) ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">
              My Profile
            </h1>
            <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-bold bg-orange-50 text-[#ea580c] border border-orange-200">
              {organization.name}
            </span>
          </div>
          <p className="text-xs text-slate-500">
            Personal workspace credentials, daily attendance logging, and tenant permissions
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setEditOpen(true)}
            style={{ backgroundColor: '#f0512f', color: '#ffffff' }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold hover:opacity-90 active:scale-[0.98] transition-all cursor-pointer shadow-xs"
          >
            <Pencil className="w-3.5 h-3.5 text-white" />
            <span style={{ color: '#ffffff' }}>Edit Profile</span>
          </button>
        </div>
      </div>

      {/* ── Asymmetric 2-Column Grid (35% Left Sidebar / 65% Main Hub) ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column (~35%) */}
        <div className="lg:col-span-4 space-y-6">
          {/* 1. Identity & Personal Info Card */}
          <ProfileIdentityCard
            user={user}
            organization={organization}
            onEdit={() => setEditOpen(true)}
          />

          {/* 2. Today's Attendance Time Clock */}
          <AttendanceWidget
            todayStatus={attendance?.todayStatus ?? 'not_checked_in'}
            todayCheckIn={attendance?.todayCheckIn ?? null}
            todayCheckOut={attendance?.todayCheckOut ?? null}
            todayWorkedMinutes={attendance?.todayWorkedMinutes ?? 0}
          />

          {/* 3. Security & Active Session */}
          <SecurityCard lastLoginAt={user.lastLoginAt} />
        </div>

        {/* Right Column (~65%) */}
        <div className="lg:col-span-8 space-y-6">
          {/* 1. KPI Metric Strip */}
          <ProfileStatCardRow
            daysPresent={attendance?.daysPresent ?? 0}
            workedHoursThisMonth={attendance?.workedHoursThisMonth ?? 0}
            allTimeDaysPresent={attendance?.allTimeDaysPresent ?? 0}
            lateArrivalsThisMonth={attendance?.lateArrivalsThisMonth ?? 0}
          />

          {/* 2. Interactive Tabbed Hub (Personal & Statutory / Bank / Timeline / Attendance / Permissions) */}
          <ProfileTabbedHub
            user={user}
            organization={organization}
            employee={profile.employee}
            onEdit={() => setEditOpen(true)}
          />

          {/* 3. Quick Action Launchpad */}
          <QuickActionsCard role={user.role} />
        </div>
      </div>

      {/* ── Edit Profile Modal ── */}
      <EditProfileModal
        isOpen={editOpen}
        onClose={() => setEditOpen(false)}
        user={user}
        organization={organization}
        employee={profile.employee}
        isSaving={updateMutation.isPending}
        onSave={(payload) => updateMutation.mutate(payload)}
        isDeleting={deleteMutation.isPending}
        onDelete={() => deleteMutation.mutate()}
      />
    </div>
  );
};

export default ProfilePage;
