import React, { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  Kanban,
  Layers,
  Sparkles,
  Building2,
  CalendarDays,
  Percent,
  Handshake,
  AlertCircle,
  FileText,
  Mail,
  ShieldAlert,
  ArrowRight,
  TrendingUp,
  Clock,
} from 'lucide-react';
import { KanbanBoard } from '../../components/crm/KanbanBoard';
import {
  usePipeline,
  usePipelines,
  useDeal,
  useDealAiRisk,
  useNextBestAction,
  useSubmitInsightFeedback,
} from '../../hooks/useCrm';
import { FloatingDropdown } from '../../components/ui/FloatingDropdown';
import { Drawer } from '../../components/crm/Drawer';
import { StagePill } from '../../components/crm/StagePill';
import { InfoTile } from '../../components/crm/InfoTile';
import { ActivityTimeline } from '../../components/crm/ActivityTimeline';
import { DailyBriefingWidget } from '../../components/crm/DailyBriefingWidget';
import { AskCrmSearchBar } from '../../components/crm/AskCrmSearchBar';
import { AiSuggestionBadge } from '../../components/crm/AiSuggestionBadge';
import { MeetingNotesAiModal } from '../../components/crm/MeetingNotesAiModal';
import { EmailAssistModal } from '../../components/crm/EmailAssistModal';
import type { Deal } from '../../types/crm';

export const PipelinePage: React.FC = () => {
  const { data: pipelines } = usePipelines();
  const [selectedPipelineId, setSelectedPipelineId] = useState<string>('');
  const [selectedDealId, setSelectedDealId] = useState<string | null>(null);

  // AI Modal States
  const [isMeetingNotesOpen, setIsMeetingNotesOpen] = useState(false);
  const [isEmailAssistOpen, setIsEmailAssistOpen] = useState(false);

  // Active pipeline id defaults to the default pipeline or first in list
  const activePipelineId = useMemo(() => {
    if (selectedPipelineId) return selectedPipelineId;
    if (pipelines && pipelines.length > 0) {
      const def = pipelines.find((p) => p.isDefault);
      return def ? def._id : pipelines[0]._id;
    }
    return '';
  }, [selectedPipelineId, pipelines]);

  const { data: pipelineData, isLoading } = usePipeline(activePipelineId || undefined);
  const { data: dealDetail, isLoading: dealLoading } = useDeal(selectedDealId);

  // AI Intelligence for selected deal
  const { data: dealAiRisk, isLoading: aiLoading } = useDealAiRisk(selectedDealId);
  const { data: nbaData, isLoading: nbaLoading } = useNextBestAction('deal', selectedDealId);
  const feedbackMutation = useSubmitInsightFeedback();

  // Calculate open pipeline value and weighted value
  const { totalValue, totalWeighted } = useMemo(() => {
    if (!pipelineData?.columns) return { totalValue: 0, totalWeighted: 0 };
    const all = Object.entries(pipelineData.columns)
      .filter(([stageKey]) => stageKey !== 'won' && stageKey !== 'lost')
      .flatMap(([_, deals]) => deals);

    const val = all.reduce((sum, d) => sum + (d.amount || 0), 0);
    const weighted = all.reduce((sum, d) => sum + (d.amount || 0) * ((d.probability || 0) / 100), 0);
    return { totalValue: val, totalWeighted: weighted };
  }, [pipelineData]);

  const formatDuration = (seconds?: number) => {
    if (!seconds || seconds <= 0) return 'Just moved';
    const hours = Math.floor(seconds / 3600);
    const days = Math.floor(hours / 24);
    if (days > 0) return `${days}d in stage`;
    if (hours > 0) return `${hours}h in stage`;
    return `${Math.floor(seconds / 60)}m in stage`;
  };

  const handleInsightFeedback = (insightId: string | undefined | null, action: 'accepted' | 'dismissed') => {
    if (!insightId) return;
    feedbackMutation.mutate({
      id: insightId,
      feedback: { action },
    });
  };

  return (
    <div className="p-6 md:p-8 space-y-6 max-w-[1900px] mx-auto">
      {/* Top Header */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="flex flex-col sm:flex-row sm:items-center justify-between gap-4"
      >
        <div>
          <h2 className="text-2xl font-bold text-[#1A1A1A] tracking-tight">Sales Pipeline</h2>
          <p className="text-sm text-[#6B6B6B] mt-1">
            Drag deal cards between stages — AI win forecasting, stalled alerts, and next-best-actions update automatically.
          </p>
        </div>

        {/* Pipeline switcher + KPI strip */}
        <div className="flex items-center gap-3 flex-wrap">
          {pipelines && pipelines.length > 0 && (
            <div className="w-56">
              <FloatingDropdown
                value={activePipelineId}
                onChange={(val) => setSelectedPipelineId(val)}
                options={pipelines.map((p) => ({
                  value: p._id,
                  label: p.isDefault ? `${p.name} (Default)` : p.name,
                }))}
              />
            </div>
          )}

          <div className="flex items-center gap-4 px-4 py-2 rounded-xl bg-white border border-[#ECE0D6] shadow-xs">
            <div className="flex items-center gap-2">
              <Kanban className="w-4 h-4 text-[#f97316]" />
              <div>
                <span className="text-[10px] text-[#6B6B6B] block">Open Pipeline</span>
                <span className="text-sm font-bold text-[#1A1A1A] font-mono">${totalValue.toLocaleString()}</span>
              </div>
            </div>
            <div className="h-6 w-px bg-[#ECE0D6]" />
            <div>
              <span className="text-[10px] text-[#ea580c] block">Weighted Pipeline</span>
              <span className="text-sm font-bold text-[#f97316] font-mono">${Math.round(totalWeighted).toLocaleString()}</span>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Phase 7 AI Daily Briefing Widget */}
      <DailyBriefingWidget
        onDealClick={(id) => setSelectedDealId(id)}
        onLeadClick={() => {}}
      />

      {/* Phase 7 'Ask CRM' Natural-Language Search */}
      <AskCrmSearchBar
        onSelectRecord={(entity, id) => {
          if (entity === 'deal') setSelectedDealId(id);
        }}
      />

      {/* Visual Kanban Board */}
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1, duration: 0.4 }}>
        <KanbanBoard
          pipeline={pipelineData?.columns}
          stages={pipelineData?.stages}
          pipelineId={activePipelineId}
          isLoading={isLoading}
          onDealClick={(d) => setSelectedDealId(d._id)}
        />
      </motion.div>

      {/* Deal Detail Slide-over Drawer */}
      <Drawer
        open={!!selectedDealId}
        onClose={() => setSelectedDealId(null)}
        title={dealDetail?.dealName || 'Deal'}
        subtitle={
          dealDetail
            ? [dealDetail.companyId?.name, `$${dealDetail.amount?.toLocaleString()}`].filter(Boolean).join(' · ')
            : undefined
        }
      >
        {dealLoading || !dealDetail ? (
          <div className="space-y-3 animate-pulse">
            <div className="h-20 rounded-xl bg-[#fff7ed]" />
            <div className="h-32 rounded-xl bg-[#fff7ed]" />
          </div>
        ) : (
          <div className="space-y-6">
            {/* AI Action Assist Toolbar */}
            <div className="flex items-center gap-2 p-1.5 rounded-xl bg-orange-50/70 border border-orange-200/80 flex-wrap">
              <button
                type="button"
                onClick={() => setIsMeetingNotesOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white text-orange-800 border border-orange-200 hover:bg-orange-100/50 shadow-2xs transition-colors"
              >
                <FileText className="w-3.5 h-3.5 text-orange-600" />
                Extract Meeting Notes
              </button>
              <button
                type="button"
                onClick={() => setIsEmailAssistOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white text-orange-800 border border-orange-200 hover:bg-orange-100/50 shadow-2xs transition-colors"
              >
                <Mail className="w-3.5 h-3.5 text-orange-600" />
                Draft Outreach Email
              </button>
            </div>

            {/* AI Deal Risk & Stalled-Deal Diagnostic Badge */}
            {dealAiRisk && (
              <AiSuggestionBadge
                title={`Deal Health & Risk Intelligence (${dealAiRisk.sentiment.toUpperCase()})`}
                whyExplanation={dealAiRisk.whyExplanation}
                isRulesFallback={dealAiRisk.isRulesFallback}
                onAccept={() => handleInsightFeedback(dealAiRisk.insightId, 'accepted')}
                onDismiss={() => handleInsightFeedback(dealAiRisk.insightId, 'dismissed')}
                acceptLabel="Acknowledge Risk"
              >
                <div className="p-3 rounded-xl bg-slate-50/80 border border-slate-100 space-y-3 text-xs">
                  {/* Stalled deal banner if flagged */}
                  {dealAiRisk.isStalled && (
                    <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 space-y-1">
                      <div className="flex items-center gap-1.5 font-bold">
                        <ShieldAlert className="w-4 h-4 text-rose-600" />
                        <span>Stalled Deal Alert</span>
                        <span className="text-[10px] ml-auto font-mono bg-rose-200/60 px-1.5 rounded-sm">
                          {dealAiRisk.daysInCurrentStage}d in stage
                        </span>
                      </div>
                      <p className="text-[11px] leading-relaxed text-rose-700">{dealAiRisk.stalledReason}</p>
                    </div>
                  )}

                  {/* Probability & Health Scores */}
                  <div className="grid grid-cols-2 gap-2">
                    <div className="p-2.5 rounded-xl bg-white border border-slate-200/80 shadow-2xs">
                      <span className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider block">Win Probability</span>
                      <span className="text-base font-bold font-mono text-orange-600">
                        {dealAiRisk.winProbability}%
                      </span>
                    </div>
                    <div className="p-2.5 rounded-xl bg-white border border-slate-200/80 shadow-2xs">
                      <span className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider block">Health Score</span>
                      <span className="text-base font-bold font-mono text-slate-800">
                        {dealAiRisk.healthScore}/100
                      </span>
                    </div>
                  </div>

                  {/* Risk Flags & Strengths */}
                  {dealAiRisk.riskFlags && dealAiRisk.riskFlags.length > 0 && (
                    <div>
                      <span className="font-bold text-rose-800 text-[11px] block mb-1">Identified Risk Factors:</span>
                      <ul className="space-y-1">
                        {dealAiRisk.riskFlags.map((risk, i) => (
                          <li key={i} className="text-[11px] text-rose-700 flex items-start gap-1.5 font-medium">
                            <span className="text-rose-600 font-bold leading-none mt-0.5">•</span>
                            <span>{risk}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {dealAiRisk.keyStrengths && dealAiRisk.keyStrengths.length > 0 && (
                    <div>
                      <span className="font-bold text-emerald-800 text-[11px] block mb-1">Pipeline Strengths:</span>
                      <ul className="space-y-1">
                        {dealAiRisk.keyStrengths.map((str, i) => (
                          <li key={i} className="text-[11px] text-emerald-700 flex items-start gap-1.5 font-medium">
                            <span className="text-emerald-600 font-bold leading-none mt-0.5">•</span>
                            <span>{str}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </AiSuggestionBadge>
            )}

            {/* AI Next Best Action Badge */}
            {nbaData && (
              <AiSuggestionBadge
                title="Next Best Action (NBA)"
                suggestion={nbaData.title}
                whyExplanation={nbaData.rationale}
                confidence={nbaData.confidence}
                isRulesFallback={nbaData.isRulesFallback}
                onAccept={() => handleInsightFeedback(nbaData.insightId, 'accepted')}
                onDismiss={() => handleInsightFeedback(nbaData.insightId, 'dismissed')}
                acceptLabel="Execute Action"
              >
                <div className="p-3 rounded-xl bg-slate-50/80 border border-slate-100 text-xs text-slate-700 space-y-2">
                  <p className="leading-relaxed font-medium text-slate-800">{nbaData.suggestedContent}</p>
                  <div className="flex items-center gap-2 pt-1 text-[11px] text-slate-500 border-t border-slate-200/60">
                    <span className="font-bold text-orange-600 uppercase tracking-wide">{nbaData.actionType}</span>
                    <span>·</span>
                    <span className="capitalize font-bold text-amber-700">Priority: {nbaData.priority}</span>
                    <span>·</span>
                    <span>Due: {new Date(nbaData.suggestedDueDate).toLocaleDateString()}</span>
                  </div>
                </div>
              </AiSuggestionBadge>
            )}

            {/* Lost Reason Banner if lost */}
            {dealDetail.stage === 'lost' && dealDetail.lostReason && (
              <div className="p-3.5 rounded-xl border border-rose-200 bg-rose-50 space-y-1 text-xs">
                <div className="flex items-center gap-1.5 font-bold text-rose-800">
                  <AlertCircle className="w-4 h-4 text-rose-600" />
                  <span>Closed Lost Intelligence</span>
                </div>
                <p className="text-rose-700">
                  <span className="font-semibold">Reason:</span> {dealDetail.lostReason}
                </p>
                {dealDetail.competitor && (
                  <p className="text-rose-700">
                    <span className="font-semibold">Winning Competitor:</span> {dealDetail.competitor}
                  </p>
                )}
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <InfoTile icon={<Building2 className="w-3.5 h-3.5" />} label="Company" value={dealDetail.companyId?.name || '—'} />
              <InfoTile icon={<Handshake className="w-3.5 h-3.5" />} label="Contact" value={dealDetail.contactId?.fullName || '—'} />
              <InfoTile
                icon={<CalendarDays className="w-3.5 h-3.5" />}
                label="Expected Close"
                value={dealDetail.expectedCloseDate ? new Date(dealDetail.expectedCloseDate).toLocaleDateString() : '—'}
              />
              <InfoTile icon={<Percent className="w-3.5 h-3.5" />} label="Probability" value={`${dealDetail.probability}%`} />
            </div>

            <div className="flex items-center justify-between rounded-xl bg-[#fff7ed] border border-[#fed7aa] p-4">
              <div>
                <p className="text-[10px] font-semibold text-[#ea580c] uppercase tracking-wider">Amount</p>
                <p className="text-xl font-bold text-[#f97316] font-mono">${dealDetail.amount?.toLocaleString()}</p>
              </div>
              <StagePill stage={dealDetail.stage} />
            </div>

            {/* Stage History Timeline */}
            {dealDetail.stageHistory && dealDetail.stageHistory.length > 0 && (
              <div className="space-y-2">
                <h4 className="text-xs font-semibold text-[#6B6B6B] uppercase tracking-wider">Stage Progression History</h4>
                <div className="rounded-xl border border-[#ECE0D6] bg-white divide-y divide-[#F3EDE4]">
                  {dealDetail.stageHistory.map((sh, idx) => (
                    <div key={idx} className="p-3 text-xs flex items-center justify-between">
                      <div>
                        <span className="font-semibold text-[#1A1A1A] capitalize">{sh.toStage}</span>
                        {sh.fromStage && (
                          <span className="text-[#6B6B6B] block text-[11px]">from {sh.fromStage}</span>
                        )}
                      </div>
                      <div className="text-right text-[11px] text-[#6B6B6B]">
                        <span>{new Date(sh.changedAt).toLocaleDateString()}</span>
                        <span className="block font-mono text-[10px] text-[#ea580c]">
                          {formatDuration(sh.durationSeconds)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <ActivityTimeline relatedToType="deal" relatedToId={dealDetail._id} activities={dealDetail.activities} />
          </div>
        )}
      </Drawer>

      {/* AI Meeting Notes Extractor Modal */}
      <MeetingNotesAiModal
        isOpen={isMeetingNotesOpen}
        onClose={() => setIsMeetingNotesOpen(false)}
        dealId={selectedDealId || undefined}
        currentStage={dealDetail?.stage}
      />

      {/* AI Email Assist Modal */}
      <EmailAssistModal
        isOpen={isEmailAssistOpen}
        onClose={() => setIsEmailAssistOpen(false)}
        defaultRecipient={dealDetail?.contactId?.fullName || ''}
        defaultCompany={dealDetail?.companyId?.name || ''}
        defaultContext={`Opportunity for ${dealDetail?.dealName || 'our solution'} valued at $${dealDetail?.amount?.toLocaleString()}`}
      />
    </div>
  );
};

export default PipelinePage;
