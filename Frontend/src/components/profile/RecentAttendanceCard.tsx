import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Calendar, Clock, AlertCircle, ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { apiClient } from '../../lib/apiClient';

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
  const status = entry.status;

  if (entry.isLate) {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800/60">
        Late Arrival
      </span>
    );
  }

  switch (status) {
    case 'present':
    case 'checked_in':
    case 'checked_out':
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60">
          Present
        </span>
      );
    case 'on_leave':
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800/60">
          On Leave
        </span>
      );
    case 'holiday':
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-800/60">
          {entry.holidayName || 'Holiday'}
        </span>
      );
    case 'weekend':
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700">
          Weekend
        </span>
      );
    case 'absent':
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800/60">
          Absent
        </span>
      );
    case 'pending':
    default:
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium bg-slate-50 dark:bg-slate-800 text-slate-500 border border-slate-200 dark:border-slate-700">
          Upcoming
        </span>
      );
  }
};

export const RecentAttendanceCard: React.FC = () => {
  const { data, isLoading } = useQuery<AttendanceSummaryResponse>({
    queryKey: ['attendance', 'summary', 'recent'],
    queryFn: async () => {
      const res = await apiClient.get<AttendanceSummaryResponse>('/attendance/summary');
      return res.data;
    },
    staleTime: 1000 * 60 * 2,
  });

  // Take the past 7 recorded days (excluding future pending days), reversed so newest is at the top
  const pastDays = (data?.dailyBreakdown || [])
    .filter((d) => d.status !== 'pending')
    .slice(-7)
    .reverse();

  return (
    <div className="rounded-2xl bg-white dark:bg-slate-900/90 border border-slate-200/90 dark:border-slate-800 shadow-xs overflow-hidden">
      {/* Header */}
      <div className="p-5 sm:p-6 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-slate-900 dark:text-white tracking-tight">
            Recent Attendance
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Activity breakdown for the last 7 logged days
          </p>
        </div>
        <Link
          to="/dashboard/hrms"
          className="inline-flex items-center gap-1 text-xs font-semibold text-[#ea580c] dark:text-[#ff7a59] hover:underline"
        >
          <span>View Timesheets</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* Body */}
      {isLoading ? (
        <div className="p-5 space-y-3">
          {[...Array(5)].map((_, i) => (
            <div
              key={i}
              className="h-10 rounded-xl bg-slate-100 dark:bg-slate-800/60 animate-pulse"
            />
          ))}
        </div>
      ) : pastDays.length === 0 ? (
        <div className="p-8 text-center flex flex-col items-center justify-center gap-2 text-slate-500 dark:text-slate-400">
          <Calendar className="w-9 h-9 text-slate-300 dark:text-slate-600 mb-1" />
          <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
            No attendance records logged this month
          </p>
          <p className="text-[11px] text-slate-500">
            Your daily check-ins and hours worked will appear here automatically.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-100 dark:border-slate-800 bg-slate-50/75 dark:bg-slate-800/40 text-slate-600 dark:text-slate-400 font-semibold">
                <th className="py-2.5 px-5">Date</th>
                <th className="py-2.5 px-4">Status</th>
                <th className="py-2.5 px-4 text-right">Hours Logged</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
              {pastDays.map((entry) => {
                const { formatted, isToday } = formatEntryDate(entry.date);
                return (
                  <tr
                    key={entry.date}
                    className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors"
                  >
                    <td className="py-3 px-5 font-medium text-slate-800 dark:text-slate-200 flex items-center gap-2">
                      <span>{formatted}</span>
                      {isToday && (
                        <span className="px-1.5 py-0.2 rounded text-[10px] font-bold bg-[#f0512f]/10 text-[#ea580c] dark:text-[#ff7a59]">
                          Today
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4">{getStatusBadge(entry)}</td>
                    <td className="py-3 px-4 text-right font-mono font-medium text-slate-700 dark:text-slate-300">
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
  );
};
