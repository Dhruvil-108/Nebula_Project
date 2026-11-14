import React, { useState, useEffect } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Clock,
  LogIn,
  LogOut,
  Coffee,
  Play,
  Loader2,
} from 'lucide-react';
import { toast } from 'react-toastify';
import { apiClient } from '../../lib/apiClient';

export interface AttendanceWidgetProps {
  todayStatus: 'checked_in' | 'checked_out' | 'on_break' | 'not_checked_in';
  todayCheckIn: string | null;
  todayCheckOut: string | null;
  todayWorkedMinutes: number;
  todayIsLate?: boolean;
}

const formatTime = (iso: string | null): string => {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '—';
  }
};

const formatDuration = (minutes: number): string => {
  if (!minutes || minutes <= 0) return '0h 0m';
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${h}h ${m}m`;
};

export const AttendanceWidget: React.FC<AttendanceWidgetProps> = ({
  todayStatus = 'not_checked_in',
  todayCheckIn,
  todayCheckOut,
  todayWorkedMinutes = 0,
}) => {
  const queryClient = useQueryClient();

  // Live timer for active check-in
  const [elapsedMinutes, setElapsedMinutes] = useState(todayWorkedMinutes);

  useEffect(() => {
    setElapsedMinutes(todayWorkedMinutes);
  }, [todayWorkedMinutes]);

  useEffect(() => {
    if (todayStatus !== 'checked_in' || !todayCheckIn) return;

    const interval = setInterval(() => {
      const checkInDate = new Date(todayCheckIn);
      const now = new Date();
      const diffMs = now.getTime() - checkInDate.getTime();
      const diffMins = Math.max(0, Math.floor(diffMs / (1000 * 60)));
      setElapsedMinutes(diffMins);
    }, 60000);

    return () => clearInterval(interval);
  }, [todayStatus, todayCheckIn]);

  // Action mutations
  const actionMutation = useMutation({
    mutationFn: async (action: 'check-in' | 'check-out' | 'break-in' | 'break-out') => {
      const { data } = await apiClient.post(`/attendance/${action}`);
      return data;
    },
    onSuccess: (data, action) => {
      const msg =
        action === 'check-in'
          ? 'Checked in successfully! Have a productive day.'
          : action === 'check-out'
          ? 'Checked out successfully. Have a great evening!'
          : 'Attendance state updated.';
      toast.success(data?.message || msg);
      queryClient.invalidateQueries({ queryKey: ['profile', 'me'] });
      queryClient.invalidateQueries({ queryKey: ['attendance'] });
      queryClient.invalidateQueries({ queryKey: ['hrms', 'attendance'] });
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.error || 'Attendance action failed. Please try again.');
    },
  });

  const isPending = actionMutation.isPending;

  const isCheckedIn = todayStatus === 'checked_in';
  const isOnBreak = todayStatus === 'on_break';
  const isCheckedOut = todayStatus === 'checked_out';

  const checkInFormatted = formatTime(todayCheckIn);
  const checkOutFormatted = formatTime(todayCheckOut);
  const workedDurationFormatted = formatDuration(elapsedMinutes);

  return (
    <div className="rounded-2xl bg-white border border-slate-200/90 shadow-xs overflow-hidden">
      {/* Card Header */}
      <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-orange-50 border border-orange-200/60 flex items-center justify-center text-[#ea580c]">
            <Clock className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
              Today's Attendance
            </h3>
          </div>
        </div>

        {/* Live Status Badge */}
        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
            isCheckedIn
              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
              : isOnBreak
              ? 'bg-amber-50 text-amber-700 border-amber-200'
              : isCheckedOut
              ? 'bg-slate-100 text-slate-700 border-slate-200'
              : 'bg-slate-100 text-slate-600 border-slate-200'
          }`}
        >
          <span
            className={`w-1.5 h-1.5 rounded-full ${
              isCheckedIn
                ? 'bg-emerald-500 animate-pulse'
                : isOnBreak
                ? 'bg-amber-500 animate-pulse'
                : 'bg-slate-400'
            }`}
          />
          {isCheckedIn
            ? 'Active'
            : isOnBreak
            ? 'On Break'
            : isCheckedOut
            ? 'Checked Out'
            : 'Not Checked In'}
        </span>
      </div>

      {/* Metrics Row */}
      <div className="p-4 sm:p-5 space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 text-center">
            <span className="text-[11px] font-medium text-slate-500 block">Check In</span>
            <span className="text-xs font-bold font-mono text-slate-800 mt-0.5 block">
              {checkInFormatted}
            </span>
          </div>
          <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 text-center">
            <span className="text-[11px] font-medium text-slate-500 block">Check Out</span>
            <span className="text-xs font-bold font-mono text-slate-800 mt-0.5 block">
              {checkOutFormatted}
            </span>
          </div>
        </div>

        <div className="flex items-center justify-between p-2.5 rounded-xl bg-orange-50/60 border border-orange-100">
          <span className="text-xs font-semibold text-slate-600 flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-[#ea580c]" />
            Time Logged Today
          </span>
          <span className="text-sm font-bold font-mono text-[#ea580c]">
            {workedDurationFormatted}
          </span>
        </div>

        {/* Primary Action Button */}
        <div className="pt-2">
          {isCheckedIn ? (
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => actionMutation.mutate('break-in')}
                disabled={isPending}
                style={{ backgroundColor: '#f59e0b', color: '#ffffff' }}
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl font-bold text-xs hover:opacity-90 active:scale-[0.98] transition-all disabled:opacity-50 cursor-pointer shadow-xs"
              >
                {isPending ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-white" />
                ) : (
                  <Coffee className="w-3.5 h-3.5 text-white" />
                )}
                <span style={{ color: '#ffffff' }}>Take Break</span>
              </button>
              <button
                type="button"
                onClick={() => actionMutation.mutate('check-out')}
                disabled={isPending}
                style={{ backgroundColor: '#ef4444', color: '#ffffff' }}
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl font-bold text-xs hover:opacity-90 active:scale-[0.98] transition-all disabled:opacity-50 cursor-pointer shadow-xs"
              >
                {isPending ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-white" />
                ) : (
                  <LogOut className="w-3.5 h-3.5 text-white" />
                )}
                <span style={{ color: '#ffffff' }}>Check Out</span>
              </button>
            </div>
          ) : isOnBreak ? (
            <button
              type="button"
              onClick={() => actionMutation.mutate('break-out')}
              disabled={isPending}
              style={{ backgroundColor: '#10b981', color: '#ffffff' }}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs hover:opacity-90 active:scale-[0.98] transition-all disabled:opacity-50 cursor-pointer shadow-xs"
            >
              {isPending ? (
                <Loader2 className="w-4 h-4 animate-spin text-white" />
              ) : (
                <Play className="w-4 h-4 text-white" />
              )}
              <span style={{ color: '#ffffff' }}>Resume Work</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => actionMutation.mutate('check-in')}
              disabled={isPending || isCheckedOut}
              style={{
                backgroundColor: isCheckedOut ? '#94a3b8' : '#f0512f',
                color: '#ffffff',
              }}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs hover:opacity-90 active:scale-[0.98] transition-all disabled:opacity-50 cursor-pointer shadow-xs"
            >
              {isPending ? (
                <Loader2 className="w-4 h-4 animate-spin text-white" />
              ) : (
                <LogIn className="w-4 h-4 text-white" />
              )}
              <span style={{ color: '#ffffff' }}>
                {isCheckedOut ? 'Shift Completed' : 'Check In Now'}
              </span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
