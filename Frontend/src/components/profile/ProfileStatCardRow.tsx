import React from 'react';
import { motion } from 'framer-motion';
import {
  CalendarCheck,
  Clock,
  TrendingUp,
  AlertTriangle,
} from 'lucide-react';

interface ProfileStatCardRowProps {
  daysPresent: number;
  workedHoursThisMonth: number;
  allTimeDaysPresent: number;
  lateArrivalsThisMonth: number;
  isLoading?: boolean;
}

export const ProfileStatCardRow: React.FC<ProfileStatCardRowProps> = ({
  daysPresent = 0,
  workedHoursThisMonth = 0,
  allTimeDaysPresent = 0,
  lateArrivalsThisMonth = 0,
  isLoading = false,
}) => {
  const cards = [
    {
      label: 'Days Present',
      value: `${daysPresent ?? 0}`,
      sub: 'Current month attendance',
      icon: <CalendarCheck className="w-4 h-4 text-emerald-600" />,
      bgIcon: 'bg-emerald-50 border border-emerald-200/80',
      badge: 'Active Roster',
      badgeColor: 'text-emerald-700 bg-emerald-50 border border-emerald-200/80',
    },
    {
      label: 'Hours Worked',
      value: `${workedHoursThisMonth ?? 0}h`,
      sub: 'Logged this month',
      icon: <Clock className="w-4 h-4 text-sky-600" />,
      bgIcon: 'bg-sky-50 border border-sky-200/80',
      badge: 'Productivity',
      badgeColor: 'text-sky-700 bg-sky-50 border border-sky-200/80',
    },
    {
      label: 'All-Time Days',
      value: `${allTimeDaysPresent ?? 0}`,
      sub: 'Total cumulative logged',
      icon: <TrendingUp className="w-4 h-4 text-[#ea580c]" />,
      bgIcon: 'bg-orange-50 border border-orange-200/80',
      badge: 'Tenure',
      badgeColor: 'text-[#ea580c] bg-orange-50 border border-orange-200/80',
    },
    {
      label: 'Late Arrivals',
      value: `${lateArrivalsThisMonth ?? 0}`,
      sub: lateArrivalsThisMonth > 0 ? 'Infractions this month' : 'No late arrivals',
      icon: <AlertTriangle className="w-4 h-4 text-amber-600" />,
      bgIcon: 'bg-amber-50 border border-amber-200/80',
      badge: lateArrivalsThisMonth > 0 ? 'Punctuality Flag' : 'Zero Infractions',
      badgeColor:
        lateArrivalsThisMonth > 0
          ? 'text-amber-700 bg-amber-50 border border-amber-200/80'
          : 'text-emerald-700 bg-emerald-50 border border-emerald-200/80',
    },
  ];

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[...Array(4)].map((_, i) => (
          <div
            key={i}
            className="p-5 rounded-2xl bg-white border border-slate-200/90 animate-pulse space-y-3 shadow-xs"
          >
            <div className="flex items-center justify-between">
              <div className="w-9 h-9 rounded-xl bg-slate-100" />
              <div className="w-16 h-4 rounded-full bg-slate-100" />
            </div>
            <div className="w-20 h-8 rounded bg-slate-100" />
            <div className="w-28 h-3 rounded bg-slate-100" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {cards.map((card, idx) => (
        <motion.div
          key={card.label}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: idx * 0.05, duration: 0.3 }}
          className="p-5 rounded-2xl bg-white border border-slate-200/90 hover:border-slate-300 shadow-xs transition-all flex flex-col justify-between min-h-[135px]"
        >
          {/* Header row: Icon & Badge */}
          <div className="flex items-center justify-between mb-3">
            <div className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 ${card.bgIcon}`}>
              {card.icon}
            </div>
            <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${card.badgeColor}`}>
              {card.badge}
            </span>
          </div>

          {/* Value and Label hierarchy */}
          <div>
            <div className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight font-mono leading-none mb-2">
              {card.value}
            </div>
            <div>
              <p className="text-xs font-bold text-slate-700 tracking-tight">
                {card.label}
              </p>
              <p className="text-[11px] font-medium text-slate-400 mt-0.5">
                {card.sub}
              </p>
            </div>
          </div>
        </motion.div>
      ))}
    </div>
  );
};
