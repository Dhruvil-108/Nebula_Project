import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Sparkles,
  Flame,
  CheckCircle2,
  Clock,
  AlertTriangle,
  UserPlus,
  TrendingUp,
  X,
  RefreshCw,
  ChevronRight,
  ChevronDown,
} from 'lucide-react';
import { useDailyBriefing, useSubmitInsightFeedback } from '../../hooks/useCrm';
import { AiSuggestionBadge } from './AiSuggestionBadge';

interface DailyBriefingWidgetProps {
  onDealClick?: (dealId: string) => void;
  onLeadClick?: (leadId: string) => void;
  onTaskClick?: (taskId: string) => void;
}

export const DailyBriefingWidget: React.FC<DailyBriefingWidgetProps> = ({
  onDealClick,
  onLeadClick,
  onTaskClick,
}) => {
  const { data: briefing, isLoading, refetch, isFetching } = useDailyBriefing();
  const feedbackMutation = useSubmitInsightFeedback();
  const [isDismissed, setIsDismissed] = useState(false);
  const [isExpanded, setIsExpanded] = useState(true);

  if (isDismissed || (!isLoading && !briefing)) {
    return null;
  }

  const handleFeedback = (action: 'accepted' | 'dismissed') => {
    if (briefing?.insightId) {
      feedbackMutation.mutate({
        id: briefing.insightId,
        feedback: { action },
      });
    }
    if (action === 'dismissed') {
      setIsDismissed(true);
    }
  };

  return (
    <div className="relative rounded-2xl border border-orange-200/90 bg-gradient-to-r from-orange-50/80 via-amber-50/50 to-white p-5 shadow-xs transition-all">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-orange-100">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-orange-600 text-white text-xs font-bold shadow-2xs tracking-wide">
            <Sparkles className="w-3.5 h-3.5 text-orange-200" />
            AI Daily Briefing
          </span>
          <span className="text-xs font-semibold text-slate-800">
            {briefing?.greeting || 'Daily Sales Velocity Agenda'}
          </span>
          {briefing?.isRulesFallback && (
            <span className="text-[10px] text-slate-500 bg-white border border-slate-200 px-2 py-0.5 rounded-md font-mono">
              Rules Engine
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 self-end sm:self-auto">
          <button
            type="button"
            onClick={() => refetch()}
            disabled={isFetching}
            className="p-1.5 text-slate-500 hover:text-orange-600 hover:bg-orange-100/50 rounded-lg transition-colors"
            title="Refresh AI briefing"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isFetching ? 'animate-spin' : ''}`} />
          </button>
          <button
            type="button"
            onClick={() => setIsExpanded(!isExpanded)}
            className="p-1.5 text-slate-500 hover:text-slate-800 hover:bg-orange-100/50 rounded-lg transition-colors"
            title={isExpanded ? 'Collapse widget' : 'Expand widget'}
          >
            {isExpanded ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            onClick={() => handleFeedback('dismissed')}
            className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-orange-100/50 rounded-lg transition-colors"
            title="Dismiss briefing"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {isLoading ? (
        <div className="py-6 space-y-3 animate-pulse">
          <div className="h-4 bg-orange-100 rounded-md w-3/4" />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="h-20 bg-orange-100/70 rounded-xl" />
            <div className="h-20 bg-orange-100/70 rounded-xl" />
            <div className="h-20 bg-orange-100/70 rounded-xl" />
          </div>
        </div>
      ) : (
        <AnimatePresence>
          {isExpanded && briefing && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.25 }}
              className="mt-4 space-y-4"
            >
              {/* Motivational quote & momentum banner */}
              <div className="flex items-start gap-2.5 p-3 rounded-xl bg-white/80 border border-orange-100 text-xs">
                <Flame className="w-4 h-4 text-orange-500 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-slate-800">{briefing.dailyMomentum}</p>
                  <p className="text-slate-500 italic mt-0.5">"{briefing.motivationalQuote}"</p>
                </div>
              </div>

              {/* 3 Columns: Focus Priorities, Deals to Watch, Inbound Leads */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                {/* Column 1: Focus Priorities & Tasks */}
                <div className="rounded-xl border border-orange-100 bg-white/70 p-3 space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Focus Tasks Today</span>
                    <span className="ml-auto text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                      {briefing.urgentTasks?.length || 0}
                    </span>
                  </div>
                  {briefing.urgentTasks && briefing.urgentTasks.length > 0 ? (
                    <div className="space-y-1.5">
                      {briefing.urgentTasks.map((task, i) => (
                        <div
                          key={task.id || i}
                          onClick={() => task.id && onTaskClick?.(task.id)}
                          className="p-2 rounded-lg bg-orange-50/40 hover:bg-orange-100/50 transition-colors text-xs cursor-pointer border border-orange-100/50"
                        >
                          <p className="font-medium text-slate-800 line-clamp-1">{task.title}</p>
                          <div className="flex items-center gap-2 mt-1 text-[10px] text-slate-500">
                            <span className="capitalize text-orange-600 font-semibold">{task.priority}</span>
                            <span>·</span>
                            <span>Due {task.due}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-500 italic py-2">All scheduled tasks completed.</p>
                  )}
                </div>

                {/* Column 2: Deals to Watch */}
                <div className="rounded-xl border border-orange-100 bg-white/70 p-3 space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
                    <span>Deals Requiring Attention</span>
                    <span className="ml-auto text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-800">
                      {briefing.dealsToWatch?.length || 0}
                    </span>
                  </div>
                  {briefing.dealsToWatch && briefing.dealsToWatch.length > 0 ? (
                    <div className="space-y-1.5">
                      {briefing.dealsToWatch.map((deal, i) => (
                        <div
                          key={deal.id || i}
                          onClick={() => deal.id && onDealClick?.(deal.id)}
                          className="p-2 rounded-lg bg-amber-50/40 hover:bg-amber-100/50 transition-colors text-xs cursor-pointer border border-amber-100/50"
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="font-medium text-slate-800 truncate">{deal.name}</span>
                            {deal.amount && (
                              <span className="font-mono font-bold text-orange-600 text-[11px]">
                                ${deal.amount.toLocaleString()}
                              </span>
                            )}
                          </div>
                          <p className="text-[10px] text-slate-500 line-clamp-1 mt-0.5">{deal.issue}</p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-500 italic py-2">No stalled or high-risk deals.</p>
                  )}
                </div>

                {/* Column 3: Inbound Prospects */}
                <div className="rounded-xl border border-orange-100 bg-white/70 p-3 space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                    <UserPlus className="w-3.5 h-3.5 text-blue-600" />
                    <span>Inbound Leads to Contact</span>
                    <span className="ml-auto text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-blue-100 text-blue-800">
                      {briefing.leadsToContact?.length || 0}
                    </span>
                  </div>
                  {briefing.leadsToContact && briefing.leadsToContact.length > 0 ? (
                    <div className="space-y-1.5">
                      {briefing.leadsToContact.map((lead, i) => (
                        <div
                          key={lead.id || i}
                          onClick={() => lead.id && onLeadClick?.(lead.id)}
                          className="p-2 rounded-lg bg-blue-50/30 hover:bg-blue-100/40 transition-colors text-xs cursor-pointer border border-blue-100/50"
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="font-medium text-slate-800 truncate">{lead.name}</span>
                            <span className="text-[10px] text-blue-700 bg-blue-100/60 px-1.5 rounded-sm capitalize">
                              {lead.source}
                            </span>
                          </div>
                          <p className="text-[10px] text-slate-500 mt-0.5 truncate">{lead.company}</p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-500 italic py-2">No uncontacted inbound prospects.</p>
                  )}
                </div>
              </div>

              {/* Accept & Action Feedback Controls */}
              <div className="flex items-center justify-between pt-2 border-t border-orange-100 text-xs">
                <span className="text-slate-500">
                  <span className="font-semibold text-slate-700">Why this plan: </span>
                  {briefing.whyExplanation}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleFeedback('accepted')}
                    className="inline-flex items-center gap-1 px-3 py-1 rounded-lg text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700 shadow-2xs transition-colors"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Accept Agenda
                  </button>
                  <button
                    type="button"
                    onClick={() => handleFeedback('dismissed')}
                    className="px-2.5 py-1 rounded-lg text-xs font-medium text-slate-500 hover:text-slate-800 hover:bg-orange-100/50 transition-colors"
                  >
                    Dismiss
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      )}
    </div>
  );
};

