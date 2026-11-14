import React, { useMemo, useState } from 'react';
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
import { GripVertical, Timer, DollarSign, TrendingUp } from 'lucide-react';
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

// ── Deal card ──
interface DealCardProps {
  deal: Deal;
  dragging?: boolean;
  onClick?: (deal: Deal) => void;
}

const DealCard: React.FC<DealCardProps> = ({ deal, dragging = false, onClick }) => (
  <div
    onClick={() => onClick?.(deal)}
    className={clsx(
      'rounded-xl border bg-white p-3 space-y-2 transition-all cursor-pointer',
      dragging
        ? 'shadow-2xl border-[#f97316] rotate-1'
        : 'border-[#ECE0D6] hover:border-[#fed7aa] shadow-sm hover:shadow-md'
    )}
  >
    <div className="flex items-start gap-1.5">
      <GripVertical className="w-3.5 h-3.5 text-[#C9C2B8] flex-shrink-0 mt-0.5" />
      <p className="text-xs font-semibold text-[#1A1A1A] leading-snug break-words">{deal.dealName}</p>
    </div>
    {deal.companyId && (
      <p className="text-[10px] text-[#6B6B6B] pl-5 truncate">{deal.companyId.name}</p>
    )}
    <div className="flex items-center justify-between pl-5">
      <span className="text-sm font-bold text-[#f97316] font-mono">
        ${deal.amount.toLocaleString()}
      </span>
      <span className="text-[10px] font-medium text-[#6B6B6B] bg-[#fff7ed] px-1.5 py-0.5 rounded">
        {deal.probability}%
      </span>
    </div>
    <div className="flex items-center justify-between pl-5 text-[10px] text-[#9B9B9B]">
      {deal.expectedCloseDate ? (
        <span className="flex items-center gap-1">
          <Timer className="w-3 h-3" />
          {new Date(deal.expectedCloseDate).toLocaleDateString()}
        </span>
      ) : (
        <span />
      )}
      <span className="font-mono text-[10px] text-[#ea580c]">
        wt. ${(Math.round((deal.amount || 0) * ((deal.probability || 0) / 100))).toLocaleString()}
      </span>
    </div>
  </div>
);

// ── Draggable card wrapper ──
const DraggableDealCard: React.FC<{ deal: Deal; onClick?: (deal: Deal) => void }> = ({
  deal,
  onClick,
}) => {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: deal._id });

  return (
    <div ref={setNodeRef} {...listeners} {...attributes} className={clsx(isDragging && 'opacity-30')}>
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
  onDealClick?: (deal: Deal) => void;
}

const KanbanColumn: React.FC<KanbanColumnProps> = ({
  stageKey,
  stageName,
  deals,
  canEdit,
  onDealClick,
}) => {
  const { setNodeRef, isOver } = useDroppable({ id: `stage-${stageKey}` });
  const totalValue = deals.reduce((sum, d) => sum + (d.amount || 0), 0);
  const weightedValue = deals.reduce(
    (sum, d) => sum + (d.amount || 0) * ((d.probability || 0) / 100),
    0
  );

  return (
    <div className="flex flex-col flex-shrink-0 w-68 rounded-2xl border border-[#ECE0D6] bg-[#FBF8F4]">
      {/* Header: count + total value + weighted value */}
      <div className="px-3.5 pt-3.5 pb-2.5 border-b border-[#ECE0D6]">
        <div className="flex items-center justify-between mb-1.5">
          <StagePill stage={stageKey} />
          <span className="text-[10px] font-mono text-[#6B6B6B] bg-white border border-[#ECE0D6] px-1.5 py-0.5 rounded">
            {deals.length}
          </span>
        </div>
        <div className="flex items-baseline justify-between mt-1">
          <div>
            <span className="text-[10px] text-[#6B6B6B] block">Total</span>
            <p className="text-xs font-semibold text-[#1A1A1A] font-mono">
              ${totalValue.toLocaleString()}
            </p>
          </div>
          <div className="text-right">
            <span className="text-[10px] text-[#ea580c] block">Weighted</span>
            <p className="text-xs font-semibold text-[#f97316] font-mono">
              ${Math.round(weightedValue).toLocaleString()}
            </p>
          </div>
        </div>
      </div>

      {/* Droppable card stack */}
      <div
        ref={setNodeRef}
        className={clsx(
          'flex-1 space-y-2 p-2.5 min-h-[140px] rounded-b-2xl transition-colors',
          canEdit && isOver && 'bg-[#fff7ed] ring-2 ring-[#f97316]/30 ring-inset'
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
          <p className="text-[10px] text-[#C9C2B8] text-center py-8 italic">
            {canEdit ? 'Drop deals here' : 'No deals in this stage'}
          </p>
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
          <div key={stg.key} className="w-68 flex-shrink-0 rounded-2xl border border-[#ECE0D6] p-3 space-y-2.5 animate-pulse">
            <div className="h-6 w-20 rounded-full bg-[#fff7ed]" />
            <div className="h-4 w-24 rounded bg-[#fff7ed]" />
            <div className="h-24 rounded-xl bg-[#fff7ed]" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <>
      <DndContext sensors={sensors} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
        <div className="flex gap-4 overflow-x-auto pb-4">
          {stageList.map((stg) => (
            <KanbanColumn
              key={stg.key}
              stageKey={stg.key}
              stageName={stg.name}
              deals={pipeline?.[stg.key] || []}
              canEdit={canEdit}
              onDealClick={onDealClick}
            />
          ))}
        </div>

        <DragOverlay>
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
    </>
  );
};

export { STAGE_LABELS };
