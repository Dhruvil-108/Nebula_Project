import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import {
  Bell,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Zap,
  Sparkles,
  LifeBuoy,
  Calendar,
  CheckCheck,
  RefreshCw,
  ExternalLink,
} from 'lucide-react';
import {
  useCrmNotifications,
  useMarkNotificationRead,
  useMarkAllNotificationsRead,
  useScanEscalations,
} from '../../hooks/useCrm';
import { CrmNotification, CrmNotificationType } from '../../types/crm';

export const CrmNotificationBell: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const navigate = useNavigate();

  const { data, isLoading } = useCrmNotifications({ limit: 20 });
  const markReadMutation = useMarkNotificationRead();
  const markAllReadMutation = useMarkAllNotificationsRead();
  const scanEscalationsMutation = useScanEscalations();

  const notifications = data?.notifications || [];
  const unreadCount = data?.unreadCount || 0;

  const getNotificationIcon = (type: CrmNotificationType) => {
    switch (type) {
      case 'escalation':
      case 'sla_warning':
        return <AlertTriangle className="h-4 w-4 text-red-500" />;
      case 'workflow':
        return <Zap className="h-4 w-4 text-purple-500" />;
      case 'deal_won':
        return <Sparkles className="h-4 w-4 text-emerald-500" />;
      case 'ticket_assigned':
        return <LifeBuoy className="h-4 w-4 text-blue-500" />;
      case 'task_due':
        return <Calendar className="h-4 w-4 text-amber-500" />;
      default:
        return <Clock className="h-4 w-4 text-[#f97316]" />;
    }
  };

  const formatTimeAgo = (dateStr: string) => {
    const diffMs = Date.now() - new Date(dateStr).getTime();
    const diffMins = Math.floor(diffMs / 60000);
    if (diffMins < 1) return 'just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours}h ago`;
    const diffDays = Math.floor(diffHours / 24);
    return `${diffDays}d ago`;
  };

  const handleNotificationClick = (notif: CrmNotification) => {
    if (!notif.isRead) {
      markReadMutation.mutate(notif._id);
    }
    if (notif.linkUrl) {
      setIsOpen(false);
      navigate(notif.linkUrl);
    } else if (notif.entityType === 'ticket') {
      setIsOpen(false);
      navigate('/dashboard/crm/tickets');
    } else if (notif.entityType === 'company') {
      setIsOpen(false);
      navigate(`/dashboard/crm/companies/${notif.entityId}/360`);
    } else if (notif.entityType === 'deal') {
      setIsOpen(false);
      navigate('/dashboard/crm/deals');
    }
  };

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen((prev) => !prev)}
        className="relative flex h-8 w-8 items-center justify-center rounded-lg text-[#7C756D] transition-colors hover:bg-[#fff7ed] hover:text-[#1A1A1A] focus-visible:outline-none"
        aria-label={`Notifications ${unreadCount > 0 ? `(${unreadCount} unread)` : ''}`}
      >
        <Bell className="h-4 w-4" />
        {unreadCount > 0 && (
          <motion.span
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            className="absolute -top-0.5 -right-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#f97316] px-1 text-[10px] font-bold text-white shadow-sm ring-2 ring-white"
          >
            {unreadCount > 9 ? '9+' : unreadCount}
          </motion.span>
        )}
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.96 }}
            transition={{ duration: 0.15, ease: [0.16, 1, 0.3, 1] }}
            className="absolute right-0 mt-2 w-88 max-w-[calc(100vw-24px)] overflow-hidden rounded-2xl border border-[#ECE0D6] bg-white shadow-xl z-50"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-[#ECE0D6] px-4 py-3 bg-[#FAF6F0]">
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold text-[#1A1A1A]">CRM Notifications</span>
                {unreadCount > 0 ? (
                  <span className="rounded-full bg-[#f97316]/10 px-2 py-0.5 text-xs font-semibold text-[#ea580c]">
                    {unreadCount} new
                  </span>
                ) : (
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-[#7C756D]">
                    All caught up
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => scanEscalationsMutation.mutate()}
                  disabled={scanEscalationsMutation.isPending}
                  title="Run SLA & Overdue escalation scan"
                  className="rounded-lg p-1 text-[#7C756D] hover:bg-white hover:text-[#1A1A1A] transition-colors"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${scanEscalationsMutation.isPending ? 'animate-spin text-[#f97316]' : ''}`} />
                </button>
                {unreadCount > 0 && (
                  <button
                    onClick={() => markAllReadMutation.mutate()}
                    disabled={markAllReadMutation.isPending}
                    className="flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-[#f97316] hover:bg-white transition-colors"
                  >
                    <CheckCheck className="h-3.5 w-3.5" />
                    <span>Mark all read</span>
                  </button>
                )}
              </div>
            </div>

            {/* Notifications List */}
            <div className="max-h-96 overflow-y-auto divide-y divide-[#ECE0D6]/60">
              {isLoading ? (
                <div className="flex h-36 items-center justify-center">
                  <div className="h-5 w-5 animate-spin rounded-full border-2 border-[#f97316] border-t-transparent" />
                </div>
              ) : notifications.length === 0 ? (
                <div className="p-8 text-center">
                  <div className="mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-xl bg-[#FAF6F0] text-[#f97316]">
                    <Sparkles className="h-5 w-5" />
                  </div>
                  <p className="text-xs font-semibold text-[#1A1A1A]">No notifications yet</p>
                  <p className="text-[11px] text-[#7C756D] mt-0.5">Workflow actions and SLA alerts will appear here</p>
                </div>
              ) : (
                notifications.map((notif) => (
                  <div
                    key={notif._id}
                    onClick={() => handleNotificationClick(notif)}
                    className={`group flex items-start gap-3 p-3.5 transition-colors cursor-pointer ${
                      notif.isRead ? 'bg-white hover:bg-[#FAF6F0]/60' : 'bg-[#FFF9F3] hover:bg-[#FFF4E8]'
                    }`}
                  >
                    <div className="mt-0.5 flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-lg bg-white border border-[#ECE0D6] shadow-xs">
                      {getNotificationIcon(notif.type)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-1">
                        <p className={`text-xs truncate ${notif.isRead ? 'font-medium text-[#1A1A1A]' : 'font-semibold text-[#1A1A1A]'}`}>
                          {notif.title}
                        </p>
                        <span className="text-[10px] text-[#A8A199] whitespace-nowrap">
                          {formatTimeAgo(notif.createdAt)}
                        </span>
                      </div>
                      <p className="text-xs text-[#7C756D] line-clamp-2 mt-0.5">
                        {notif.message}
                      </p>
                      {notif.linkUrl && (
                        <div className="mt-1 flex items-center gap-1 text-[11px] font-medium text-[#f97316] group-hover:underline">
                          <span>View record</span>
                          <ExternalLink className="h-3 w-3" />
                        </div>
                      )}
                    </div>
                    {!notif.isRead && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          markReadMutation.mutate(notif._id);
                        }}
                        title="Mark as read"
                        className="opacity-0 group-hover:opacity-100 p-1 text-[#A8A199] hover:text-[#1A1A1A] transition-opacity"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>

            {/* Footer */}
            <div className="border-t border-[#ECE0D6] bg-[#FAF6F0] p-2 text-center">
              <span className="text-[11px] text-[#7C756D]">
                Auto-updated in real-time · Nebula SLA Escalation Active
              </span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
