import json
from collections.abc import AsyncGenerator

from fastapi import APIRouter, Depends
from fastapi.responses import StreamingResponse

from app.deps import verify_internal_key
from app.modules.inventory import service
from app.schemas.common import BaseRequest, BaseResponse
from app.schemas.inventory import (
    DemandForecastOutput,
    DemandForecastPayload,
    DocOcrOutput,
    DocOcrPayload,
    InventoryCopilotOutput,
    InventoryCopilotPayload,
    RequisitionBuilderOutput,
    RequisitionBuilderPayload,
    StockAnomalyOutput,
    StockAnomalyPayload,
    SupplierScoreOutput,
    SupplierScorePayload,
)

router = APIRouter(
    prefix="/v1/inventory",
    tags=["Inventory"],
    dependencies=[Depends(verify_internal_key)],
)


@router.post("/demand-forecast", response_model=BaseResponse[DemandForecastOutput])
async def demand_forecast_endpoint(
    req: BaseRequest[DemandForecastPayload],
) -> BaseResponse[DemandForecastOutput]:
    """Forecast item demand using statistical run-rates and Exponential Smoothing."""
    data, meta = await service.forecast_demand(req.tenant, req.payload)
    return BaseResponse(data=data, meta=meta)


@router.post("/requisition-builder", response_model=BaseResponse[RequisitionBuilderOutput])
def requisition_builder_endpoint(
    req: BaseRequest[RequisitionBuilderPayload],
) -> BaseResponse[RequisitionBuilderOutput]:
    """Compile deterministic purchase requisition draft from forecast stockout items."""
    data, meta = service.build_requisition_from_forecast(req.tenant, req.payload)
    return BaseResponse(data=data, meta=meta)


@router.post("/doc-ocr", response_model=BaseResponse[DocOcrOutput])
async def doc_ocr_endpoint(
    req: BaseRequest[DocOcrPayload],
) -> BaseResponse[DocOcrOutput]:
    """Extract PO/Challan/GRN document data with RapidOCR and ground-verify totals."""
    data, meta = await service.extract_doc_ocr(req.tenant, req.payload)
    return BaseResponse(data=data, meta=meta)


@router.post("/stock-anomaly", response_model=BaseResponse[StockAnomalyOutput])
async def stock_anomaly_endpoint(
    req: BaseRequest[StockAnomalyPayload],
) -> BaseResponse[StockAnomalyOutput]:
    """Detect shrinkage spikes, dead working capital, and duplicate goods receipts."""
    data, meta = await service.scan_stock_anomalies(req.tenant, req.payload)
    return BaseResponse(data=data, meta=meta)


@router.post("/supplier-score", response_model=BaseResponse[SupplierScoreOutput])
async def supplier_score_endpoint(
    req: BaseRequest[SupplierScorePayload],
) -> BaseResponse[SupplierScoreOutput]:
    """Calculate multi-dimensional supplier scorecard with delivery and quality metrics."""
    data, meta = await service.score_supplier(req.tenant, req.payload)
    return BaseResponse(data=data, meta=meta)


@router.post("/copilot", response_model=BaseResponse[InventoryCopilotOutput])
async def inventory_copilot_endpoint(
    req: BaseRequest[InventoryCopilotPayload],
) -> BaseResponse[InventoryCopilotOutput]:
    """Query natural language Inventory Copilot for stockout alerts and dead stock."""
    data, meta = await service.run_inventory_copilot(req.tenant, req.payload)
    return BaseResponse(data=data, meta=meta)


@router.post("/copilot/stream")
async def inventory_copilot_stream_endpoint(
    req: BaseRequest[InventoryCopilotPayload],
) -> StreamingResponse:
    """Stream Inventory Copilot answer via Server-Sent Events (SSE)."""
    data, meta = await service.run_inventory_copilot(req.tenant, req.payload)

    async def event_generator() -> AsyncGenerator[str, None]:
        yield f"event: meta\ndata: {json.dumps(meta.model_dump())}\n\n"
        yield f"event: answer\ndata: {json.dumps({'text': data.answer})}\n\n"
        if data.data is not None:
            yield f"event: data\ndata: {json.dumps({'payload': data.data})}\n\n"
        yield f"event: actions\ndata: {json.dumps({'items': data.suggestedActions})}\n\n"
        yield f"event: followups\ndata: {json.dumps({'items': data.suggestedFollowUps})}\n\n"
        yield "data: [DONE]\n\n"

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        },
    )
