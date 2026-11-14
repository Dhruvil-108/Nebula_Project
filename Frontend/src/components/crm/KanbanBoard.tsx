import React, { useMemo, useState, useRef, useEffect } from 'react';
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useSensor,
  useSensors,
  useDraggable,
  useDroppable,
  type DragStartEvent,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  GripVertical,
  Calendar,
  Building2,
  Clock,
  AlertTriangle,
  Inbox,
  ChevronLeft,
  ChevronRight,
  TrendingUp,
  User,
} from 'lucide-react';
import { clsx } from 'clsx';
import { useMoveDealStage } from '../../hooks/useCrm';
import { useModuleAccess } from '../../hooks/useModuleAccess';
import { StagePill } from './StagePill';
import { LostReasonModal } from './LostReasonModal';
import {
  PIPELINE_STAGES,
  STAGE_LABELS,
  type Deal,
  type DealPipeline,
  type PipelineStageConfig,
} from '../../types/crm';

// Stage top accent color mapping
const STAGE_ACCENT_COLORS: Record<string, string> = {
  new: 'bg-slate-400',
  contacted: 'bg-blue-500',
  qualified: 'bg-orange-500',
  proposal: 'bg-amber-500',
  negotiation: 'bg-purple-500',
  won: 'bg-emerald-500',
  lost: 'bg-rose-500',
};

// ── Deal card ──
interface DealCardProps {
  deal: Deal;
  dragging?: boolean;
  onClick?: (deal: Deal) => void;
}

const DealCard: React.FC<DealCardProps> = ({ deal, dragging = false, onClick }) => {
  // Check if expected close date is overdue
  const isOverdue = useMemo(() => {
    if (!deal.expectedCloseDate || ['won', 'lost'].includes(deal.stage)) return false;
    const closeDate = new Date(deal.expectedCloseDate);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return closeDate < today;
  }, [deal.expectedCloseDate, deal.stage]);

  // Calculate days in stage / dwell time
  const daysInStage = useMemo(() => {
    if (deal.stageHistory && deal.stageHistory.length > 0) {
      const lastEntry = deal.stageHistory[deal.stageHistory.length - 1];
      if (lastEntry.changedAt) {
        const diffMs = Date.now() - new Date(lastEntry.changedAt).getTime();
        return Math.max(0, Math.floor(diffMs / (1000 * 60 * 60 * 24)));
      }
    }
    const baseline = deal.updatedAt || deal.createdAt;
    if (baseline) {
      const diffMs = Date.now() - new Date(baseline).getTime();
      return Math.max(0, Math.floor(diffMs / (1000 * 60 * 60 * 24)));
    }
    return 0;
  }, [deal.stageHistory, deal.updatedAt, deal.createdAt]);

  const isStalled = daysInStage >= 14 && !['won', 'lost'].includes(deal.stage);

  // Salesperson initials
  const initials = useMemo(() => {
    if (!deal.salesperson?.fullName) return null;
    const parts = deal.salesperson.fullName.trim().split(/\s+/);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }, [deal.salesperson]);

  const weightedAmount = Math.round((deal.amount || 0) * ((deal.probability || 0) / 100));

  return (
    <div
      onClick={() => onClick?.(deal)}
      className={clsx(
        'rounded-xl border bg-white p-3 space-y-2.5 transition-all text-left cursor-pointer group select-none',
        dragging
          ? 'shadow-2xl border-orange-500 ring-2 ring-orange-500/30 rotate-1 scale-[1.02] bg-white z-50'
          : 'border-[#ECE0D6] hover:border-orange-300 hover:shadow-md shadow-2xs'
      )}
    >
      {/* Top Header: Company name & Drag grip handle */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <Building2 className="w-3 h-3 text-slate-400 flex-shrink-0" />
          <span className="text-[11px] font-medium text-slate-500 truncate">
            {deal.companyId?.name || 'Independent Lead'}
          </span>
        </div>
        <GripVertical className="w-3.5 h-3.5 text-slate-300 group-hover:text-orange-500 flex-shrink-0 transition-colors" />
      </div>

      {/* Deal Name */}
      <h4 className="text-xs font-bold text-slate-900 group-hover:text-orange-600 transition-colors leading-snug line-clamp-2">
        {deal.dealName}
      </h4>

      {/* Contact Name (if attached) */}
      {deal.contactId?.fullName && (
        <div className="flex items-center gap-1 text-[10.5px] text-slate-500 truncate">
          <User className="w-3 h-3 text-slate-400 flex-shrink-0" />
          <span className="truncate">{deal.contactId.fullName}</span>
        </div>
      )}

      {/* Financial Metrics Row */}
      <div className="flex items-baseline justify-between pt-0.5">
        <div className="flex items-baseline gap-1">
          <span className="text-sm font-bold font-mono text-slate-900">
            ${(deal.amount || 0).toLocaleString()}
          </span>
        </div>
        <div className="flex items-center gap-1.5 text-right">
          <span className="text-[10px] font-bold text-slate-700 bg-orange-50/80 border border-orange-200/60 px-1.5 py-0.5 rounded">
            {deal.probability || 0}%
          </span>
          <span className="text-[10.5px] font-mono font-semibold text-orange-600">
            wt. ${weightedAmount.toLocaleString()}
          </span>
        </div>
      </div>

      {/* Probability Progress Track */}
      <div className="w-full h-1 bg-slate-100 rounded-full overflow-hidden">
        <div
          className="h-full bg-gradient-to-r from-orange-400 to-amber-500 rounded-full transition-all duration-300"
          style={{ width: `${Math.min(100, Math.max(0, deal.probability || 0))}%` }}
        />
      </div>

      {/* Card Footer: Date, SLA / Stalled alert, and Salesperson avatar */}
      <div className="flex items-center justify-between pt-1 border-t border-[#F5EFE8] text-[10px]">
        {/* Left indicators: Expected close date & Stalled alert */}
        <div className="flex items-center gap-1.5 flex-wrap min-w-0">
          {deal.expectedCloseDate && (
            <span
              className={clsx(
                'inline-flex items-center gap-1 px-1.5 py-0.5 rounded font-mono',
                isOverdue
                  ? 'text-rose-700 bg-rose-50 border border-rose-200 font-semibold'
                  : 'text-slate-500 bg-slate-50 border border-slate-200/60'
              )}
              title={isOverdue ? 'Overdue Close Target' : 'Target Close Date'}
            >
              <Calendar className="w-2.5 h-2.5 flex-shrink-0" />
              {new Date(deal.expectedCloseDate).toLocaleDateString(undefined, {
                month: 'short',
                day: 'numeric',
              })}
            </span>
          )}

          {isStalled ? (
            <span
              className="inline-flex items-center gap-1 text-[9.5px] font-bold text-amber-700 bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded"
              title={`${daysInStage} days in current stage (Stage SLA Alert)`}
            >
              <AlertTriangle className="w-2.5 h-2.5 text-amber-500 flex-shrink-0" />
              {daysInStage}d stalled
            </span>
          ) : daysInStage > 0 ? (
            <span className="text-slate-400 text-[9.5px]">
              {daysInStage}d in stage
            </span>
          ) : null}
        </div>

        {/* Right indicator: Salesperson avatar / initials */}
        {initials && (
          <div
            className="w-5 h-5 rounded-full bg-orange-100 text-orange-700 font-bold text-[9px] flex items-center justify-center border border-orange-200 shrink-0 shadow-2xs"
            title={`Assigned to ${deal.salesperson?.fullName}`}
          >
            {initials}
          </div>
        )}
      </div>
    </div>
  );
};

// ── Draggable card wrapper ──
const DraggableDealCard: React.FC<{ deal: Deal; onClick?: (deal: Deal) => void }> = ({
  deal,
  onClick,
}) => {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: deal._id });

  return (
    <div
      ref={setNodeRef}
      {...listeners}
      {...attributes}
      className={clsx(
        'transition-all duration-150',
        isDragging && 'opacity-40 border-2 border-dashed border-orange-400 bg-orange-50/40 rounded-xl scale-[0.98]'
      )}
    >
      <DealCard deal={deal} onClick={onClick} />
    </div>
  );
};

// ── Column ──
interface KanbanColumnProps {
  stageKey: string;
  stageName: string;
  deals: Deal[];
  canEdit: boolean;
  totalBoardValue: number;
  onDealClick?: (deal: Deal) => void;
}

const KanbanColumn: React.FC<KanbanColumnProps> = ({
  stageKey,
  stageName,
  deals,
  canEdit,
  totalBoardValue,
  onDealClick,
}) => {
  const { setNodeRef, isOver } = useDroppable({ id: `stage-${stageKey}` });
  const totalValue = deals.reduce((sum, d) => sum + (d.amount || 0), 0);
  const weightedValue = deals.reduce(
    (sum, d) => sum + (d.amount || 0) * ((d.probability || 0) / 100),
    0
  );

  const columnAccentColor = STAGE_ACCENT_COLORS[stageKey] || 'bg-orange-500';

  return (
    <div className="flex flex-col flex-shrink-0 w-[304px] rounded-2xl border border-[#ECE0D6] bg-[#FAF8F5] shadow-2xs overflow-hidden">
      {/* Top stage accent line */}
      <div className={clsx('h-1 w-full', columnAccentColor)} />

      {/* Header: Stage Pill + Count Badge + Financial Metrics */}
      <div className="px-3.5 pt-3 pb-2.5 border-b border-[#ECE0D6] bg-white/70 backdrop-blur-xs">
        <div className="flex items-center justify-between mb-2">
          <StagePill stage={stageKey} />
          <span className="text-[11px] font-mono font-bold text-slate-600 bg-white border border-[#ECE0D6] px-2 py-0.5 rounded-full shadow-2xs">
            {deals.length} {deals.length === 1 ? 'deal' : 'deals'}
          </span>
        </div>

        <div className="flex items-baseline justify-between mt-1 px-0.5">
          <div>
            <span className="text-[10px] text-slate-400 block font-medium">Stage Total</span>
            <p className="text-xs font-bold text-slate-800 font-mono">
              ${totalValue.toLocaleString()}
            </p>
          </div>
          <div className="text-right">
            <span className="text-[10px] text-orange-600 block font-medium">Weighted</span>
            <p className="text-xs font-bold text-orange-600 font-mono">
              ${Math.round(weightedValue).toLocaleString()}
            </p>
          </div>
        </div>
      </div>

      {/* Droppable card stack with internal scrolling */}
      <div
        ref={setNodeRef}
        className={clsx(
          'flex-1 space-y-2.5 p-2.5 min-h-[380px] max-h-[calc(100vh-320px)] overflow-y-auto kanban-column-scroll transition-colors',
          canEdit && isOver && 'bg-[#fff7ed] ring-2 ring-orange-400/50 ring-inset'
        )}
      >
        {deals.map((deal) =>
          canEdit ? (
            <DraggableDealCard key={deal._id} deal={deal} onClick={onDealClick} />
          ) : (
            <DealCard key={deal._id} deal={deal} onClick={onDealClick} />
          )
        )}

        {deals.length === 0 && (
          <div className="flex flex-col items-center justify-center h-36 border border-dashed border-[#ECE0D6] rounded-xl text-center p-4 bg-white/50 my-auto">
            <Inbox className="w-5 h-5 text-slate-300 mb-1.5" />
            <p className="text-xs font-medium text-slate-500">
              {canEdit ? 'Drop deals here' : 'No deals in this stage'}
            </p>
            {canEdit && (
              <p className="text-[10px] text-slate-400 mt-0.5">Drag deal cards to advance</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

// ── Board ──
interface KanbanBoardProps {
  pipeline: DealPipeline | undefined;
  stages?: PipelineStageConfig[];
  pipelineId?: string;
  isLoading: boolean;
  onDealClick?: (deal: Deal) => void;
}

export const KanbanBoard: React.FC<KanbanBoardProps> = ({
  pipeline,
  stages: customStages,
  pipelineId,
  isLoading,
  onDealClick,
}) => {
  const { can } = useModuleAccess('crm');
  const canEdit = can('edit');

  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const [activeDeal, setActiveDeal] = useState<Deal | null>(null);
  const [lostModalData, setLostModalData] = useState<{
    dealId: string;
    fromStage: string;
    toStage: string;
    dealName: string;
  } | null>(null);

  const moveStage = useMoveDealStage(pipelineId);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 6 },
    })
  );

  const stageList = useMemo(() => {
    if (customStages && customStages.length > 0) {
      return customStages.map((s) => ({
        key: s.key,
        name: s.name,
        isLost: Boolean(s.isLost),
      }));
    }
    return PIPELINE_STAGES.map((s) => ({
      key: s,
      name: STAGE_LABELS[s],
      isLost: s === 'lost',
    }));
  }, [customStages]);

  // Aggregate deals count & total amount across the board
  const { totalDealsCount, totalBoardValue } = useMemo(() => {
    if (!pipeline) return { totalDealsCount: 0, totalBoardValue: 0 };
    const all = Object.values(pipeline).flat();
    const count = all.length;
    const value = all.reduce((sum, d) => sum + (d.amount || 0), 0);
    return { totalDealsCount: count, totalBoardValue: value };
  }, [pipeline]);

  // Handle scroll buttons check
  const updateScrollStatus = () => {
    const el = scrollContainerRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 10);
    setCanScrollRight(el.scrollLeft < el.scrollWidth - el.clientWidth - 10);
  };

  useEffect(() => {
    updateScrollStatus();
    const el = scrollContainerRef.current;
    if (!el) return;
    el.addEventListener('scroll', updateScrollStatus);
    window.addEventListener('resize', updateScrollStatus);
    return () => {
      el.removeEventListener('scroll', updateScrollStatus);
      window.removeEventListener('resize', updateScrollStatus);
    };
  }, [pipeline, isLoading]);

  const handleScroll = (direction: 'left' | 'right') => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const distance = 320;
    el.scrollBy({
      left: direction === 'left' ? -distance : distance,
      behavior: 'smooth',
    });
  };

  const handleDragStart = (event: DragStartEvent) => {
    if (!canEdit) return;
    const dealId = String(event.active.id);
    const all = pipeline ? Object.values(pipeline).flat() : [];
    setActiveDeal(all.find((d) => d._id === dealId) || null);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    setActiveDeal(null);
    if (!canEdit) return;
    const { active, over } = event;
    if (!over || !pipeline) return;

    const dealId = String(active.id);
    const overId = String(over.id);
    if (!overId.startsWith('stage-')) return;

    const toStage = overId.replace('stage-', '');
    const deal = Object.values(pipeline).flat().find((d) => d._id === dealId);
    if (!deal || deal.stage === toStage) return;

    // Check if target is a lost stage -> prompt modal
    const targetStageDef = stageList.find((s) => s.key === toStage);
    const isLost = toStage === 'lost' || targetStageDef?.isLost;

    if (isLost) {
      setLostModalData({
        dealId,
        fromStage: deal.stage,
        toStage,
        dealName: deal.dealName,
      });
      return;
    }

    moveStage.mutate({ dealId, fromStage: deal.stage, toStage });
  };

  const handleConfirmLost = ({ lostReason, competitor }: { lostReason: string; competitor: string }) => {
    if (!lostModalData) return;
    moveStage.mutate(
      {
        dealId: lostModalData.dealId,
        fromStage: lostModalData.fromStage,
        toStage: lostModalData.toStage,
        lostReason,
        competitor,
      },
      {
        onSettled: () => setLostModalData(null),
      }
    );
  };

  if (isLoading) {
    return (
      <div className="flex gap-4 overflow-hidden">
        {stageList.map((stg) => (
          <div key={stg.key} className="w-[304px] flex-shrink-0 rounded-2xl border border-[#ECE0D6] p-3 space-y-2.5 animate-pulse bg-white">
            <div className="h-6 w-20 rounded-full bg-[#fff7ed]" />
            <div className="h-4 w-24 rounded bg-[#fff7ed]" />
            <div className="h-28 rounded-xl bg-[#fff7ed]" />
            <div className="h-28 rounded-xl bg-[#fff7ed]" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Kanban Navigation and Summary Bar */}
      <div className="flex items-center justify-between px-1">
        <div className="flex items-center gap-2 text-xs text-slate-500 font-medium">
          <span className="font-bold text-slate-700">{stageList.length} Stages</span>
          <span>·</span>
          <span>{totalDealsCount} Deals Total</span>
          <span>·</span>
          <span className="font-mono font-semibold text-orange-600">${totalBoardValue.toLocaleString()} Pipeline</span>
        </div>

        {/* Horizontal Scroll Navigation Controls */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => handleScroll('left')}
            disabled={!canScrollLeft}
            aria-label="Scroll left"
            className={clsx(
              'p-1.5 rounded-lg border border-[#ECE0D6] bg-white text-slate-600 shadow-2xs transition-colors flex items-center justify-center',
              canScrollLeft
                ? 'hover:bg-orange-50 hover:text-orange-600 hover:border-orange-200 cursor-pointer'
                : 'opacity-35 cursor-not-allowed'
            )}
            title="Scroll left"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => handleScroll('right')}
            disabled={!canScrollRight}
            aria-label="Scroll right"
            className={clsx(
              'p-1.5 rounded-lg border border-[#ECE0D6] bg-white text-slate-600 shadow-2xs transition-colors flex items-center justify-center',
              canScrollRight
                ? 'hover:bg-orange-50 hover:text-orange-600 hover:border-orange-200 cursor-pointer'
                : 'opacity-35 cursor-not-allowed'
            )}
            title="Scroll right"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      <DndContext sensors={sensors} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
        {/* Horizontal Scroller Container */}
        <div
          ref={scrollContainerRef}
          className="flex gap-4 overflow-x-auto pb-4 pt-1 kanban-scroller select-none"
        >
          {stageList.map((stg) => (
            <KanbanColumn
              key={stg.key}
              stageKey={stg.key}
              stageName={stg.name}
              deals={pipeline?.[stg.key] || []}
              canEdit={canEdit}
              totalBoardValue={totalBoardValue}
              onDealClick={onDealClick}
            />
          ))}
        </div>

        <DragOverlay dropAnimation={null}>
          {activeDeal && <DealCard deal={activeDeal} dragging />}
        </DragOverlay>
      </DndContext>

      {/* Lost Reason Modal Requirement */}
      <LostReasonModal
        isOpen={!!lostModalData}
        dealName={lostModalData?.dealName}
        onClose={() => setLostModalData(null)}
        onConfirm={handleConfirmLost}
        isSubmitting={moveStage.isPending}
      />
    </div>
  );
};

export { STAGE_LABELS };
